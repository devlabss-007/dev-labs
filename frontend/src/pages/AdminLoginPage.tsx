import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, setCsrfToken } from '../lib/api';

export function AdminLoginPage() {
  const [email, setEmail] = useState('debargha.is.online@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiFetch<{ csrfToken: string }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setCsrfToken(res.csrfToken);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    }
  };

  return (
    <section className="max-w-md mx-auto px-6 py-24">
      <form onSubmit={submit} className="glass-panel rounded-xl p-8 space-y-4">
        <h1 className="text-2xl font-semibold text-white">DEV LABS Admin</h1>
        <p className="text-xs text-slate-400">Server-enforced session & 1-hour lockout after 4 failures.</p>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-white" />
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-white" />
        {error && <p className="text-sm text-rose-400">{error}</p>}
        <button className="w-full py-2.5 rounded-lg bg-cyan-400 text-slate-950 font-medium">Sign In</button>
      </form>
    </section>
  );
}
