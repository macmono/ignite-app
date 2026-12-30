"use client";

import { useActionState } from "react";
import { deleteMyAccount, type DeleteState } from "../actions";

export function DeleteForm() {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteMyAccount, {});
  return (
    <form action={action} className="col">
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Deleting…" : "Yes, delete it all"}</button>
    </form>
  );
}
