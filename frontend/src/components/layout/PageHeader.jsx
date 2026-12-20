import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="flex items-center gap-2 border-b border-base-300 px-3 py-3 sm:px-6">
      <Link to="/" className="btn btn-ghost btn-sm btn-circle md:hidden" aria-label="Back"><ArrowLeft className="size-5" /></Link>
      <div className="min-w-0 flex-1">
        <h1 className="text-lg font-bold">{title}</h1>
        {subtitle && <p className="text-xs opacity-60">{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}
