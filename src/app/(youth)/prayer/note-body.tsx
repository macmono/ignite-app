"use client";

import { useLayoutEffect, useRef, useState } from "react";
import styles from "./wall.module.css";

/**
 * A request's text, cut off after a few lines so more notes fit on the screen. "More" only
 * shows when the text is actually cut off; opening it widens the note to the full wall.
 */
export function NoteBody({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);

  useLayoutEffect(() => {
    const p = ref.current;
    if (!p) return;
    const check = () => setCut(p.scrollHeight > p.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(p);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={styles.bodyWrap} data-open={open || undefined}>
      <p ref={ref} className={`${styles.body} ${open ? "" : styles.clamped}`}>{text}</p>
      {(cut || open) && (
        <button type="button" className={`btn-link ${styles.more}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? "Less" : "More"}
        </button>
      )}
    </div>
  );
}
