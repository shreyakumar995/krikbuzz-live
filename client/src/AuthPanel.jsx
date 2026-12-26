import { useState } from 'react';

export default function AuthPanel({ auth }) {
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (auth.user) {
    return (
      <section aria-label="Account" className="card row account-row" id="account">
        <span>Signed in as <strong>{auth.user.name}</strong></span>
        <button onClick={auth.logout}>Log out</button>
      </section>
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError('');
    const r = await (mode === 'login' ? auth.login(f) : auth.signup(f));
    setBusy(false);
    if (r.error) setError(r.error);
  }

  return (
    <section aria-label="Sign in" className="card" id="account">
      <h2>{mode === 'login' ? 'Log in' : 'Create account'} to predict and chat</h2>
      <form onSubmit={onSubmit}>
        {mode === 'signup' && (
          <label htmlFor="auth-name">Name
            <input id="auth-name" name="name" required autoComplete="name" />
          </label>
        )}
        <label htmlFor="auth-email">Email
          <input id="auth-email" name="email" type="email" required autoComplete="email" />
        </label>
        <label htmlFor="auth-password">Password
          <input id="auth-password" name="password" type="password" required minLength={6}
                 autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </label>
        <p role="alert" className="error">{error}</p>
        <button type="submit" className="primary" disabled={busy} aria-busy={busy}>
          {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up'}
        </button>
      </form>
      <button type="button" className="link"
              onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }}>
        {mode === 'login' ? 'New here? Create an account' : 'Have an account? Log in'}
      </button>
    </section>
  );
}