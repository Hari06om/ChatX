import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

export default function PasswordInput({ value, onChange, placeholder = 'Password', name = 'password', autoComplete = 'current-password', required = true }) {
  const [show, setShow] = useState(false);
  return (
    <label className="input input-bordered flex w-full items-center gap-2">
      <Lock className="size-4 opacity-50" />
      <input
        type={show ? 'text' : 'password'}
        className="grow"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        minLength={6}
      />
      <button type="button" className="btn btn-ghost btn-xs btn-circle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </label>
  );
}
