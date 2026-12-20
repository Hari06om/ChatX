import { MessageCircle, Video, ShieldCheck } from 'lucide-react';
import Logo from '../common/Logo';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="brand-gradient relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-24 -right-24 size-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-16 size-96 rounded-full bg-black/10 blur-2xl" />
        <div className="relative flex items-center gap-2.5 text-2xl font-extrabold">
          <div className="grid size-10 place-items-center rounded-xl bg-white/20 backdrop-blur">✕</div> ChatX
        </div>
        <div className="relative max-w-md">
          <h2 className="text-4xl leading-tight font-bold">Conversations that feel close, wherever you are.</h2>
          <ul className="mt-8 space-y-4 text-white/90">
            <li className="flex items-center gap-3"><MessageCircle className="size-5" /> Real-time messaging with read receipts</li>
            <li className="flex items-center gap-3"><Video className="size-5" /> Crystal-clear peer-to-peer audio &amp; video calls</li>
            <li className="flex items-center gap-3"><ShieldCheck className="size-5" /> Secure sessions with HTTP-only cookies</li>
          </ul>
        </div>
        <p className="relative text-sm text-white/70">© {new Date().getFullYear()} ChatX</p>
      </div>
      <div className="flex items-center justify-center bg-base-100 p-6 sm:p-10">
        <div className="w-full max-w-sm animate-fade-in">
          <div className="mb-8 lg:hidden"><Logo size="lg" /></div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 mb-8 opacity-60">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
