import { openDB } from "idb";

// Keep private records out of the public catalogue and the demo admin tables.
// Only the active session holds an unwrapped account key.
let database;
function storage() {
  if (!crypto.subtle)
    throw new Error("Use HTTPS, localhost or the offline file to sign in.");
  return (database ??= openDB("tv.accounts", 1, {
    upgrade(db) {
      const accounts = db.createObjectStore("accounts", { keyPath: "id" });
      accounts.createIndex("email", "email", { unique: true });
      accounts.createIndex("phone", "phone", { unique: true });
      db.createObjectStore("profiles");
      db.createObjectStore("properties", { keyPath: "id" }).createIndex(
        "owner",
        "owner",
      );
    },
  }));
}

const encode = new TextEncoder();
const random = (size) => crypto.getRandomValues(new Uint8Array(size));
const digest = (value) => crypto.subtle.digest("SHA-256", encode.encode(value));
const toKey = (bytes) =>
  crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);

async function passwordKey(password, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    encode.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function seal(key, scope, value) {
  const iv = random(12);
  const bytes = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encode.encode(scope) },
    key,
    encode.encode(JSON.stringify(value)),
  );
  return { iv, bytes };
}

async function open(key, scope, { iv, bytes }) {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: encode.encode(scope) },
    key,
    bytes,
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

async function findAccount(contact) {
  const db = await storage();
  return db.getFromIndex(
    "accounts",
    contact.includes("@") ? "email" : "phone",
    await digest(contact.toLowerCase()),
  );
}

export async function createAccount({ name, contact, phone, password }, demo) {
  const db = await storage();
  const id = crypto.randomUUID();
  const secret = Array.from(random(32));
  const key = await toKey(new Uint8Array(secret));
  const data = {
    user: demo
      ? { ...demo, demo: true }
      : { name, id: contact.toLowerCase(), phone },
  };
  let account;
  if (!demo) {
    const salt = random(16);
    data.recovery = crypto.randomUUID();
    account = {
      id,
      salt,
      email: await digest(data.user.id),
      phone: await digest(phone),
      password: await seal(await passwordKey(password, salt), id, secret),
      recovery: await seal(
        await toKey(await digest(data.recovery)),
        id,
        secret,
      ),
    };
  }
  const profile = await seal(key, id, data);
  const tx = db.transaction(["accounts", "profiles"], "readwrite");
  try {
    await Promise.all([
      account && tx.objectStore("accounts").add(account),
      tx.objectStore("profiles").add(profile, id),
      tx.done,
    ]);
  } catch (error) {
    if (error.name === "ConstraintError")
      throw new Error(
        "That email or mobile number already has an account. Try logging in.",
      );
    throw error;
  }
  return { id, secret, key, data };
}

export async function hasAccount(contact) {
  return !!(await findAccount(contact));
}

async function unlock({ id, secret }) {
  const db = await storage();
  const key = await toKey(new Uint8Array(secret));
  const data = await open(key, id, await db.get("profiles", id));
  return { id, secret, key, data };
}

export async function signIn(contact, password) {
  const account = await findAccount(contact);
  const key = await passwordKey(password, account?.salt ?? random(16));
  if (account) {
    try {
      const secret = await open(key, account.id, account.password);
      return unlock({ id: account.id, secret });
    } catch {
      // Use the same error for an unknown account and an incorrect password.
    }
  }
  throw new Error(
    "Incorrect email, mobile number or password. New here? Create an account on this device.",
  );
}

export async function resetPassword(contact, code, password) {
  const account = await findAccount(contact);
  const recoveryKey = await toKey(await digest(code.trim()));
  let secret;
  try {
    secret = await open(recoveryKey, account.id, account.recovery);
  } catch {
    throw new Error("Check your account details and recovery code.");
  }
  const db = await storage();
  const salt = random(16);
  await db.put("accounts", {
    ...account,
    salt,
    password: await seal(await passwordKey(password, salt), account.id, secret),
  });
}

const sessionKey = "tv.access";
export function rememberSession({ id, secret }, remember) {
  const target = remember ? localStorage : sessionStorage;
  target.setItem(sessionKey, JSON.stringify({ id, secret }));
  (remember ? sessionStorage : localStorage).removeItem(sessionKey);
}

export async function restoreSession() {
  const source = sessionStorage.getItem(sessionKey)
    ? sessionStorage
    : localStorage;
  const stored = source.getItem(sessionKey);
  if (!stored) return null;
  try {
    return await unlock(JSON.parse(stored));
  } catch {
    source.removeItem(sessionKey);
    return null;
  }
}

export function clearSession() {
  sessionStorage.removeItem(sessionKey);
  localStorage.removeItem(sessionKey);
}

export async function discardDemo({ id }) {
  const db = await storage();
  const tx = db.transaction(["profiles", "properties"], "readwrite");
  const properties = tx.objectStore("properties");
  await tx.objectStore("profiles").delete(id);
  for (const key of await properties.index("owner").getAllKeys(id))
    await properties.delete(key);
  await tx.done;
}

export async function saveProfile({ id, key }, data) {
  const db = await storage();
  await db.put("profiles", await seal(key, id, data), id);
}

// Photos are stored with each listing, so cart edits and startup never load them.
export async function submitProperty({ id: owner, key }, listing) {
  const db = await storage();
  const id = crypto.randomUUID();
  const value = { ...listing, id, created: Date.now() };
  const record = await seal(key, id, value);
  await db.add("properties", { id, owner, ...record });
}

export async function loadProperties({ id, key }) {
  const db = await storage();
  const rows = await db.getAllFromIndex("properties", "owner", id);
  const listings = await Promise.all(rows.map((r) => open(key, r.id, r)));
  return listings.sort((a, b) => b.created - a.created);
}
