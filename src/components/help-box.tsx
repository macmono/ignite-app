"use client";

import { useState } from "react";
import { Icon } from "./icon";

/** "Need help?" — shown on Prayer and Me. The app isn't watched around the clock, so say so. */
export function HelpBox() {
  const [open, setOpen] = useState(false);
  return (
    <div className="col">
      <button type="button" className="btn-link row" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="alert" /> Need help?
      </button>
      {open && (
        <div className="card alert-card">
          <p><b>This app isn’t watched all the time.</b></p>
          <p>In danger right now: call <b>000</b>.</p>
          <p>Kids Helpline, any time: <b>1800 55 1800</b> (or webchat at kidshelpline.com.au).</p>
          <p>Or talk to a youth leader you trust.</p>
        </div>
      )}
    </div>
  );
}
