export const FIELDS = ["full_name", "phone", "country", "city", "bio"];
export const BIO_MAX = 500;

// Server data -> form values (the inputs need strings, never null).
export const toForm = (profile) =>
  Object.fromEntries(FIELDS.map((f) => [f, profile?.[f] ?? ""]));

// Form values -> what we send: trimmed, with blanks as null.
export const toPayload = (form) =>
  Object.fromEntries(FIELDS.map((f) => [f, (form[f] ?? "").trim() || null]));

export const isDirty = (form, saved) =>
  FIELDS.some((f) => (form[f] ?? "").trim() !== (saved[f] ?? "").trim());

// The same rule the server enforces, so people get instant feedback.
const PHONE_NOISE = /[\s\-().]/g;
export function phoneProblem(value) {
  const cleaned = (value ?? "").replace(PHONE_NOISE, "");
  if (!cleaned) return null; // empty is fine: the field is optional
  return /^\+[1-9]\d{6,14}$/.test(cleaned)
    ? null
    : "Include the country code, for example +91 98765 43210.";
}