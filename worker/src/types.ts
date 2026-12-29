export interface Env {
  DB: D1Database;
  ASSETS: R2Bucket;
  ALLOWED_ORIGIN: string;
  ADMIN_EMAIL: string;
  PUBLIC_ASSET_BASE: string;
  SETUP_SECRET?: string;
  SESSION_PEPPER?: string;
}

export interface SessionRecord {
  session_id: string;
  admin_id: string;
  email: string;
  csrf_token: string;
  expires_at: string;
}
