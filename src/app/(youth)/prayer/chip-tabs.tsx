"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";

/** A row of chip buttons that switches between panels already rendered on the server. */
export function ChipTabs({
  label,
  options,
  panels,
  variant = "main",
}: {
  label: string;
  /** "sub" draws a quieter filter row, so filters inside a tab don't look like the main tabs. */
  variant?: "main" | "sub";
  options: readonly { value: string; label: string }[];
  panels: Record<string, ReactNode>;
}) {
  const [current, setCurrent] = useState(options[0]?.value ?? "");
  return (
    <>
      <div className={variant === "sub" ? "chips sub-tabs" : "chips"} role="group" aria-label={label}>
        {options.map((o) => {
          const on = o.value === current;
          return (
            <button key={o.value} type="button" className={variant === "sub" ? "sub-tab" : "chip-btn"} aria-pressed={on} onClick={() => setCurrent(o.value)}>
              {on && variant === "main" && <Icon name="check" size={16} />}
              {o.label}
            </button>
          );
        })}
      </div>
      {panels[current]}
    </>
  );
}
