"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";

/** A row of chip buttons that switches between panels already rendered on the server. */
export function ChipTabs({
  label,
  options,
  panels,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  panels: Record<string, ReactNode>;
}) {
  const [current, setCurrent] = useState(options[0]?.value ?? "");
  return (
    <>
      <div className="chips" role="group" aria-label={label}>
        {options.map((o) => {
          const on = o.value === current;
          return (
            <button key={o.value} type="button" className="chip-btn" aria-pressed={on} onClick={() => setCurrent(o.value)}>
              {on && <Icon name="check" size={16} />}
              {o.label}
            </button>
          );
        })}
      </div>
      {panels[current]}
    </>
  );
}
