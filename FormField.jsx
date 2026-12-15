import React, { useId } from "react";
import { useFormContext } from "react-hook-form";

export const emailPattern =
  /^[^\s@.]+(?:\.[^\s@.]+)*@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)*\.[a-z]{2,}$/i;
export const personName = (value) =>
  (value.length >= 2 && /\p{L}/u.test(value)) ||
  "Enter a name with at least two characters.";

export function FormField({
  label,
  name,
  as: Control = "input",
  rules,
  floating,
  className = "",
  ...attrs
}) {
  const id = useId();
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const error = errors[name];
  const trim = (text) => (typeof text === "string" ? text.trim() : text);
  const caption = <span>{label}</span>;
  return (
    <div className={"form-field " + className}>
      <label className={floating ? "floating" : undefined} htmlFor={id}>
        {!floating && caption}
        <Control
          id={id}
          required
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
          {...attrs}
          {...register(name, {
            required: label + " is required.",
            setValueAs: attrs.autoComplete?.endsWith("password")
              ? undefined
              : trim,
            ...rules,
          })}
        />
        {floating && caption}
      </label>
      {error && (
        <small className="form-error" role="alert" id={id + "-error"}>
          {error.message}
        </small>
      )}
    </div>
  );
}
