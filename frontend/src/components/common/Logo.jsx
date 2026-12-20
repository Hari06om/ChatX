export default function Logo({ size = 'md', withText = true }) {
  const box = size === 'lg' ? 'size-12 rounded-2xl' : 'size-9 rounded-xl';
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className={`brand-gradient ${box} grid place-items-center shadow-lg shadow-primary/30`}>
        <svg viewBox="0 0 24 24" className="size-1/2 text-white" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </div>
      {withText && (
        <span className={`font-extrabold tracking-tight ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}>
          Chat<span className="text-primary">X</span>
        </span>
      )}
    </div>
  );
}
