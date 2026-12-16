import React, { useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { LockKeyhole } from "lucide-react";
import toast from "react-hot-toast";
import { useApp } from "./model.jsx";
import { FormField, emailPattern, personName } from "./FormField";
import WindowShade from "./src/cinematic/effects/WindowShade";
import {
  createAccount,
  hasAccount,
  resetPassword,
  signIn,
} from "./src/accountStore";
import { signInWithGoogle } from "./src/firebaseAuth";
import { backendEnabled } from "./api";
import {
  loginBackend,
  loginFirebaseBackend,
  registerBackend,
  resetBackendPassword,
} from "./src/backendAuth";

const destinations = {
  "list-property": "list your property",
  account: "view your account",
  checkout: "continue to checkout",
  receipt: "view your booking and receipt",
  admin: "open the admin dashboard",
  wishlist: "view your wishlist",
  contact: "contact support",
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.75 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.15a11 11 0 0 0 0 9.9l3.69-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.36c1.62 0 3.06.56 4.21 1.66l3.15-3.15A10.53 10.53 0 0 0 12 1 11 11 0 0 0 2.15 7.05l3.69 2.84C6.71 7.29 9.14 4.36 12 4.36Z"
      />
    </svg>
  );
}

export function Auth({ initial = "login" }) {
  const { login, loc, googleRedirect, setGoogleRedirect } = useApp();
  const [mode, setMode] = useState(initial);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleIdentity, setGoogleIdentity] = useState(null);
  const heading = useRef(null);
  const methods = useForm({ shouldUnregister: true });
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setError,
    watch,
    formState: { errors },
  } = methods;
  useEffect(() => {
    if (!googleRedirect) return;
    let active = true;
    const completeSignIn = async () => {
      if (backendEnabled) {
        const access = await loginFirebaseBackend(googleRedirect.idToken);
        if (active) {
          login(access, !!googleRedirect.remember);
          if (!googleRedirect.wish) toast.success("Signed in");
        }
        return;
      }
      const existing = await hasAccount(googleRedirect.email);
      if (active) {
        reset();
        setGoogleIdentity({
          email: googleRedirect.email,
          name: googleRedirect.name,
          existing,
        });
      }
    };
    completeSignIn()
      .catch((error) => {
        if (active)
          setError("root", {
            message: error.message || "Could not load this browser account.",
          });
      })
      .finally(() => {
        if (active) setGoogleRedirect(null);
      });
    return () => {
      active = false;
    };
  }, [googleRedirect, reset, setError, setGoogleRedirect]);
  const signup = googleIdentity ? !googleIdentity.existing : mode === "signup";
  const forgot = mode === "forgot" && !googleIdentity;
  const normal = mode === "login" && !googleIdentity;
  const password = watch("password", "");
  const from = loc.state?.from;
  const purpose = loc.state?.wish
    ? "save this trip to your wishlist"
    : (destinations[from?.split(/[/?#]/)[1]] ?? "continue");

  function switchMode(next) {
    setGoogleIdentity(null);
    setShow(false);
    reset();
    setMode(next);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function changeGoogleAccount() {
    setGoogleIdentity(null);
    setShow(false);
    reset();
  }

  async function beginGoogleSignIn() {
    if (busy) return;
    setBusy(true);
    try {
      const returnTo =
        loc.state?.from ||
        (["/login", "/signup", "/forgot"].includes(loc.pathname)
          ? null
          : loc.pathname + loc.search + loc.hash);
      const identity = await signInWithGoogle({
        returnTo,
        wish: loc.state?.wish,
        pendingBooking: loc.state?.pendingBooking,
        remember: !!getValues("remember"),
      });
      if (!identity) return;
      if (backendEnabled) {
        const access = await loginFirebaseBackend(identity.idToken);
        login(access, !!getValues("remember"), false);
        if (!loc.state?.wish) toast.success("Signed in");
        return;
      }
      const existing = await hasAccount(identity.email);
      reset();
      setGoogleIdentity({ ...identity, existing });
    } catch (error) {
      setError("root", {
        message:
          error instanceof DOMException
            ? "Unable to open Google sign-in. Check browser settings and try again."
            : error.message,
      });
    } finally {
      setBusy(false);
    }
  }

  async function submit(fields, demo) {
    if (busy) return;
    setBusy(true);
    try {
      if (forgot) {
        if (backendEnabled)
          await resetBackendPassword(
            fields.contact,
            fields.code,
            fields.password,
          );
        else await resetPassword(fields.contact, fields.code, fields.password);
        switchMode("login");
        toast.success("Password updated. Log in to continue.");
        return;
      }
      const access =
        backendEnabled && !demo
          ? signup
            ? await registerBackend(fields)
            : await loginBackend(fields.contact, fields.password)
          : googleIdentity
            ? googleIdentity.existing
              ? await signIn(googleIdentity.email, fields.password)
              : await createAccount(
                  {
                    name: googleIdentity.name,
                    contact: googleIdentity.email,
                    phone: fields.phone,
                    password: fields.password,
                  },
                  false,
                )
            : signup || demo
              ? await createAccount(fields, demo)
              : await signIn(fields.contact, fields.password);
      login(access, !!fields.remember, signup);
      if (!loc.state?.wish)
        toast.success(signup ? "Account created" : "Signed in");
    } catch (error) {
      setError("root", {
        message:
          error instanceof DOMException
            ? "Unable to open this account. Check browser storage and try again."
            : error.message,
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-shell">
      <WindowShade />
      <FormProvider {...methods}>
        <form
          className={"box auth stack " + (signup ? "signup" : "")}
          onSubmit={handleSubmit((fields) => submit(fields))}
          noValidate
          aria-labelledby="auth-title"
          aria-busy={busy}
          key={mode}
        >
          <h2 id="auth-title" tabIndex={-1} ref={heading}>
            {googleIdentity
              ? googleIdentity.existing
                ? "Unlock your local account"
                : "Finish setting up"
              : signup
                ? "Create Account"
                : forgot
                  ? "Reset password"
                  : "Login to TripVista"}
          </h2>
          {from && !forgot && (
            <div className="login-prompt">
              <LockKeyhole aria-hidden="true" size={17} />
              {signup
                ? "Create an account"
                : "Log in or create an account"} to {purpose}.
            </div>
          )}
          <small>
            {googleIdentity
              ? googleIdentity.existing
                ? "Google verified your email. Enter the local encryption password for this browser account."
                : "Google verified your email. Create a local encryption password; your profile and listings stay encrypted in this browser."
              : forgot
                ? "Enter the recovery code saved from Account Settings on this device."
                : signup
                  ? "Use fictional details. Save your recovery code from Account Settings after signing up."
                  : backendEnabled
                    ? "Travel simulator · Use fictional details. Your account is stored by the TripVista backend."
                    : "Travel simulator · Use fictional details. Accounts are saved in this browser."}
          </small>
          {googleIdentity && (
            <div className="google-account">
              <GoogleMark />
              <span>
                Continue as <strong>{googleIdentity.email}</strong>
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={changeGoogleAccount}
              >
                Change
              </button>
            </div>
          )}
          {signup && !googleIdentity && (
            <FormField
              name="name"
              label="Full name"
              placeholder="Full name"
              floating
              autoComplete="name"
              maxLength={80}
              rules={{ validate: personName }}
            />
          )}
          {!googleIdentity && (
            <FormField
              name="contact"
              floating
              label={signup ? "Email address" : "Email or mobile number"}
              placeholder={signup ? "Email address" : "Email or mobile number"}
              autoComplete="username"
              maxLength={254}
              type={signup ? "email" : "text"}
              rules={{
                validate: (v) =>
                  emailPattern.test(v) ||
                  (!signup && /^\d{10}$/.test(v)) ||
                  (signup
                    ? "Enter a valid email address."
                    : "Enter a valid email or a 10-digit mobile number."),
              }}
            />
          )}
          {signup && (
            <FormField
              name="phone"
              label="Mobile number"
              type="tel"
              autoComplete="tel-national"
              placeholder="Mobile number"
              floating
              rules={{
                pattern: {
                  value: /^\d{10}$/,
                  message: "Enter a 10-digit mobile number.",
                },
              }}
            />
          )}
          {forgot && (
            <FormField name="code" label="Recovery code" autoComplete="off" />
          )}
          <FormField
            name="password"
            label={
              googleIdentity
                ? googleIdentity.existing
                  ? "Local encryption password"
                  : "Create local encryption password"
                : forgot
                  ? "New password (8+ characters)"
                  : "Password (8+ characters)"
            }
            type={show ? "text" : "password"}
            floating
            placeholder="Password (8+ characters)"
            autoComplete={
              normal || googleIdentity?.existing
                ? "current-password"
                : "new-password"
            }
            rules={{
              validate: (v) =>
                v.trim().length >= 8 || "Use at least 8 characters.",
            }}
          />
          <label>
            <input
              type="checkbox"
              checked={show}
              onChange={() => setShow(!show)}
            />{" "}
            Show password
          </label>
          {(signup || forgot) && (
            <>
              <label>
                Password strength{" "}
                <meter
                  max={4}
                  value={
                    [
                      password.length >= 8,
                      /[A-Z]/.test(password),
                      /[0-9]/.test(password),
                      /[^a-z0-9]/i.test(password),
                    ].filter(Boolean).length
                  }
                />
              </label>
              <FormField
                name="confirm"
                type="password"
                label="Confirm password"
                placeholder="Confirm password"
                autoComplete="new-password"
                floating
                rules={{
                  validate: (v) =>
                    v === getValues("password") || "Passwords do not match.",
                }}
              />
            </>
          )}
          {signup && (
            <div>
              <label>
                <input
                  required
                  type="checkbox"
                  {...register("terms", {
                    required: "Accept the demo terms to continue.",
                  })}
                  aria-invalid={!!errors.terms}
                  aria-describedby={errors.terms ? "terms-error" : undefined}
                />{" "}
                I accept the demo terms and conditions
              </label>
              {errors.terms && (
                <small role="alert" className="form-error" id="terms-error">
                  {errors.terms.message}
                </small>
              )}
            </div>
          )}
          {(normal || googleIdentity) && (
            <div className="line">
              <label>
                <input type="checkbox" {...register("remember")} /> Remember me
              </label>
              {(normal || googleIdentity.existing) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => switchMode("forgot")}
                >
                  Forgot password?
                </button>
              )}
            </div>
          )}
          {errors.root && (
            <div role="alert" className="form-error">
              {errors.root.message}
            </div>
          )}
          <button disabled={busy} className="primary">
            {busy
              ? "Please wait…"
              : googleIdentity
                ? googleIdentity.existing
                  ? "Unlock local account"
                  : "Create local account"
                : signup
                  ? "Create Account"
                  : forgot
                    ? "Reset password"
                    : "Login"}
          </button>
          {!googleIdentity && !forgot && (
            <>
              <div className="auth-divider">
                <span>or</span>
              </div>
              <button
                type="button"
                className="google-signin"
                disabled={busy}
                onClick={beginGoogleSignIn}
              >
                <GoogleMark />
                Continue with Google
              </button>
            </>
          )}
          {normal && (
            <div className="line blue">
              <button
                type="button"
                disabled={busy}
                onClick={() => submit({}, { name: "Aarav Sharma", id: "demo" })}
              >
                Demo Login
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  submit({}, { name: "Admin", id: "admin", admin: true })
                }
              >
                Demo Admin
              </button>
            </div>
          )}
          {!googleIdentity && (
            <button
              className="blue"
              type="button"
              disabled={busy}
              onClick={() => switchMode(normal ? "signup" : "login")}
            >
              {normal ? "Create Account" : "Back to login"}
            </button>
          )}
        </form>
      </FormProvider>
    </div>
  );
}
