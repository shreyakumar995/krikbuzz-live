import { useState } from 'react';
import { api } from './api';

const KEY = 'krikbuzz_auth';
function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
function save(v) {
  try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* private mode */ }
}

export function useAuth() {
  const [session, setSession] = useState(load);   // { token, user } or null

  async function submit(mode, fields) {
    const r = await api(`/api/auth/${mode}`, { method: 'POST', body: fields });
    if (!r.ok) return { error: r.data?.error || 'Something went wrong' };
    save(r.data);
    setSession(r.data);
    return {};
  }

  return {
    token: session?.token || null,
    user: session?.user || null,
    login: (f) => submit('login', f),
    signup: (f) => submit('signup', f),
    logout: () => { save(null); setSession(null); },
  };
}