// Messages for the passcode reset. They never say whether a username exists.

export const LOCKED = "Too many tries on this device. Wait 15 minutes, or ask a leader for help.";
export const USED_OR_EXPIRED = "That reset code has expired or been used. Ask a leader for a new one.";
export const NOT_SAVED = "Couldn’t save your new passcode. Ask a leader for a new reset code.";

/** One message for a wrong username, a wrong code, or both. */
export function wrongMessage(left: number): string {
  if (left <= 0) return LOCKED;
  return `That username and reset code don’t match. Check them and try again (${left} ${left === 1 ? "try" : "tries"} left).`;
}
