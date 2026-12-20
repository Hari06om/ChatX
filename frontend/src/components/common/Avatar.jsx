import { useState } from 'react';
import { assetUrl } from '../../utils/format';

const SIZES = { xs: 'size-8 text-xs', sm: 'size-10 text-sm', md: 'size-12 text-base', lg: 'size-20 text-2xl', xl: 'size-28 text-4xl' };
const COLORS = ['bg-primary', 'bg-secondary', 'bg-accent', 'bg-info', 'bg-success'];

export const initials = (name = '?') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';

export default function Avatar({ user, size = 'sm', online, className = '' }) {
  const [failed, setFailed] = useState(false);
  const src = assetUrl(user?.profilePicture || user?.image);
  const color = COLORS[(user?.name?.charCodeAt(0) || 0) % COLORS.length];
  return (
    <div className={`relative shrink-0 ${className}`}>
      {src && !failed ? (
        <img src={src} alt={user?.name || 'avatar'} onError={() => setFailed(true)} className={`${SIZES[size]} rounded-full object-cover`} />
      ) : (
        <div className={`${SIZES[size]} ${color} flex items-center justify-center rounded-full font-semibold text-white`} aria-label={user?.name}>
          {initials(user?.name)}
        </div>
      )}
      {online !== undefined && (
        <span
          className={`absolute right-0 bottom-0 block rounded-full ring-2 ring-base-100 ${size === 'lg' || size === 'xl' ? 'size-4' : 'size-3'} ${online ? 'bg-success' : 'bg-base-300'}`}
          title={online ? 'Online' : 'Offline'}
        />
      )}
    </div>
  );
}
