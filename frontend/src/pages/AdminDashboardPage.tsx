import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, CheckCircle2, Clock, Copy, Trash2, Eye, Send, Undo2 } from 'lucide-react';
import { apiFetch, setCsrfToken } from '../lib/api';

interface AdminProject {
  id: string;
  title: string;
  slug: string;
  category?: string;
  category_slug?: string;
  status: 'draft' | 'published';
  short_description: string;
  cover_image_url?: string | null;
  updated_at?: string;
}

type Tab = 'add' | 'process' | 'published';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('add');
  const [stats, setStats] = useState<{ total: number; published: number; drafts: number } | null>(null);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [title, setTitle] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [categorySlug, setCategorySlug] = useState('electronics');
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const sess = await apiFetch<{ csrfToken: string }>('/api/admin/session');
    setCsrfToken(sess.csrfToken);
    const [dash, list] = await Promise.all([
      apiFetch<{ stats: { total: number; published: number; drafts: number } }>('/api/admin/dashboard'),
      apiFetch<{ projects: AdminProject[] }>('/api/admin/projects'),
    ]);
    setStats(dash.stats);
    setProjects(list.projects);
  };

  useEffect(() => {
    load().catch(() => navigate('/admin/login'));
  }, []);

  const handleAddAndProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setMsg('Please enter a project title.');
      return;
    }
    setUploading(true);
    setMsg(zipFile ? 'Validating ZIP, uploading assets to R2, and queuing in Process tab...' : 'Saving project to Process tab...');
    try {
      if (zipFile) {
        const fd = new FormData();
        fd.append('title', title.trim());
        fd.append('short_description', shortDesc.trim());
        fd.append('category_slug', categorySlug);
        fd.append('zip', zipFile);
        await apiFetch('/api/admin/projects/upload-zip', { method: 'POST', body: fd });
      } else {
        await apiFetch('/api/admin/projects', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            short_description: shortDesc.trim(),
            category_slug: categorySlug,
            status: 'draft',
          }),
        });
      }
      setTitle('');
      setShortDesc('');
      setZipFile(null);
      setMsg('Project queued in Process tab! Review it there and click Publish when ready.');
      await load();
      setTab('process');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const togglePublish = async (p: AdminProject) => {
    const next = p.status === 'published' ? 'draft' : 'published';
    await apiFetch(`/api/admin/projects/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    setMsg(next === 'published' ? `"${p.title}" is now live on the public website.` : `"${p.title}" moved back to Process.`);
    await load();
  };

  const duplicateProject = async (id: string) => {
    await apiFetch(`/api/admin/projects/${id}/duplicate`, { method: 'POST' });
    await load();
  };

  const deleteProject = async (p: AdminProject) => {
    if (!window.confirm(`Delete "${p.title}" permanently?`)) return;
    await apiFetch(`/api/admin/projects/${p.id}`, { method: 'DELETE' });
    await load();
  };

  const logout = async () => {
    await apiFetch('/api/admin/logout', { method: 'POST' });
    setCsrfToken('');
    navigate('/admin/login');
  };

  const processItems = projects.filter((p) => p.status === 'draft');
  const publishedItems = projects.filter((p) => p.status === 'published');

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.26em] text-cyan-500 dark:text-cyan-400">Private Admin CMS</p>
          <h1 className="text-3xl font-semibold mt-1">DEV LABS Studio</h1>
        </div>
        <button onClick={logout} className="ios-glass px-4 py-2 rounded-xl text-sm font-medium">
          Logout
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-3 gap-4">
          <div className="ios-glass p-5 rounded-2xl">
            <div className="text-xs opacity-65">Total Projects</div>
            <div className="text-2xl font-semibold mt-1">{stats.total || 0}</div>
          </div>
          <div className="ios-glass p-5 rounded-2xl">
            <div className="text-xs opacity-65">In Process (Drafts)</div>
            <div className="text-2xl font-semibold mt-1 text-amber-500">{stats.drafts || 0}</div>
          </div>
          <div className="ios-glass p-5 rounded-2xl">
            <div className="text-xs opacity-65">Published Live</div>
            <div className="text-2xl font-semibold mt-1 text-cyan-500">{stats.published || 0}</div>
          </div>
        </div>
      )}

      {/* iPhone-style Segmented Control Tabs */}
      <div className="ios-glass p-1.5 rounded-2xl inline-flex flex-wrap gap-1">
        {[
          { id: 'add', label: 'Add Project', icon: Upload },
          { id: 'process', label: `Process (${processItems.length})`, icon: Clock },
          { id: 'published', label: `Published (${publishedItems.length})`, icon: CheckCircle2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition ${
                active ? 'bg-cyan-500 text-slate-950 shadow-sm' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div className="ios-glass px-4 py-3 rounded-xl text-sm text-cyan-600 dark:text-cyan-300">
          {msg}
        </div>
      )}

      {tab === 'add' && (
        <form onSubmit={handleAddAndProcess} className="ios-glass rounded-3xl p-6 sm:p-8 space-y-5 max-w-3xl">
          <h2 className="text-xl font-semibold">Add New Project</h2>
          <p className="text-sm opacity-75">
            Enter your title &amp; description, then attach a <code>.zip</code> containing <code>blog.md</code>, <code>images/</code>, <code>videos/</code>, <code>diagrams/</code>, and <code>documents/</code>. Everything processes on the backend and lands in the <strong>Process</strong> tab first.
          </p>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-80">Project Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Jarvis Voice Assistant"
                className="w-full rounded-xl bg-transparent border border-slate-400/30 px-4 py-2.5 outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-80">Description</label>
              <textarea
                required
                rows={3}
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                placeholder="Short summary of the build, microcontroller, and key features..."
                className="w-full rounded-xl bg-transparent border border-slate-400/30 px-4 py-2.5 outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-80">Category</label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="w-full rounded-xl bg-transparent border border-slate-400/30 px-4 py-2.5 outline-none focus:border-cyan-400"
              >
                <option value="arduino">Arduino</option>
                <option value="electronics">Electronics</option>
                <option value="diy-projects">DIY Projects</option>
                <option value="robotics">Robotics</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-80">Project ZIP Package (Optional)</label>
              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cyan-500/35 p-8 cursor-pointer hover:border-cyan-400 transition">
                <Upload className="w-6 h-6 text-cyan-500 mb-2" />
                <span className="text-sm font-medium">{zipFile ? zipFile.name : 'Click to attach .zip package'}</span>
                <span className="text-xs opacity-60 mt-1">Supports JPG, PNG, WebP, safe SVG, MP4/WebM (1-2s clips), PDF, Markdown</span>
                <input
                  type="file"
                  accept=".zip"
                  className="hidden"
                  onChange={(e) => setZipFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>
          <button
            disabled={uploading}
            type="submit"
            className="px-6 py-3 rounded-xl bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400 disabled:opacity-50 transition"
          >
            {uploading ? 'Processing on Backend...' : 'Upload & Send to Process Tab'}
          </button>
        </form>
      )}

      {tab === 'process' && (
        <div className="space-y-4">
          {processItems.length === 0 ? (
            <div className="ios-glass rounded-2xl p-10 text-center opacity-70">
              No projects waiting in Process. Use <strong>Add Project</strong> to upload a new build.
            </div>
          ) : (
            processItems.map((p) => (
              <div key={p.id} className="ios-glass rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-medium">
                    Ready to Publish
                  </span>
                  <h3 className="text-lg font-semibold mt-1.5">{p.title}</h3>
                  <p className="text-sm opacity-75">{p.short_description}</p>
                  <div className="text-xs opacity-60 mt-1">/projects/{p.slug} · {p.category || 'Electronics'}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => togglePublish(p)}
                    className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-sm font-semibold flex items-center gap-1.5 hover:bg-cyan-400"
                  >
                    <Send className="w-4 h-4" /> Publish
                  </button>
                  <button
                    onClick={() => duplicateProject(p.id)}
                    className="ios-glass px-3 py-2 rounded-xl text-xs flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" /> Duplicate
                  </button>
                  <button
                    onClick={() => deleteProject(p)}
                    className="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'published' && (
        <div className="space-y-4">
          {publishedItems.length === 0 ? (
            <div className="ios-glass rounded-2xl p-10 text-center opacity-70">
              No projects published yet.
            </div>
          ) : (
            publishedItems.map((p) => (
              <div key={p.id} className="ios-glass rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-500 font-medium">
                    Live
                  </span>
                  <h3 className="text-lg font-semibold mt-1.5">{p.title}</h3>
                  <p className="text-sm opacity-75">{p.short_description}</p>
                  <div className="text-xs opacity-60 mt-1">/projects/{p.slug}</div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`/projects/${p.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="ios-glass px-3.5 py-2 rounded-xl text-xs flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Live
                  </a>
                  <button
                    onClick={() => togglePublish(p)}
                    className="ios-glass px-3.5 py-2 rounded-xl text-xs flex items-center gap-1"
                  >
                    <Undo2 className="w-3.5 h-3.5" /> Unpublish
                  </button>
                  <button
                    onClick={() => deleteProject(p)}
                    className="px-3.5 py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
