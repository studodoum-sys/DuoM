"use client";

import { closeRequests } from "./actions";

// Deletes a handled report (or every flag of one review, or a waitlist entry) after asking once: the address to reply to goes with it.
export function DoneForm({ ids, label, ask }: { ids: number[]; label: string; ask: string }) {
  return (
    <form action={closeRequests}>
      {ids.map((id) => (
        <input key={id} type="hidden" name="id" value={id} />
      ))}
      <button className="press btn btn-sm btn-soft" onClick={(e) => !confirm(ask) && e.preventDefault()}>
        {label}
      </button>
    </form>
  );
}
