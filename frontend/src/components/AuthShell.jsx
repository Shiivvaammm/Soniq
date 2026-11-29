export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto max-w-md py-8">
      <div className="glass-panel relative overflow-hidden rounded-2xl p-6 md:p-8">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-neon via-magenta to-neon opacity-80"
        />
        <div className="mb-6 space-y-1">
          <h2 className="font-display text-2xl tracking-wider">{title}</h2>
          {subtitle && <p className="text-sm text-mute">{subtitle}</p>}
        </div>
        {children}
        {footer && <div className="mt-6 border-t border-edge pt-4 text-sm text-mute">{footer}</div>}
      </div>
    </div>
  );
}