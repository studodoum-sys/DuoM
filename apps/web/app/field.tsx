import { useId } from "react";

export const inputCls =
  "w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-[15px] text-fg placeholder:text-muted/70 focus:border-fg/60 focus:outline-none aria-[invalid=true]:border-sev-high";

// A visible label above the control, "(required)" / "(optional)" after it, a hint, and the error under the field.
// The child gets id / aria-invalid / aria-describedby from a render prop, so any input, textarea or select fits.
export function Field({
  label,
  required,
  marks,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  marks: { required: string; optional: string };
  hint?: string;
  error?: string;
  children: (p: { id: string; "aria-invalid"?: true; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = useId();
  const note = `${id}-note`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-medium">
        {label} <span className="font-normal text-muted">{required ? marks.required : marks.optional}</span>
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": hint || error ? note : undefined })}
      {(error || hint) && (
        <p id={note} role={error ? "alert" : undefined} className={`text-[12px] ${error ? "text-sev-high" : "text-muted"}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
