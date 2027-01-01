import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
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
  sections_json?: string | Record<string, unknown> | null;
  updated_at?: string;
}

interface ProjectLinkItem {
  label: string;
  url: string;
}

interface VaultPayload {
  projectCode: string;
  title: string;
  slug: string;
  categorySlug: string;
  coverImageUrl: string;
  shortDesc: string;
  requirements: string;
  challenges: string;
  solutions: string;
  linksRaw: string;
  diagramUrl: string;
  codeRequestNote: string;
  whatsappNumber: string;
  footerNote: string;
  donateUpiId: string;
  donateQrUrl: string;
  savedAt: string;
}

type Tab = 'add' | 'process' | 'published';

const VAULT_STORAGE_KEY = 'devslab_project_vault_v1';
const DEFAULT_CONTACT_EMAIL = 'lab.of_devv@yahoo.com';
const DEFAULT_WHATSAPP = '917044061965';
const DEFAULT_CODE_REQUEST_NOTE =
  'Mail me for code — full firmware is kept private to prevent direct copying. Ping on Email or WhatsApp for architecture walkthroughs or collaboration.';
const DEFAULT_FOOTER_NOTE =
  'Built at DEV’S LAB · Hardware notes may vary by board revision and power rail tuning.';
const DEFAULT_DONATE_UPI = 'debargha0765@ibl';
const DEFAULT_DONATE_QR = `${import.meta.env.BASE_URL || '/'}donate-qr.png`;

const HARDWARE_KEYWORDS = [
  'ESP32-S3',
  'ESP32',
  'BW16',
  'Arduino',
  'TFT',
  'OLED',
  'TP4056',
  'Relay',
  'MOSFET',
  'Li-Po',
  'Sensor',
];

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanMultiline(value: string): string {
  return value
    .split('\n')
    .map((line) => line.replace(/^[-*•\d.)]+\s*/, '').trim())
    .filter(Boolean)
    .join('\n');
}

function polishSentence(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function inferLabelFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (host.includes('youtube') || host.includes('youtu.be')) return 'YouTube Demo';
    if (host.includes('github')) return 'Repository';
    if (host.includes('instagram')) return 'Instagram Reel';
    return host;
  } catch {
    return 'Reference Link';
  }
}

function parseLinksInput(raw: string): ProjectLinkItem[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [left, right] = line.includes('|') ? line.split('|') : line.split(/\s+-\s+/);
      const url = normalizeUrl(right || left || '');
      const label = (right ? left : '').trim() || inferLabelFromUrl(url);
      return { label, url };
    })
    .filter((item) => Boolean(item.url));
}

function detectHardwareBadges(text: string, category: string): string[] {
  const haystack = `${text} ${category}`.toLowerCase();
  const found = HARDWARE_KEYWORDS.filter((kw) => haystack.includes(kw.toLowerCase()));
  return Array.from(new Set(found)).slice(0, 5);
}

function parseSectionsObject(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
}

function fieldToText(val: unknown): string {
  if (Array.isArray(val)) return val.map((v) => String(v ?? '').trim()).filter(Boolean).join('\n');
  if (typeof val === 'string') return val;
  return '';
}

function readVault(): Record<string, VaultPayload> {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, VaultPayload>) : {};
  } catch {
    return {};
  }
}

function writeVault(keys: string[], payload: VaultPayload) {
  try {
    const store = readVault();
    for (const key of keys) {
      const clean = key.trim().toLowerCase();
      if (clean) store[clean] = payload;
    }
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function findVaultEntry(keys: string[]): VaultPayload | null {
  const store = readVault();
  for (const key of keys) {
    const clean = key.trim().toLowerCase();
    if (clean && store[clean]) return store[clean];
  }
  return null;
}

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('add');
  const [stats, setStats] = useState<{ total: number; published: number; drafts: number } | null>(null);
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingStatus, setEditingStatus] = useState<'draft' | 'published'>('draft');

  // 1) Project name + code + metadata
  const [projectCode, setProjectCode] = useState('LAB-001');
  const [title, setTitle] = useState('');
  const [categorySlug, setCategorySlug] = useState('electronics');
  const [coverImageUrl, setCoverImageUrl] = useState('');

  // 2) Description
  const [shortDesc, setShortDesc] = useState('');

  // 3) Requirements
  const [requirements, setRequirements] = useState('');

  // 4) Source Code + Circuit Diagram (private code notice + WhatsApp/Mail)
  const [diagramUrl, setDiagramUrl] = useState('');
  const [codeRequestNote, setCodeRequestNote] = useState(DEFAULT_CODE_REQUEST_NOTE);
  const [whatsappNumber, setWhatsappNumber] = useState(DEFAULT_WHATSAPP);

  // 5) Challenges & 6) Solutions
  const [challenges, setChallenges] = useState('');
  const [solutions, setSolutions] = useState('');

  // Attached Links (optional)
  const [linksRaw, setLinksRaw] = useState('');

  // 7) Default Lab Line (autofilled)
  const [footerNote, setFooterNote] = useState(DEFAULT_FOOTER_NOTE);

  // 8) Donate UPI ID + QR (autofilled)
  const [donateUpiId, setDonateUpiId] = useState(DEFAULT_DONATE_UPI);
  const [donateQrUrl, setDonateQrUrl] = useState(DEFAULT_DONATE_QR);

  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');

  const previewBadges = useMemo(
    () => detectHardwareBadges(`${projectCode} ${title} ${shortDesc} ${requirements}`, categorySlug),
    [projectCode, title, shortDesc, requirements, categorySlug],
  );

  const resetForm = () => {
    setEditingId(null);
    setEditingStatus('draft');
    setProjectCode('LAB-001');
    setTitle('');
    setCategorySlug('electronics');
    setCoverImageUrl('');
    setShortDesc('');
    setRequirements('');
    setDiagramUrl('');
    setCodeRequestNote(DEFAULT_CODE_REQUEST_NOTE);
    setWhatsappNumber(DEFAULT_WHATSAPP);
    setChallenges('');
    setSolutions('');
    setLinksRaw('');
    setFooterNote(DEFAULT_FOOTER_NOTE);
    setDonateUpiId(DEFAULT_DONATE_UPI);
    setDonateQrUrl(DEFAULT_DONATE_QR);
  };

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

  const handleEdit = async (p: AdminProject) => {
    setMsg(`Loading "${p.title}" for editing...`);
    let full: AdminProject = p;

    if (!p.sections_json) {
      try {
        const res = await apiFetch<{ project?: AdminProject }>(`/api/admin/projects/${p.id}`);
        if (res?.project) full = res.project;
      } catch {
        try {
          const pubRes = await apiFetch<{ project?: AdminProject }>(`/api/projects/${p.slug}`);
          if (pubRes?.project) full = pubRes.project;
        } catch {
          // fallback to existing list item
        }
      }
    }

    const sec = parseSectionsObject(full.sections_json);
    const linksArr = Array.isArray(sec.links) ? (sec.links as ProjectLinkItem[]) : [];
    const serverReqs = fieldToText(sec.requirements);
    const serverChallenges = fieldToText(sec.challenges);
    const serverSolutions = fieldToText(sec.solutions);
    const serverLinksRaw = linksArr
      .map((l) => (l.label && l.url ? `${l.label} | ${l.url}` : l.url || ''))
      .filter(Boolean)
      .join('\n');

    const codeFromServer = sec.projectCode ? String(sec.projectCode) : '';
    const backup = findVaultEntry([codeFromServer, full.id, full.slug, toSlug(full.title || '')]);

    setEditingId(full.id);
    setEditingStatus(full.status || 'draft');
    setProjectCode(codeFromServer || backup?.projectCode || 'LAB-001');
    setTitle(full.title || backup?.title || '');
    setCategorySlug(
      full.category_slug || (full.category || backup?.categorySlug || 'electronics').toLowerCase(),
    );
    setCoverImageUrl(full.cover_image_url ? String(full.cover_image_url) : backup?.coverImageUrl || '');
    setShortDesc(full.short_description || backup?.shortDesc || '');
    setRequirements(serverReqs || backup?.requirements || '');
    setDiagramUrl(sec.diagramUrl ? String(sec.diagramUrl) : backup?.diagramUrl || '');
    setCodeRequestNote(
      sec.codeRequestNote
        ? String(sec.codeRequestNote)
        : backup?.codeRequestNote || DEFAULT_CODE_REQUEST_NOTE,
    );
    setWhatsappNumber(
      sec.whatsappNumber ? String(sec.whatsappNumber) : backup?.whatsappNumber || DEFAULT_WHATSAPP,
    );
    setChallenges(serverChallenges || backup?.challenges || '');
    setSolutions(serverSolutions || backup?.solutions || '');
    setLinksRaw(serverLinksRaw || backup?.linksRaw || '');
    setFooterNote(sec.footerNote ? String(sec.footerNote) : backup?.footerNote || DEFAULT_FOOTER_NOTE);
    setDonateUpiId(
      sec.donateUpiId ? String(sec.donateUpiId) : backup?.donateUpiId || DEFAULT_DONATE_UPI,
    );
    setDonateQrUrl(
      sec.donateQrUrl ? String(sec.donateQrUrl) : backup?.donateQrUrl || DEFAULT_DONATE_QR,
    );

    setTab('add');
    setMsg(
      backup && (!serverReqs || !serverChallenges || !serverSolutions)
        ? `Editing "${full.title}" — restored missing fields from local backup vault.`
        : `Editing "${full.title}". Update the fields and click Save Changes.`,
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddAndProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setMsg('Please enter a project title.');
      return;
    }
    setUploading(true);
    setMsg(
      editingId
        ? 'Saving updated project...'
        : 'Auto-decorating project and queuing in Process tab...',
    );

    const polishedTitle = title.trim().replace(/\s+/g, ' ');
    const normalizedCode = (projectCode || 'LAB-001').trim().toUpperCase();
    const slug = toSlug(polishedTitle);
    const polishedDesc = polishSentence(shortDesc);
    const cleanedReqs = cleanMultiline(requirements);
    const cleanedChallenges = cleanMultiline(challenges);
    const cleanedSolutions = cleanMultiline(solutions);
    const cleanedLinksRaw = cleanMultiline(linksRaw);
    const parsedLinks = parseLinksInput(cleanedLinksRaw);
    const autoBadges = detectHardwareBadges(
      `${normalizedCode} ${polishedTitle} ${polishedDesc} ${cleanedReqs}`,
      categorySlug,
    );

    const sectionsJson = JSON.stringify({
      projectCode: normalizedCode,
      requirements: cleanedReqs,
      challenges: cleanedChallenges,
      solutions: cleanedSolutions,
      links: parsedLinks,
      autoBadges,
      footerNote: polishSentence(footerNote || DEFAULT_FOOTER_NOTE),
      codeRequestNote: (codeRequestNote || DEFAULT_CODE_REQUEST_NOTE).trim(),
      whatsappNumber: whatsappNumber.replace(/\D/g, ''),
      contactEmail: DEFAULT_CONTACT_EMAIL,
      donateUpiId: (donateUpiId || DEFAULT_DONATE_UPI).trim(),
      donateQrUrl: (donateQrUrl || DEFAULT_DONATE_QR).trim(),
      diagramUrl: diagramUrl.trim(),
    });

    const vaultEntry: VaultPayload = {
      projectCode: normalizedCode,
      title: polishedTitle,
      slug,
      categorySlug,
      coverImageUrl: coverImageUrl.trim(),
      shortDesc: polishedDesc,
      requirements: cleanedReqs,
      challenges: cleanedChallenges,
      solutions: cleanedSolutions,
      linksRaw: cleanedLinksRaw,
      diagramUrl: diagramUrl.trim(),
      codeRequestNote: (codeRequestNote || DEFAULT_CODE_REQUEST_NOTE).trim(),
      whatsappNumber: whatsappNumber.replace(/\D/g, ''),
      footerNote: polishSentence(footerNote || DEFAULT_FOOTER_NOTE),
      donateUpiId: (donateUpiId || DEFAULT_DONATE_UPI).trim(),
      donateQrUrl: (donateQrUrl || DEFAULT_DONATE_QR).trim(),
      savedAt: new Date().toISOString(),
    };

    try {
      const payload = {
        title: polishedTitle,
        slug,
        short_description: polishedDesc,
        category_slug: categorySlug,
        cover_image_url: coverImageUrl.trim() || null,
        sections_json: sectionsJson,
        status: editingId ? editingStatus : 'draft',
      };

      let savedId = editingId || '';
      if (editingId) {
        await apiFetch(`/api/admin/projects/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setMsg(`"${polishedTitle}" (${normalizedCode}) updated & backed up locally.`);
      } else {
        const created = await apiFetch<{ id?: string; project?: { id?: string } }>(
          '/api/admin/projects',
          {
            method: 'POST',
            body: JSON.stringify(payload),
          },
        );
        savedId = created?.id || created?.project?.id || '';
        setMsg(`Auto-decorated (${normalizedCode}) & queued in Process tab!`);
      }

      writeVault([normalizedCode, savedId, slug], vaultEntry);

      const nextTab: Tab = editingId && editingStatus === 'published' ? 'published' : 'process';
      resetForm();
      await load();
      setTab(nextTab);
    } catch (err) {
      writeVault([normalizedCode, editingId || '', slug], vaultEntry);
      setMsg(
        `${err instanceof Error ? err.message : 'Save failed'} — draft fields saved in local vault (${normalizedCode}).`,
      );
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
    setMsg(
      next === 'published'
        ? `"${p.title}" is now live on the public website.`
        : `"${p.title}" moved back to Process.`,
    );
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
  const basePath = import.meta.env.BASE_URL || '/';

  const inputCls =
    'w-full rounded-xl bg-transparent border border-slate-400/30 px-4 py-2.5 text-sm outline-none focus:border-cyan-400 transition';

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.26em] text-cyan-500 dark:text-cyan-400">
            Private Admin CMS
          </p>
          <h1 className="text-3xl font-semibold mt-1">DEV&apos;S LAB Studio</h1>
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

      {/* Segmented Control Tabs */}
      <div className="ios-glass p-1.5 rounded-2xl inline-flex flex-wrap gap-1">
        {[
          {
            id: 'add',
            label: editingId ? 'Edit Project' : 'Add Project',
            icon: editingId ? Pencil : Plus,
          },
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
        <form
          onSubmit={handleAddAndProcess}
          className="ios-glass rounded-3xl p-6 sm:p-8 space-y-6 max-w-4xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-cyan-500/20">
            <div>
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan-400" />
                {editingId ? 'Edit Project (Auto-Decorate)' : 'Add New Project (Auto-Decorate)'}
              </h2>
              <p className="text-xs opacity-70 mt-1">
                Project Code + Local Vault backup enabled so fields stay recoverable on Edit.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setMsg('Edit cancelled.');
                  }}
                  className="ios-glass px-3 py-1.5 rounded-xl text-xs flex items-center gap-1 hover:opacity-100 opacity-80"
                >
                  <X className="w-3.5 h-3.5" /> Cancel Edit
                </button>
              )}
              {previewBadges.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {previewBadges.map((b) => (
                    <span
                      key={b}
                      className="px-2.5 py-0.5 rounded-full text-[11px] bg-cyan-500/15 text-cyan-400 border border-cyan-500/30"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 1) Project Name, Project Code & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1.5 opacity-85">
                1) Project Name
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Pipo Desk Buddy"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-85">
                Project Code
              </label>
              <input
                value={projectCode}
                onChange={(e) => setProjectCode(e.target.value)}
                placeholder="LAB-001"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-85">Category</label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className={inputCls}
              >
                <option value="arduino">Arduino</option>
                <option value="electronics">Electronics</option>
                <option value="diy-projects">DIY Projects</option>
                <option value="robotics">Robotics</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-85">
                Cover Image URL (Optional)
              </label>
              <input
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://..."
                className={inputCls}
              />
            </div>
          </div>

          {/* 2) Description */}
          <div>
            <label className="block text-xs font-medium mb-1.5 opacity-85">2) Description</label>
            <textarea
              required
              rows={3}
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="Short summary of the build, microcontroller, and key features..."
              className={inputCls}
            />
          </div>

          {/* 3) Requirements */}
          <div>
            <label className="block text-xs font-medium mb-1.5 opacity-85">
              3) Requirements (1 per line)
            </label>
            <textarea
              required
              rows={4}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder={'ESP32-S3 SuperMini\nOLED display\nBuzzer module'}
              className={inputCls}
            />
          </div>

          {/* 4) Source Code + Circuit Diagram */}
          <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/5 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                4) Source Code + Circuit Diagram (Private Firmware)
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300">
                Mail me for code
              </span>
            </div>
            <input
              value={diagramUrl}
              onChange={(e) => setDiagramUrl(e.target.value)}
              placeholder="Circuit diagram image URL (optional)"
              className={inputCls}
            />
            <input
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="917044061965"
              className={inputCls}
            />
            <textarea
              rows={2}
              value={codeRequestNote}
              onChange={(e) => setCodeRequestNote(e.target.value)}
              className={inputCls}
            />
          </div>

          {/* 5) Challenges & 6) Solutions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-85">
                5) Challenges (1 per line)
              </label>
              <textarea
                rows={3}
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                placeholder="Porting ESP32 pins to ESP32-S3..."
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-85">
                6) Solutions (1 per line)
              </label>
              <textarea
                rows={3}
                value={solutions}
                onChange={(e) => setSolutions(e.target.value)}
                placeholder="Mapped I2C/buzzer pins and verified presets..."
                className={inputCls}
              />
            </div>
          </div>

          {/* Attached Links (Optional) */}
          <div>
            <label className="block text-xs font-medium mb-1.5 opacity-85">
              Attached Links (Optional — 1 per line: <code>Label | https://...</code>)
            </label>
            <textarea
              rows={2}
              value={linksRaw}
              onChange={(e) => setLinksRaw(e.target.value)}
              placeholder={'Demo Video | https://youtube.com/...\nWiring Notes | https://...'}
              className={inputCls}
            />
          </div>

          {/* 7) Default Lab Line */}
          <div>
            <label className="block text-xs font-medium mb-1.5 opacity-85">
              7) Default Lab Line (Autofilled)
            </label>
            <input
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              className={inputCls}
            />
          </div>

          {/* 8) Donate UPI ID + QR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-85">
                8) Donate UPI ID (Autofilled)
              </label>
              <input
                value={donateUpiId}
                onChange={(e) => setDonateUpiId(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5 opacity-85">
                8) Donate QR Image Path / URL (Autofilled)
              </label>
              <input
                value={donateQrUrl}
                onChange={(e) => setDonateQrUrl(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <button
            disabled={uploading}
            type="submit"
            className="px-6 py-3 rounded-xl bg-cyan-500 text-slate-950 font-semibold hover:bg-cyan-400 disabled:opacity-50 transition"
          >
            {uploading
              ? editingId
                ? 'Saving Changes...'
                : 'Auto-Decorating...'
              : editingId
                ? 'Save Changes & Return →'
                : 'Auto-Decorate & Send to Process Tab →'}
          </button>
        </form>
      )}

      {tab === 'process' && (
        <div className="space-y-4">
          {processItems.length === 0 ? (
            <div className="ios-glass rounded-2xl p-10 text-center opacity-70">
              No projects waiting in Process. Use <strong>Add Project</strong> to queue a new build.
            </div>
          ) : (
            processItems.map((p) => (
              <div
                key={p.id}
                className="ios-glass rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <span className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-medium">
                    Ready to Publish
                  </span>
                  <h3 className="text-lg font-semibold mt-1.5">{p.title}</h3>
                  <p className="text-sm opacity-75">{p.short_description}</p>
                  <div className="text-xs opacity-60 mt-1">
                    /projects/{p.slug} · {p.category || 'Electronics'}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => togglePublish(p)}
                    className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-sm font-semibold flex items-center gap-1.5 hover:bg-cyan-400"
                  >
                    <Send className="w-4 h-4" /> Publish
                  </button>
                  <button
                    onClick={() => handleEdit(p)}
                    className="ios-glass px-3 py-2 rounded-xl text-xs flex items-center gap-1 text-cyan-300"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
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
              <div
                key={p.id}
                className="ios-glass rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
              >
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
                    href={`${basePath}projects/${p.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="ios-glass px-3.5 py-2 rounded-xl text-xs flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Live
                  </a>
                  <button
                    onClick={() => handleEdit(p)}
                    className="ios-glass px-3.5 py-2 rounded-xl text-xs flex items-center gap-1 text-cyan-300"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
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
