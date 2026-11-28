export default function FormField({ label, id, hint, error, ...inputProps }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm text-mute">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        {...inputProps}
        className="w-full rounded-md border border-edge bg-panel px-3 py-2 text-sm outline-none placeholder:text-mute focus:border-neon"
      />
      {error ? (
        <p id={`${id}-note`} role="alert" className="text-xs text-magenta">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-note`} className="text-xs text-mute">
            {hint}
          </p>
        )
      )}
    </div>
  );
}