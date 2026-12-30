import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._]{3,20}$/, { error: "Use 3 to 20 letters, numbers, dots or underscores." });

export const passcodeSchema = z
  .string()
  .min(8, { error: "Your passcode needs at least 8 characters." })
  .max(72, { error: "Your passcode can be up to 72 characters." });

/** "Ella T." or "ella t" → { firstName: "Ella", lastInitial: "T" }. No surnames. */
export const memberNameSchema = z
  .string()
  .trim()
  .transform((s) => s.replace(/\s+/g, " "))
  .pipe(
    z.string().regex(/^[A-Za-z][A-Za-z'’-]{0,29} [A-Za-z]\.?$/, {
      error: "Use first name and last initial only, for example Ella T.",
    }),
  )
  .transform((s) => {
    const [first, initial] = s.split(" ");
    return {
      firstName: first.charAt(0).toUpperCase() + first.slice(1),
      lastInitial: initial.charAt(0).toUpperCase(),
    };
  });

export const addMemberSchema = z.object({
  name: memberNameSchema,
  groupId: z.uuid({ error: "Choose a fellowship group." }),
  ageBand: z.enum(["12-14", "15-18"], { error: "Choose an age group." }),
  consentOn: z.iso.date({ error: "Enter the date the signed form was received." }),
  formFiled: z.literal("on", { error: "Tick to confirm the signed form is filed." }),
});

/** The first error message, for showing one clear line under a form. */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}
