import { FormEvent, useState } from 'react';
import { apiFetch } from '../lib/api';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState('');

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus('Sending...');
    try {
      await apiFetch('/api/contact', { method: 'POST', body: JSON.stringify({ name, email, message, website }) });
      setStatus('Sent and verified by backend.');
      setName(''); setEmail(''); setMessage('');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Failed to send');
    }
  };

  return (
    <section className="max-w-2xl mx-auto px-6 py-16">
      <h1 className="text-4xl font-semibold text-white">Contact DEV LABS</h1>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href="mailto:lab.of_devv@yahoo.com" className="px-5 py-2.5 rounded-lg bg-cyan-400 text-slate-950 font-medium">Email lab.of_devv@yahoo.com</a>
        <a href="https://www.instagram.com/lab.of_devv_/" target="_blank" rel="noreferrer" className="px-5 py-2.5 rounded-lg glass-panel text-white">Instagram @lab.of_devv_</a>
      </div>
      <form onSubmit={onSubmit} className="mt-8 glass-panel rounded-xl p-6 space-y-4">
        <input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" />
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className="w-full rounded-lg bg-slate-950/70 border border-slate-700 px-4 py-2.5 text-white" />
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-lg bg-slate-950/70 border border-slate-700 px-4 py-2.5 text-white" />
        <textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Project notes, collaboration, or question..." className="w-full rounded-lg bg-slate-950/70 border border-slate-700 px-4 py-2.5 text-white" />
        <button type="submit" className="px-5 py-2.5 rounded-lg bg-cyan-500 text-slate-950 font-medium">Send Message</button>
        {status && <p className="text-sm text-cyan-300">{status}</p>}
      </form>
    </section>
  );
}
