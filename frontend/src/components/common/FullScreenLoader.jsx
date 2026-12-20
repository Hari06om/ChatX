import Logo from './Logo';

export default function FullScreenLoader() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 bg-base-200">
      <Logo size="lg" />
      <span className="loading loading-dots loading-md text-primary" aria-label="Loading" />
    </div>
  );
}
