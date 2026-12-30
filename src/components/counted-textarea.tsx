"use client";

import { useState, type ComponentProps } from "react";

/**
 * A text box that shows how many characters are left ("120 / 500") and grows downwards
 * as you type, so long text wraps instead of running off the page (user testing).
 * Works with value/onChange or defaultValue. maxLength is required: it's the limit shown.
 */
export function CountedTextarea({
  maxLength,
  onChange,
  className,
  ...props
}: ComponentProps<"textarea"> & { maxLength: number }) {
  const start = String(props.value ?? props.defaultValue ?? "");
  const [typed, setTyped] = useState(start.length);
  const length = props.value !== undefined ? String(props.value).length : typed;
  const countId = `${props.id ?? props.name ?? "text"}-count`;
  const near = length >= maxLength * 0.9;
  return (
    <div className="counted">
      <textarea
        {...props}
        maxLength={maxLength}
        className={`${className ?? "field"} grow`}
        aria-describedby={[props["aria-describedby"], countId].filter(Boolean).join(" ")}
        onChange={(e) => {
          setTyped(e.target.value.length);
          onChange?.(e);
        }}
      />
      <span id={countId} className={near ? "count near" : "count"} aria-live={near ? "polite" : "off"}>
        {length} / {maxLength}
      </span>
    </div>
  );
}
