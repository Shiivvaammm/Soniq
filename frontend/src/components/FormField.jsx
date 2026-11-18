export default function FormField({ label, id, hint, ...inputProps }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm text-mute">
        {label}
      </label>
      <input
        id={id}
        {...inputProps}
        className="w-full rounded-md border border-edge bg-panel px-3 py-2 text-sm outline-none placeholder:text-mute focus:border-neon"
      />
      {hint && <p className="text-xs text-mute">{hint}</p>}
    </div>
  );
}