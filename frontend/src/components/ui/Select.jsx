export default function Select({ label, error, id, className = "", children, ...props }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-brand-foreground">
          {label}
        </label>
      )}
      <select
        id={id}
        aria-invalid={error ? "true" : undefined}
        className={`w-full min-w-0 max-w-full rounded-lg border bg-brand-card px-3 py-2 text-sm text-brand-foreground outline-none transition focus:ring-2 focus:ring-brand-ring disabled:cursor-not-allowed disabled:opacity-50 ${
          error ? "border-brand-danger" : "border-brand-input"
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="text-xs text-brand-danger">{error}</span>}
    </div>
  );
}