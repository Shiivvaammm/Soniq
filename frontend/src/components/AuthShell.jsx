export default function AuthShell({ title, children, footer }) {
  return (
    <div className="mx-auto max-w-sm space-y-6 py-8">
      <h2 className="font-display text-2xl tracking-wider">{title}</h2>
      {children}
      <div className="text-sm text-mute">{footer}</div>
    </div>
  );
}