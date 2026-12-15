import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FormProvider,
  useController,
  useForm,
  useFormContext,
} from "react-hook-form";
import { parsePhoneNumberFromString } from "libphonenumber-js/mobile";
import {
  ArrowRight,
  Building2,
  CircleCheck,
  ImagePlus,
  LockKeyhole,
  UserRound,
  X,
} from "lucide-react";
import { useApp } from "./model";
import { FormField, emailPattern, personName } from "./FormField";

const types = [
  "Hotel",
  "Resort",
  "Villa",
  "Homestay",
  "Apartment",
  "House",
  "Cottage",
  "Guest house",
  "Hostel",
  "Other",
];
const amenities = [
  "Wi-Fi",
  "Air conditioning",
  "Parking",
  "Kitchen",
  "Swimming pool",
  "Breakfast",
  "Pet friendly",
  "Step-free access",
];
const maxPhotos = 6;
const photoTypes = ["image/jpeg", "image/png", "image/webp"];

function mobile(value) {
  if (!/^\+[\d ()-]+$/.test(value)) return;
  const parsed = parsePhoneNumberFromString(value, { extract: false });
  if (parsed?.isValid()) return parsed.number;
}

function numberRules(min, max) {
  return {
    valueAsNumber: true,
    validate: (v) =>
      (Number.isInteger(v) && v >= min && v <= max) ||
      "Enter a whole number from " +
        min +
        " to " +
        max.toLocaleString("en-IN") +
        ".",
  };
}

// Re-encode the pixels so uploaded originals and their location metadata
// never enter the saved record. Process one photo at a time on small devices.
async function preparePhoto(file) {
  if (!photoTypes.includes(file.type) || file.size > 5 * 1024 * 1024)
    throw new Error("Choose JPG, PNG or WebP photos up to 5 MB each.");
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("This photo could not be opened. Choose a different file.");
  });
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.84);
  } finally {
    image.close();
  }
}

function Photos({ reading, setReading }) {
  const {
    setError,
    clearErrors,
    formState: { isSubmitting },
  } = useFormContext();
  const {
    field,
    fieldState: { error },
  } = useController({
    name: "photos",
    rules: {
      validate: (photos) =>
        photos.length > 0 || "Add at least one property photo.",
    },
  });
  const photos = field.value;
  function update(next) {
    clearErrors("photos");
    field.onChange(next);
  }
  async function choose(event) {
    const files = Array.from(event.target.files);
    event.target.value = "";
    if (!files.length) return;
    setReading(true);
    try {
      if (files.length + photos.length > maxPhotos)
        throw new Error(
          "You can add up to six photos. Remove a photo or select fewer files.",
        );
      const next = [...photos];
      for (const file of files) next.push(await preparePhoto(file));
      update(next);
    } catch (err) {
      setError("photos", { message: err.message });
    } finally {
      setReading(false);
    }
  }
  return (
    <div className="property-photos">
      <label className="photo-picker">
        <ImagePlus aria-hidden="true" size={26} />
        <span>Choose property photos</span>
        <small id="photo-help">
          1–6 photos · JPG, PNG or WebP · Up to 5 MB each
        </small>
        <input
          type="file"
          name={field.name}
          ref={field.ref}
          aria-label="Choose property photos"
          multiple
          accept={photoTypes.join(",")}
          aria-required="true"
          aria-invalid={!!error}
          aria-describedby={error ? "photo-help photo-error" : "photo-help"}
          disabled={reading || isSubmitting}
          onChange={choose}
        />
      </label>
      <small role="status">
        {reading
          ? "Preparing photos…"
          : photos.length > 0 && photos.length + " of 6 photos added"}
      </small>
      {error && (
        <small className="form-error" role="alert" id="photo-error">
          {error.message}
        </small>
      )}
      {photos.length > 0 && (
        <div className="property-gallery">
          {photos.map((src, i) => (
            <div key={i}>
              <img src={src} alt={"Preview of property photo " + (i + 1)} />
              <button
                type="button"
                aria-label={"Remove photo " + (i + 1)}
                disabled={reading || isSubmitting}
                onClick={() => update(photos.filter((_, index) => index !== i))}
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PropertySection({ title, icon: Icon, children }) {
  return (
    <fieldset className="box property-section">
      <legend>
        <Icon size={20} aria-hidden="true" />
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

export function ListProperty() {
  const { user, submitProperty } = useApp();
  const [reading, setReading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const successTitle = useRef(null);
  const methods = useForm({
    defaultValues: {
      ownerName: user.name,
      email: user.demo ? "" : user.id,
      phone: user.phone ? "+91 " + user.phone : "",
      photos: [],
      amenities: [],
    },
  });
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = methods;

  useEffect(() => {
    if (submitted) {
      window.scrollTo({ top: 0, behavior: "instant" });
      successTitle.current.focus();
    }
  }, [submitted]);
  async function submit(data) {
    if (reading || isSubmitting) return;
    try {
      await submitProperty({ ...data, phone: mobile(data.phone) });
      reset();
      setSubmitted(true);
    } catch {
      setError("root", {
        message:
          "Could not save this listing. Check your browser storage or remove a photo and try again.",
      });
    }
  }

  if (submitted)
    return (
      <main className="body wrap property-page">
        <section className="box property-success stack">
          <CircleCheck size={48} className="green" aria-hidden="true" />
          <div role="status">
            <h2 tabIndex={-1} ref={successTitle}>
              Property submitted successfully
            </h2>
          </div>
          <p>
            {user.demo
              ? "Your listing is available until you log out of this demo session."
              : "Your private listing is saved to this account in this browser."}
          </p>
          <Link className="primary" to="/account/My Properties">
            View my properties <ArrowRight size={18} />
          </Link>
          <button
            type="button"
            className="blue"
            onClick={() => setSubmitted(false)}
          >
            List another property
          </button>
        </section>
      </main>
    );

  return (
    <main className="body wrap property-page">
      <div className="line property-heading">
        <div>
          <h1>List your property</h1>
          <p>All fields are required except amenities.</p>
        </div>
        <Link to="/account/My Properties">
          My properties <ArrowRight size={17} />
        </Link>
      </div>
      <FormProvider {...methods}>
        <form noValidate className="stack" onSubmit={handleSubmit(submit)}>
          <PropertySection icon={UserRound} title="Owner details">
            <div className="property-grid contact-grid">
              <FormField
                name="ownerName"
                label="Owner’s name"
                autoComplete="name"
                maxLength={80}
                rules={{ validate: personName }}
              />
              <FormField
                name="phone"
                label="Mobile number with country code"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98765 43210"
                maxLength={30}
                rules={{
                  validate: (v) =>
                    !!mobile(v) ||
                    "Enter a mobile number with its country code, such as +91 98765 43210.",
                }}
              />
              <FormField
                name="email"
                type="email"
                label="Email address"
                autoComplete="email"
                placeholder="owner@example.com"
                maxLength={254}
                rules={{
                  pattern: {
                    value: emailPattern,
                    message: "Enter a valid email address.",
                  },
                }}
              />
            </div>
          </PropertySection>
          <PropertySection icon={Building2} title="Property details">
            <div className="property-grid details-grid">
              <FormField
                name="title"
                label="Property title"
                className="half"
                maxLength={120}
                placeholder="e.g. Sea View Cottage"
                rules={{
                  minLength: {
                    value: 3,
                    message: "Enter at least 3 characters.",
                  },
                }}
              />
              <FormField
                name="type"
                label="Property type"
                as="select"
                className="half"
              >
                <option value="">Select property type</option>
                {types.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </FormField>
              <FormField
                name="address"
                label="Address or location"
                className="full"
                autoComplete="street-address"
                placeholder="Street, city and country"
                maxLength={300}
                rules={{
                  minLength: {
                    value: 3,
                    message: "Enter the property address or location.",
                  },
                }}
              />
              <FormField
                name="price"
                label="Price per night (₹)"
                type="number"
                inputMode="numeric"
                min={1}
                max={99999999}
                rules={numberRules(1, 99999999)}
              />
              <FormField
                name="bedrooms"
                label="Bedrooms"
                type="number"
                inputMode="numeric"
                min={0}
                max={999}
                rules={numberRules(0, 999)}
              />
              <FormField
                name="bathrooms"
                label="Bathrooms"
                type="number"
                inputMode="numeric"
                min={1}
                max={999}
                rules={numberRules(1, 999)}
              />
              <FormField
                name="area"
                label="Area (sq ft)"
                type="number"
                inputMode="numeric"
                min={1}
                max={99999999}
                rules={numberRules(1, 99999999)}
              />
              <FormField
                name="description"
                as="textarea"
                label="Description"
                className="full"
                rows={4}
                maxLength={3000}
                placeholder="Describe the space, surroundings and what makes your stay special."
              />
              <fieldset className="full">
                <legend>Amenities (optional)</legend>
                <div className="property-amenities">
                  {amenities.map((item) => (
                    <label key={item}>
                      <input
                        type="checkbox"
                        {...register("amenities")}
                        value={item}
                      />{" "}
                      {item}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </PropertySection>
          <PropertySection title="Property photos" icon={ImagePlus}>
            <Photos reading={reading} setReading={setReading} />
          </PropertySection>
          <div className="property-actions line">
            <small>
              <LockKeyhole size={17} aria-hidden="true" />
              {user.demo
                ? "Demo listings are cleared on logout. Use fictional details."
                : "Only you can view this listing in this browser. Use fictional details."}
            </small>
            <button className="primary" disabled={reading || isSubmitting}>
              {isSubmitting ? "Saving…" : "Submit property"}{" "}
              <ArrowRight size={18} />
            </button>
          </div>
          {errors.root && (
            <div role="alert" className="form-error">
              {errors.root.message}
            </div>
          )}
        </form>
      </FormProvider>
    </main>
  );
}

export function MyProperties() {
  const { loadProperties, money } = useApp();
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    loadProperties()
      .then((rows) => active && setList(rows))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [loadProperties]);
  if (failed)
    return (
      <p role="alert">
        Couldn't load your properties. Check your browser storage and reload.
      </p>
    );
  if (!list) return <p role="status">Loading properties…</p>;
  return (
    <>
      <Link to="/list-property" className="blue">
        List your property →
      </Link>
      {!list.length && <p>No properties submitted yet.</p>}
      {list.map((item) => (
        <details key={item.id} className="tile saved-property">
          <summary>
            {item.title} · {item.type} · {money(item.price)} per night
          </summary>
          <div className="property-gallery">
            {item.photos.map((photo, i) => (
              <img
                loading="lazy"
                key={i}
                src={photo}
                alt={item.title + " · photo " + (i + 1)}
              />
            ))}
          </div>
          <p>{item.address}</p>
          <p>
            {item.bedrooms === 0
              ? "Studio"
              : item.bedrooms === 1
                ? "1 bedroom"
                : item.bedrooms + " bedrooms"}{" "}
            ·{" "}
            {item.bathrooms === 1
              ? "1 bathroom"
              : item.bathrooms + " bathrooms"}{" "}
            · {item.area} sq ft
          </p>
          <p>{item.description}</p>
          {item.amenities.length > 0 && <p>{item.amenities.join(" · ")}</p>}
          <b>Owner details</b>
          <p>
            {item.ownerName} · {item.phone} · {item.email}
          </p>
        </details>
      ))}
    </>
  );
}
