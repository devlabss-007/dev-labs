import type { Env, SessionRecord } from './types';
import { hashPassword, randomHex, timingSafeEqual } from './crypto';
import { extractSafeZip } from './zip';

const COOKIE_NAME = 'devlabs_session';
const LOCK_THRESHOLD = 4;
const LOCK_MINUTES = 60;

function json(data: unknown, status = 200, extraHeaders: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
  });
}

function corsHeaders(origin: string, allowedOrigin: string): HeadersInit {
  const ok = origin === allowedOrigin || origin === 'http://localhost:5173';
  return {
    'Access-Control-Allow-Origin': ok ? origin : allowedOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,X-CSRF-Token',
  };
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.get('Cookie') || '';
  return Object.fromEntries(
    header
      .split(';')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const idx = p.indexOf('=');
        return [p.slice(0, idx), decodeURIComponent(p.slice(idx + 1))];
      })
  );
}

async function getSession(req: Request, env: Env): Promise<SessionRecord | null> {
  const cookies = parseCookies(req);
  const sid = cookies[COOKIE_NAME];
  if (!sid) return null;
  const row = await env.DB.prepare(
    `SELECT s.id as session_id, s.admin_id, a.email, s.csrf_token, s.expires_at
     FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.id = ? AND s.expires_at > datetime('now')`
  )
    .bind(sid)
    .first<SessionRecord>();
  return row ?? null;
}

async function writeAudit(
  env: Env,
  email: string,
  action: string,
  targetType: string,
  targetId: string | null,
  ip: string | null,
  meta?: unknown
) {
  await env.DB.prepare(
    `INSERT INTO audit_logs (id, admin_email, action, target_type, target_id, ip_address, meta_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      crypto.randomUUID(),
      email,
      action,
      targetType,
      targetId,
      ip,
      meta ? JSON.stringify(meta) : null
    )
    .run();
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    const cors = corsHeaders(origin, env.ALLOWED_ORIGIN);
    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const withCors = (res: Response) => {
      const h = new Headers(res.headers);
      for (const [k, v] of Object.entries(cors)) h.set(k, v);
      return new Response(res.body, { status: res.status, headers: h });
    };

    try {
      if (url.pathname.startsWith('/api/media/') && req.method === 'GET') {
        const key = decodeURIComponent(url.pathname.replace('/api/media/', ''));
        if (key.includes('..')) return withCors(json({ error: 'Invalid key' }, 400));
        const obj = await env.ASSETS.get(key);
        if (!obj) return withCors(json({ error: 'Not found' }, 404));
        return withCors(
          new Response(obj.body, {
            headers: {
              'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
              'Cache-Control': 'public, max-age=86400',
            },
          })
        );
      }

      if (url.pathname === '/api/categories' && req.method === 'GET') {
        const { results } = await env.DB.prepare(
          'SELECT id, name, slug FROM project_categories ORDER BY name ASC'
        ).all();
        return withCors(json({ categories: results }));
      }

      if (url.pathname === '/api/projects' && req.method === 'GET') {
        const page = Math.max(1, Number(url.searchParams.get('page') || 1));
        const limit = Math.min(24, Math.max(1, Number(url.searchParams.get('limit') || 12)));
        const offset = (page - 1) * limit;
        const category = url.searchParams.get('category') || '';
        const q = (url.searchParams.get('q') || '').trim().toLowerCase();

        let sql = `SELECT p.id, p.title, p.slug, p.short_description, p.cover_image_url,
                        p.published_at, p.seo_title, p.seo_description,
                        c.name as category, c.slug as category_slug
                 FROM projects p LEFT JOIN project_categories c ON c.id = p.category_id
                 WHERE p.status = 'published'`;
        const binds: unknown[] = [];
        if (category && category !== 'all') {
          sql += ' AND c.slug = ?';
          binds.push(category);
        }
        if (q) {
          sql += ' AND (LOWER(p.title) LIKE ? OR LOWER(p.short_description) LIKE ?)';
          binds.push(`%${q}%`, `%${q}%`);
        }
        sql += ' ORDER BY COALESCE(p.published_at, p.created_at) DESC LIMIT ? OFFSET ?';
        binds.push(limit, offset);

        const { results } = await env.DB.prepare(sql).bind(...binds).all();
        return withCors(
          json({ projects: results, page, limit }, 200, {
            'Cache-Control': 'public, max-age=60, s-maxage=120',
          })
        );
      }

      if (url.pathname.startsWith('/api/projects/') && req.method === 'GET') {
        const slug = url.pathname.replace('/api/projects/', '');
        const project = await env.DB.prepare(
          `SELECT p.*, c.name as category, c.slug as category_slug
           FROM projects p LEFT JOIN project_categories c ON c.id = p.category_id
           WHERE p.slug = ? AND p.status = 'published'`
        )
          .bind(slug)
          .first();
        if (!project) return withCors(json({ error: 'Not found' }, 404));
        const { results: assets } = await env.DB.prepare(
          'SELECT id, url, kind, mime_type, size_bytes FROM project_assets WHERE project_id = ?'
        )
          .bind((project as { id: string }).id)
          .all();
        return withCors(json({ project, assets }));
      }

      if (url.pathname === '/api/contact' && req.method === 'POST') {
        const body = (await req.json().catch(() => null)) as {
          name?: string;
          email?: string;
          message?: string;
          website?: string;
        } | null;
        if (!body || body.website) return withCors(json({ error: 'Invalid submission' }, 400));
        if (!body.name?.trim() || !body.email?.includes('@') || (body.message?.trim().length ?? 0) < 10) {
          return withCors(json({ error: 'Please provide valid name, email, and message.' }, 400));
        }
        await writeAudit(env, body.email.trim(), 'CONTACT_FORM', 'contact', null, ip, {
          name: body.name.trim().slice(0, 80),
        });
        return withCors(json({ ok: true, message: 'Message received.' }));
      }

      if (url.pathname === '/api/admin/setup' && req.method === 'POST') {
        const existing = await env.DB.prepare('SELECT id FROM admins LIMIT 1').first();
        if (existing) return withCors(json({ error: 'Admin already initialized' }, 403));

        const body = (await req.json().catch(() => null)) as {
          setupSecret?: string;
          password?: string;
        } | null;
        if (
          !env.SETUP_SECRET ||
          !body?.setupSecret ||
          !timingSafeEqual(body.setupSecret, env.SETUP_SECRET)
        ) {
          return withCors(json({ error: 'Invalid setup secret' }, 401));
        }
        if (!body.password || body.password.length < 12) {
          return withCors(json({ error: 'Password must be at least 12 characters' }, 400));
        }

        const salt = randomHex(16);
        const hash = await hashPassword(body.password, salt, env.SESSION_PEPPER || '');
        const id = crypto.randomUUID();
        await env.DB.prepare(
          'INSERT INTO admins (id, email, password_hash, password_salt) VALUES (?, ?, ?, ?)'
        )
          .bind(id, env.ADMIN_EMAIL.toLowerCase(), hash, salt)
          .run();
        await writeAudit(env, env.ADMIN_EMAIL, 'ADMIN_SETUP', 'admin', id, ip);
        return withCors(json({ ok: true }));
      }

      if (url.pathname === '/api/admin/login' && req.method === 'POST') {
        const body = (await req.json().catch(() => null)) as {
          email?: string;
          password?: string;
        } | null;
        const email = (body?.email || '').trim().toLowerCase();
        const password = body?.password || '';
        if (!email || !password) return withCors(json({ error: 'Credentials required' }, 400));

        const acctKey = `acct:${email}`;
        const ipKey = `ip:${ip}`;

        for (const key of [acctKey, ipKey]) {
          const lock = await env.DB.prepare(
            `SELECT locked_until FROM login_attempts WHERE key = ? AND locked_until > datetime('now')`
          )
            .bind(key)
            .first<{ locked_until: string }>();
          if (lock) {
            return withCors(
              json({ error: 'Too many failed attempts. Locked for up to 1 hour.' }, 429)
            );
          }
        }

        const admin = await env.DB.prepare(
          'SELECT id, email, password_hash, password_salt FROM admins WHERE email = ?'
        )
          .bind(email)
          .first<{ id: string; email: string; password_hash: string; password_salt: string }>();

        let valid = false;
        if (admin) {
          const computed = await hashPassword(password, admin.password_salt, env.SESSION_PEPPER || '');
          valid = timingSafeEqual(computed, admin.password_hash);
        }

        if (!admin || !valid) {
          for (const [key, scope] of [
            [acctKey, 'account'],
            [ipKey, 'ip'],
          ] as const) {
            const cur = await env.DB.prepare('SELECT failures FROM login_attempts WHERE key = ?')
              .bind(key)
              .first<{ failures: number }>();
            const nextFailures = (cur?.failures || 0) + 1;
            const shouldLock = nextFailures >= LOCK_THRESHOLD;
            await env.DB.prepare(
              `INSERT INTO login_attempts (key, scope, failures, locked_until, updated_at)
               VALUES (?, ?, ?, CASE WHEN ? THEN datetime('now', '+${LOCK_MINUTES} minutes') ELSE NULL END, datetime('now'))
               ON CONFLICT(key) DO UPDATE SET
                 failures = excluded.failures,
                 locked_until = excluded.locked_until,
                 updated_at = datetime('now')`
            )
              .bind(key, scope, nextFailures, shouldLock ? 1 : 0)
              .run();
          }
          await writeAudit(env, email, 'LOGIN_FAILED', 'admin', null, ip);
          return withCors(json({ error: 'Invalid email or password' }, 401));
        }

        await env.DB.prepare('DELETE FROM login_attempts WHERE key IN (?, ?)').bind(acctKey, ipKey).run();

        const sid = randomHex(32);
        const csrf = randomHex(24);
        await env.DB.prepare(
          `INSERT INTO admin_sessions (id, admin_id, csrf_token, expires_at)
           VALUES (?, ?, ?, datetime('now', '+12 hours'))`
        )
          .bind(sid, admin.id, csrf)
          .run();

        await writeAudit(env, admin.email, 'LOGIN_SUCCESS', 'admin', admin.id, ip);

        const cookie = `${COOKIE_NAME}=${sid}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`;
        return withCors(json({ ok: true, email: admin.email, csrfToken: csrf }, 200, { 'Set-Cookie': cookie }));
      }

      if (url.pathname.startsWith('/api/admin/')) {
        const session = await getSession(req, env);
        if (!session) return withCors(json({ error: 'Unauthorized' }, 401));

        if (req.method !== 'GET') {
          const csrfHeader = req.headers.get('X-CSRF-Token') || '';
          if (!timingSafeEqual(csrfHeader, session.csrf_token)) {
            return withCors(json({ error: 'Invalid CSRF token' }, 403));
          }
        }

        if (url.pathname === '/api/admin/session' && req.method === 'GET') {
          return withCors(json({ authenticated: true, email: session.email, csrfToken: session.csrf_token }));
        }

        if (url.pathname === '/api/admin/logout' && req.method === 'POST') {
          await env.DB.prepare('DELETE FROM admin_sessions WHERE id = ?').bind(session.session_id).run();
          await writeAudit(env, session.email, 'LOGOUT', 'admin', session.admin_id, ip);
          return withCors(
            json({ ok: true }, 200, {
              'Set-Cookie': `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`,
            })
          );
        }

        if (url.pathname === '/api/admin/dashboard' && req.method === 'GET') {
          const totals = await env.DB.prepare(
            `SELECT COUNT(*) as total,
               SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published,
               SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as drafts
             FROM projects`
          ).first();
          const { results: recentAssets } = await env.DB.prepare(
            'SELECT id, project_id, url, kind, size_bytes, created_at FROM project_assets ORDER BY created_at DESC LIMIT 8'
          ).all();
          const { results: audit } = await env.DB.prepare(
            'SELECT id, action, target_type, target_id, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 15'
          ).all();
          return withCors(json({ stats: totals, recentAssets, audit }));
        }

        if (url.pathname === '/api/admin/projects' && req.method === 'GET') {
          const { results } = await env.DB.prepare(
            `SELECT p.*, c.name as category, c.slug as category_slug
             FROM projects p LEFT JOIN project_categories c ON c.id = p.category_id
             ORDER BY p.updated_at DESC`
          ).all();
          return withCors(json({ projects: results }));
        }

        if (url.pathname === '/api/admin/projects' && req.method === 'POST') {
          const body = (await req.json()) as {
            title: string;
            slug?: string;
            short_description: string;
            full_content?: string;
            category_slug?: string;
            cover_image_url?: string;
            status?: 'draft' | 'published';
            sections_json?: Record<string, unknown>;
            seo_title?: string;
            seo_description?: string;
          };
          const id = crypto.randomUUID();
          const slug = slugify(body.slug || body.title);
          const cat = await env.DB.prepare('SELECT id FROM project_categories WHERE slug = ?')
            .bind(body.category_slug || 'electronics')
            .first<{ id: string }>();
          const pubAt = body.status === 'published' ? new Date().toISOString() : null;

          await env.DB.prepare(
            `INSERT INTO projects (id, title, slug, short_description, full_content, category_id, cover_image_url, status, sections_json, seo_title, seo_description, published_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(
              id, body.title.trim(), slug, body.short_description.trim(), body.full_content || '',
              cat?.id || null, body.cover_image_url || null,
              body.status === 'published' ? 'published' : 'draft',
              JSON.stringify(body.sections_json || {}),
              body.seo_title || body.title.trim(),
              body.seo_description || body.short_description.trim(),
              pubAt
            )
            .run();
          await writeAudit(env, session.email, 'PROJECT_CREATE', 'project', id, ip, { slug });
          return withCors(json({ id, slug }, 201));
        }

        if (url.pathname.match(/^\/api\/admin\/projects\/[^/]+$/)) {
          const id = url.pathname.split('/').pop()!;
          if (req.method === 'PATCH') {
            const body = (await req.json()) as Record<string, unknown>;
            const current = await env.DB.prepare('SELECT * FROM projects WHERE id = ?')
              .bind(id)
              .first<{ status: string; published_at: string | null }>();
            if (!current) return withCors(json({ error: 'Not found' }, 404));
            const nextStatus = (body.status as string) || current.status;
            const publishedAt = nextStatus === 'published' ? current.published_at || new Date().toISOString() : null;

            await env.DB.prepare(
              `UPDATE projects SET
                 title = COALESCE(?, title),
                 short_description = COALESCE(?, short_description),
                 full_content = COALESCE(?, full_content),
                 cover_image_url = COALESCE(?, cover_image_url),
                 status = ?,
                 sections_json = COALESCE(?, sections_json),
                 seo_title = COALESCE(?, seo_title),
                 seo_description = COALESCE(?, seo_description),
                 published_at = ?,
                 updated_at = datetime('now')
               WHERE id = ?`
            )
              .bind(
                body.title ?? null, body.short_description ?? null, body.full_content ?? null,
                body.cover_image_url ?? null, nextStatus,
                body.sections_json ? JSON.stringify(body.sections_json) : null,
                body.seo_title ?? null, body.seo_description ?? null, publishedAt, id
              )
              .run();
            await writeAudit(env, session.email, 'PROJECT_UPDATE', 'project', id, ip, { nextStatus });
            return withCors(json({ ok: true }));
          }
          if (req.method === 'DELETE') {
            await env.DB.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
            await writeAudit(env, session.email, 'PROJECT_DELETE', 'project', id, ip);
            return withCors(json({ ok: true }));
          }
        }

        if (url.pathname.match(/^\/api\/admin\/projects\/[^/]+\/duplicate$/) && req.method === 'POST') {
          const srcId = url.pathname.split('/')[4];
          const src = await env.DB.prepare('SELECT * FROM projects WHERE id = ?')
            .bind(srcId)
            .first<Record<string, string>>();
          if (!src) return withCors(json({ error: 'Not found' }, 404));
          const newId = crypto.randomUUID();
          const newSlug = `${src.slug}-copy-${newId.slice(0, 6)}`;
          await env.DB.prepare(
            `INSERT INTO projects (id, title, slug, short_description, full_content, category_id, cover_image_url, status, sections_json, seo_title, seo_description)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`
          )
            .bind(
              newId, `${src.title} (Copy)`, newSlug, src.short_description, src.full_content,
              src.category_id, src.cover_image_url, src.sections_json, src.seo_title, src.seo_description
            )
            .run();
          await writeAudit(env, session.email, 'PROJECT_DUPLICATE', 'project', newId, ip, { from: srcId });
          return withCors(json({ id: newId, slug: newSlug }, 201));
        }

        if (url.pathname === '/api/admin/assets/upload' && req.method === 'POST') {
          const form = await req.formData();
          const file = form.get('file') as File | null;
          const projectId = String(form.get('projectId') || '');
          const kind = String(form.get('kind') || 'image');
          if (!file || !projectId) return withCors(json({ error: 'file and projectId required' }, 400));
          if (file.size > 20 * 1024 * 1024) return withCors(json({ error: 'File too large' }, 400));

          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const key = `projects/${projectId}/${crypto.randomUUID()}-${safeName}`;
          await env.ASSETS.put(key, await file.arrayBuffer(), {
            httpMetadata: { contentType: file.type || 'application/octet-stream' },
          });
          const assetUrl = `${env.PUBLIC_ASSET_BASE}/api/media/${encodeURIComponent(key)}`;
          const assetId = crypto.randomUUID();
          await env.DB.prepare(
            `INSERT INTO project_assets (id, project_id, r2_key, url, kind, mime_type, size_bytes)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
            .bind(assetId, projectId, key, assetUrl, kind, file.type || 'application/octet-stream', file.size)
            .run();
          await writeAudit(env, session.email, 'ASSET_UPLOAD', 'project_asset', assetId, ip, { key });
          return withCors(json({ id: assetId, url: assetUrl, key }));
        }

        if (url.pathname === '/api/admin/projects/upload-zip' && req.method === 'POST') {
          const form = await req.formData();
          const zipFile = form.get('zip') as File | null;
          if (!zipFile || !zipFile.name.toLowerCase().endsWith('.zip')) {
            return withCors(json({ error: 'Valid .zip archive required' }, 400));
          }
          if (zipFile.size > 25 * 1024 * 1024) {
            return withCors(json({ error: 'ZIP exceeds 25MB limit' }, 400));
          }

          const entries = extractSafeZip(await zipFile.arrayBuffer());
          const metaEntry = entries.find((e) => e.path.endsWith('project.json'));
          const mdEntry = entries.find((e) => e.kind === 'markdown');

          let meta: Record<string, string> = {};
          if (metaEntry) meta = JSON.parse(new TextDecoder().decode(metaEntry.data));

          const formTitle = String(form.get('title') || '').trim();
          const formDesc = String(form.get('short_description') || '').trim();
          const formCatSlug = String(form.get('category_slug') || '').trim();
          const title = formTitle || meta.title || zipFile.name.replace(/\.zip$/i, '');
          const catRow = formCatSlug
            ? await env.DB.prepare('SELECT id FROM project_categories WHERE slug = ?').bind(formCatSlug).first<{ id: string }>()
            : null;
          const slug = `${slugify(meta.slug || title)}-${crypto.randomUUID().slice(0, 4)}`;
          const projectId = crypto.randomUUID();
          const content = mdEntry ? new TextDecoder().decode(mdEntry.data) : '';

          let coverUrl: string | null = null;
          const uploadedAssets: Array<{ url: string; kind: string; path: string }> = [];

          for (const entry of entries) {
            if (entry.kind === 'meta' || entry.kind === 'markdown') continue;
            const key = `projects/${projectId}/${crypto.randomUUID()}-${entry.path.replace(/[^a-zA-Z0-9._/-]/g, '_')}`;
            const mime =
              entry.path.endsWith('.mp4') ? 'video/mp4'
              : entry.path.endsWith('.webm') ? 'video/webm'
              : entry.path.endsWith('.png') ? 'image/png'
              : entry.path.endsWith('.webp') ? 'image/webp'
              : entry.path.endsWith('.svg') ? 'image/svg+xml'
              : entry.path.endsWith('.pdf') ? 'application/pdf'
              : 'image/jpeg';

            await env.ASSETS.put(key, entry.data, { httpMetadata: { contentType: mime } });
            const assetUrl = `${env.PUBLIC_ASSET_BASE}/api/media/${encodeURIComponent(key)}`;
            if (!coverUrl && entry.kind === 'image') coverUrl = assetUrl;

            await env.DB.prepare(
              `INSERT INTO project_assets (id, project_id, r2_key, url, kind, mime_type, size_bytes)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            )
              .bind(crypto.randomUUID(), projectId, key, assetUrl, entry.kind, mime, entry.data.byteLength)
              .run();
            uploadedAssets.push({ url: assetUrl, kind: entry.kind, path: entry.path });
          }

          await env.DB.prepare(
            `INSERT INTO projects (id, title, slug, short_description, full_content, category_id, cover_image_url, status, seo_title, seo_description)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`
          )
            .bind(
              projectId, title, slug,
              formDesc || meta.short_description || `Imported draft from ${zipFile.name}`,
              content, catRow?.id || null, coverUrl, meta.seo_title || title,
              meta.seo_description || meta.short_description || title
            )
            .run();

          await writeAudit(env, session.email, 'ZIP_IMPORT_DRAFT', 'project', projectId, ip, {
            assets: uploadedAssets.length,
          });

          return withCors(json({ id: projectId, slug, status: 'draft', assets: uploadedAssets }, 201));
        }
      }

      return withCors(json({ error: 'Not found' }, 404));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return withCors(json({ error: msg }, 400));
    }
  },
};
