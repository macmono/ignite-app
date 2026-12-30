"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

/** A submit button that can't be pressed twice while its form is being sent. */
export function PendingButton(props: Omit<ComponentProps<"button">, "type">) {
  const { pending } = useFormStatus();
  return <button {...props} type="submit" disabled={pending || props.disabled} aria-busy={pending || undefined} />;
}
