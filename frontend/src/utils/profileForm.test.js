import { describe, it, expect } from "vitest";
import { isDirty, phoneProblem, toForm, toPayload } from "./profileForm";

describe("toForm / toPayload", () => {
  it("toForm turns missing values into empty strings", () => {
    expect(toForm(null)).toEqual({
      full_name: "",
      phone: "",
      country: "",
      city: "",
      bio: "",
    });
    expect(toForm({ full_name: "Asha", phone: null }).full_name).toBe("Asha");
  });

  it("toPayload trims values and turns blanks into null", () => {
    const form = { full_name: "  Asha  ", phone: "", country: "   ", city: "Delhi", bio: "" };
    expect(toPayload(form)).toEqual({
      full_name: "Asha",
      phone: null,
      country: null,
      city: "Delhi",
      bio: null,
    });
  });
});

describe("isDirty", () => {
  const saved = toForm({ full_name: "Asha", city: "Delhi" });

  it("is false for identical values", () => {
    expect(isDirty({ ...saved }, saved)).toBe(false);
  });

  it("ignores surrounding whitespace", () => {
    expect(isDirty({ ...saved, full_name: "  Asha " }, saved)).toBe(false);
  });

  it("is true once a field changes", () => {
    expect(isDirty({ ...saved, city: "Mumbai" }, saved)).toBe(true);
  });
});

describe("phoneProblem", () => {
  it("accepts an empty value (the field is optional)", () => {
    expect(phoneProblem("")).toBeNull();
    expect(phoneProblem("   ")).toBeNull();
  });

  it("accepts international numbers with spaces and punctuation", () => {
    expect(phoneProblem("+91 98765 43210")).toBeNull();
    expect(phoneProblem("+1 (415) 555-0132")).toBeNull();
  });

  it.each([["9876543210"], ["+12"], ["+0123456789"], ["abc"]])(
    "rejects %s",
    (value) => {
      expect(phoneProblem(value)).toMatch(/country code/);
    }
  );
});