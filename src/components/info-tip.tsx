"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

/**
 * An (i) button labelled "About this" that opens a short explanation (user testing, 31 Dec:
 * "cut most of the instructional text"). It uses the browser's own popover, so Escape and a tap
 * outside close it, and focus returns to the button. Never put safety words in here (who can see
 * a post, consent pauses, Need help?, the NIV notice): those stay on the page.
 */
export function InfoTip({ children, label = "About this" }: { children: ReactNode; label?: string }) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = pop.current;
    const b = btn.current;
    if (!p || !b) return;
    // Sit just under the button (or above it if there's no room), inside the screen.
    const place = () => {
      const r = b.getBoundingClientRect();
      const w = Math.min(320, window.innerWidth - 24);
      p.style.inset = "auto";
      p.style.margin = "0";
      p.style.width = `${w}px`;
      p.style.left = `${Math.max(12, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 12))}px`;
      const below = r.bottom + 6;
      p.style.top = `${below + p.offsetHeight > window.innerHeight - 12 ? Math.max(12, r.top - 6 - p.offsetHeight) : below}px`;
    };
    const close = () => p.hidePopover();
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") {
        place();
        window.addEventListener("scroll", close, { passive: true, once: true });
        window.addEventListener("resize", close, { once: true });
      } else {
        window.removeEventListener("scroll", close);
        window.removeEventListener("resize", close);
      }
    };
    p.addEventListener("toggle", onToggle);
    return () => {
      p.removeEventListener("toggle", onToggle);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, []);

  return (
    <>
      <button ref={btn} type="button" className="info-btn" popoverTarget={id} aria-label={label}>
        <span className="info-i" aria-hidden="true">i</span>
      </button>
      <div ref={pop} id={id} popover="auto" className="info-pop" role="note" aria-label={label}>
        <div className="info-body">{children}</div>
        <button type="button" className="btn-link" popoverTarget={id} popoverTargetAction="hide">Close</button>
      </div>
    </>
  );
}
