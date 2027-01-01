import { z } from "zod";

export const idSchema = z.uuid({ error: "That item couldn’t be found." });

export const postBodySchema = z
  .string()
  .trim()
  .min(1, { error: "Write something first." })
  .max(500, { error: "Keep it to 500 characters." });

export const replyBodySchema = z
  .string()
  .trim()
  .min(1, { error: "Write a reply first." })
  .max(300, { error: "Keep replies to 300 characters." });

export const reportTypeSchema = z.enum(["post", "reply"]);
export const reportReasonSchema = z.enum(["unkind", "spam", "worried"], { error: "Choose a reason." });

export const reportSchema = z.object({
  type: reportTypeSchema,
  id: idSchema,
  reason: reportReasonSchema,
});

/** Messages shown to young people. */
export const PAUSED = "Posting is paused until a leader gets your updated consent form. You can still read and pray.";
export const GONE = "This isn’t here any more. It may have been hidden or deleted.";
export const TRY_AGAIN = "Something went wrong. Try again in a minute.";
