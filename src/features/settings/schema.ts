import { z } from "zod";
import { forms, type Values } from "./config";
export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,30}$/, "Use 3–30 letters, numbers, periods or underscores.")
  .refine(
    (v) =>
      !["admin", "support", "wandertrek", "administrator", "root", "help", "settings", "api"].includes(
        v,
      ),
    "That username is reserved.",
  );
export const phone = z
  .string()
  .regex(/^\+[1-9]\d{6,14}$/, "Include the country calling code, for example +91.")
  .or(z.literal(""));
export const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Use at most 72 UTF-8 bytes.")
  .refine((v) => !/^([\s\S])\1+$/.test(v), "Use more than one distinct character.")
  .refine(
    (v) =>
      !/^(password|qwerty|12345678|letmein|welcome|iloveyou|admin|abc123)[\d!@]*$/i.test(
        v,
      ),
    "Choose a less common password.",
  );
export function parseForm(key: string, input: unknown) {
  const shape: Record<string, z.ZodType> = {};
  for (const f of forms[key]) {
    let item: z.ZodType = z
      .string()
      .trim()
      .max(f.key === "bio" ? 1200 : 150);
    if (f.kind === "switch") item = z.boolean();
    if (f.kind === "multi") item = z.array(z.enum(f.options)).max(f.options.length);
    if (f.kind === "select") item = z.enum(["", ...f.options]);
    if (f.kind === "number")
      item = z.string().regex(/^(\d{1,9}(\.\d{1,2})?)?$/, "Enter a non-negative amount.");
    if (f.key === "username") item = username.or(z.literal(""));
    if (f.key === "phoneNumber") item = phone;
    if (f.key === "name") item = z.string().trim().min(1).max(80);
    if (f.key === "website") item = z.url({ protocol: /^https?$/ }).or(z.literal(""));
    if (f.key === "dateOfBirth")
      item = z.iso
        .date()
        .refine((v) => Date.parse(v) <= Date.now(), "Choose a past date.")
        .or(z.literal(""));
    if (f.key === "timezone")
      item = z
        .string()
        .max(80)
        .refine((v) => {
          if (!v) return true;
          try {
            new Intl.DateTimeFormat("en", { timeZone: v });
            return true;
          } catch {
            return false;
          }
        }, "Choose a valid time zone.");
    shape[f.key] = item.optional();
  }
  const parsed = z.strictObject(shape).parse(input) as Values;
  if (parsed.minimum && parsed.maximum && Number(parsed.minimum) > Number(parsed.maximum))
    throw new z.ZodError([
      { code: "custom", message: "Maximum must be at least the minimum.", path: ["maximum"] },
    ]);
  return parsed;
}
