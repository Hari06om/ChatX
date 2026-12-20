export default function EmptyState({ icon: Icon, title, message, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 p-8 text-center animate-fade-in ${className}`}>
      {Icon && (
        <div className="grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="size-8" />
        </div>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {message && <p className="max-w-xs text-sm opacity-60">{message}</p>}
      {action}
    </div>
  );
}
