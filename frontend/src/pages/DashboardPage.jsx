import { MessageCircle, Users, Video, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/common/Logo';

export default function DashboardPage() {
  const { user } = useAuth();
  return (
    <div className="chat-wallpaper flex flex-1 flex-col items-center justify-center p-8 text-center">
      <div className="animate-fade-in max-w-md">
        <div className="mx-auto mb-6 w-fit"><Logo size="lg" /></div>
        <h2 className="text-2xl font-bold">Hi {user?.name?.split(' ')[0]}, welcome to ChatX</h2>
        <p className="mt-2 opacity-60">Select a conversation or search for someone to start chatting. Call anyone with one tap from their chat.</p>
        <div className="mt-8 grid grid-cols-3 gap-3 text-sm">
          {[[MessageCircle, 'Messages'], [Users, 'Group chats'], [Video, 'Video calls']].map(([Icon, label]) => (
            <div key={label} className="rounded-box bg-base-100 p-4 shadow-sm">
              <Icon className="mx-auto mb-2 size-6 text-primary" />
              {label}
            </div>
          ))}
        </div>
        <p className="mt-8 flex items-center justify-center gap-1.5 text-xs opacity-50"><Lock className="size-3" /> Messages and calls are powered by Stream</p>
      </div>
    </div>
  );
}
