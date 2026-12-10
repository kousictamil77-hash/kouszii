import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createClient as createSupabaseAdminClient } from '@supabase/supabase-js';
import { SiteSettings, UserRole } from '@/lib/types';
import { hashPassword, verifyPassword } from './crypto';

export interface ServerUserRecord {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  password_hash: string;
  active: boolean;
  last_login_at?: string | null;
  created_at: string;
  updated_at: string;
}

interface PersistedAuthState {
  users: Record<string, ServerUserRecord>;
  revokedJtis: Record<string, number>;
  settings: SiteSettings;
}

const STORE_PATH = path.join(os.tmpdir(), 'fitplanner-rbac-store.json');

const DEFAULT_SETTINGS: SiteSettings = {
  site_name: 'FitPulse',
  allow_public_signup: true,
  default_daily_calorie_goal: 2000,
  default_daily_protein_goal: 90,
  maintenance_banner: '',
  notify_on_new_user: true,
  notify_on_failed_login: true,
  updated_at: new Date().toISOString(),
};

const globalStoreRef = globalThis as unknown as { __fpServerAuthState?: PersistedAuthState };

function loadState(): PersistedAuthState {
  if (globalStoreRef.__fpServerAuthState) {
    return globalStoreRef.__fpServerAuthState;
  }

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as PersistedAuthState;
      const hydrated: PersistedAuthState = {
        users: parsed.users || {},
        revokedJtis: parsed.revokedJtis || {},
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      };
      globalStoreRef.__fpServerAuthState = hydrated;
      return hydrated;
    }
  } catch {}

  const fresh: PersistedAuthState = {
    users: {},
    revokedJtis: {},
    settings: { ...DEFAULT_SETTINGS },
  };
  globalStoreRef.__fpServerAuthState = fresh;
  return fresh;
}

function saveState(state: PersistedAuthState): void {
  globalStoreRef.__fpServerAuthState = state;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(state), 'utf8');
  } catch {
    // Read-only filesystem in some serverless environments; in-memory state still applies
  }
}

export function getSupabaseServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (
    !url ||
    !serviceKey ||
    url.includes('your-project-id') ||
    serviceKey.includes('your-service-role-key')
  ) {
    return null;
  }
  return createSupabaseAdminClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getConfiguredAdminEnv(): {
  email: string | null;
  password: string | null;
  passwordHash: string | null;
} {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
  const password = process.env.ADMIN_PASSWORD?.trim() || null;
  const explicitHash = process.env.ADMIN_PASSWORD_HASH?.trim() || null;

  const isPlaceholderPass = !password || password.includes('replace-with');
  const isPlaceholderEmail = !email || !email.includes('@');

  if (isPlaceholderEmail || (isPlaceholderPass && !explicitHash)) {
    return { email: null, password: null, passwordHash: null };
  }

  const deterministicSalt = crypto
    .createHash('sha256')
    .update(`fp-admin-seed:${email}`)
    .digest('hex')
    .slice(0, 32);

  const computedHash = explicitHash || hashPassword(password!, deterministicSalt);
  return { email, password: isPlaceholderPass ? null : password, passwordHash: computedHash };
}

/**
 * Initializes the single administrator account strictly from server-side environment variables.
 * Never auto-promotes existing normal users.
 */
export async function ensureAdminInitialized(): Promise<{
  configured: boolean;
  adminEmail: string | null;
}> {
  const { email, password, passwordHash } = getConfiguredAdminEnv();
  if (!email || !passwordHash) {
    return { configured: false, adminEmail: null };
  }

  const state = loadState();
  const existing = state.users[email];

  // Never overwrite an existing non-admin user automatically unless it was already seeded as admin
  if (!existing) {
    state.users[email] = {
      id: `admin-${crypto.createHash('sha256').update(email).digest('hex').slice(0, 12)}`,
      email,
      full_name: 'FitPlanner Administrator',
      role: 'admin',
      password_hash: passwordHash,
      active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    saveState(state);
  } else if (existing.role === 'admin' && existing.password_hash !== passwordHash) {
    existing.password_hash = passwordHash;
    existing.updated_at = new Date().toISOString();
    saveState(state);
  }

  // Sync to Supabase Auth + profiles when service role is configured
  const supaAdmin = getSupabaseServiceClient();
  if (supaAdmin && password) {
    try {
      const { data: existingProfile } = await supaAdmin
        .from('profiles')
        .select('id, role')
        .eq('email', email)
        .maybeSingle();

      if (!existingProfile) {
        const { data: created } = await supaAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: { full_name: 'FitPlanner Administrator' },
        });
        if (created?.user?.id) {
          await supaAdmin
            .from('profiles')
            .update({ role: 'admin', password_hash: passwordHash })
            .eq('id', created.user.id);
        }
      }
    } catch {}
  }

  return { configured: true, adminEmail: email };
}

export function revokeSessionToken(jti: string, expUnixSeconds: number): void {
  if (!jti) return;
  const state = loadState();
  const now = Math.floor(Date.now() / 1000);

  // Prune expired revocations
  for (const [key, exp] of Object.entries(state.revokedJtis)) {
    if (exp <= now) delete state.revokedJtis[key];
  }

  state.revokedJtis[jti] = expUnixSeconds;
  saveState(state);
}

export function isSessionTokenRevoked(jti: string | undefined): boolean {
  if (!jti) return true;
  const state = loadState();
  return Boolean(state.revokedJtis[jti]);
}

export async function registerNormalUser(params: {
  email: string;
  password: string;
  fullName?: string;
  requestedRole?: string;
}): Promise<
  | { ok: true; user: Omit<ServerUserRecord, 'password_hash'> }
  | { ok: false; code: 'FORBIDDEN_ROLE' | 'SIGNUP_DISABLED' | 'EMAIL_EXISTS' | 'INVALID_INPUT'; error: string; status: number }
> {
  // Reject any attempt to self-assign admin or non-user role
  if (params.requestedRole && params.requestedRole !== 'user') {
    return {
      ok: false,
      code: 'FORBIDDEN_ROLE',
      error: 'Forbidden: public registration cannot assign administrator privileges.',
      status: 403,
    };
  }

  const cleanEmail = params.email.toLowerCase().trim();
  if (!cleanEmail || !cleanEmail.includes('@') || !params.password || params.password.length < 6) {
    return {
      ok: false,
      code: 'INVALID_INPUT',
      error: 'Valid email and password (at least 6 characters) are required.',
      status: 400,
    };
  }

  const state = loadState();
  if (!state.settings.allow_public_signup) {
    return {
      ok: false,
      code: 'SIGNUP_DISABLED',
      error: 'Public registration is currently disabled by an administrator.',
      status: 403,
    };
  }

  const { email: adminEmail } = getConfiguredAdminEnv();
  if (adminEmail && cleanEmail === adminEmail) {
    return {
      ok: false,
      code: 'FORBIDDEN_ROLE',
      error: 'This email address is reserved and cannot be registered publicly.',
      status: 403,
    };
  }

  const existing = state.users[cleanEmail];
  if (existing && existing.role === 'admin') {
    return {
      ok: false,
      code: 'FORBIDDEN_ROLE',
      error: 'This account is restricted.',
      status: 403,
    };
  }

  const now = new Date().toISOString();
  const record: ServerUserRecord = {
    id: existing?.id || `user-${crypto.randomUUID()}`,
    email: cleanEmail,
    full_name: params.fullName?.trim() || existing?.full_name || cleanEmail.split('@')[0],
    role: 'user', // Strictly forced to 'user'
    password_hash: hashPassword(params.password),
    active: true,
    created_at: existing?.created_at || now,
    updated_at: now,
  };

  state.users[cleanEmail] = record;
  saveState(state);

  const { password_hash: _omit, ...publicUser } = record;
  return { ok: true, user: publicUser };
}

export async function authenticateNormalUser(params: {
  email: string;
  password: string;
}): Promise<
  | { ok: true; user: Omit<ServerUserRecord, 'password_hash'> }
  | { ok: false; error: string; status: number }
> {
  const cleanEmail = params.email.toLowerCase().trim();
  if (!cleanEmail || !params.password) {
    return { ok: false, error: 'Email and password are required.', status: 400 };
  }

  const { adminEmail } = await ensureAdminInitialized();
  const state = loadState();
  const existing = state.users[cleanEmail];

  // Do not allow logging into an admin account through the normal user login as a privileged shortcut
  if ((adminEmail && cleanEmail === adminEmail) || existing?.role === 'admin') {
    return {
      ok: false,
      error: 'Administrator accounts must sign in at /admin/login.',
      status: 403,
    };
  }

  if (existing) {
    if (!existing.active) {
      return { ok: false, error: 'This account has been deactivated by an administrator.', status: 403 };
    }
    if (!verifyPassword(params.password, existing.password_hash)) {
      return { ok: false, error: 'Invalid email or password.', status: 401 };
    }
    existing.last_login_at = new Date().toISOString();
    existing.updated_at = existing.last_login_at;
    saveState(state);
    const { password_hash: _omit, ...publicUser } = existing;
    return { ok: true, user: publicUser };
  }

  // When running in Demo/Local mode for first-time user login, register strictly as 'user' with hashed password
  const created = await registerNormalUser({
    email: cleanEmail,
    password: params.password,
    fullName: cleanEmail.split('@')[0],
  });
  if (!created.ok) {
    return { ok: false, error: created.error, status: created.status };
  }
  return { ok: true, user: created.user };
}

export async function authenticateAdminUser(params: {
  email: string;
  password: string;
}): Promise<
  | { ok: true; user: Omit<ServerUserRecord, 'password_hash'> }
  | {
      ok: false;
      code: 'ADMIN_NOT_CONFIGURED' | 'FORBIDDEN_ROLE' | 'INVALID_CREDENTIALS';
      error: string;
      status: number;
    }
> {
  const cleanEmail = params.email.toLowerCase().trim();
  const { configured, adminEmail } = await ensureAdminInitialized();

  const state = loadState();
  const userRec = state.users[cleanEmail];

  // If a registered normal user enters their credentials on /admin/login, reject access!
  if (userRec && userRec.role !== 'admin') {
    return {
      ok: false,
      code: 'FORBIDDEN_ROLE',
      error: 'Access denied. This account does not have administrator privileges.',
      status: 403,
    };
  }

  // Check Supabase profiles if configured
  const supaAdmin = getSupabaseServiceClient();
  if (supaAdmin) {
    try {
      const { data: dbProfile } = await supaAdmin
        .from('profiles')
        .select('id, email, full_name, role, password_hash')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (dbProfile && dbProfile.role !== 'admin') {
        return {
          ok: false,
          code: 'FORBIDDEN_ROLE',
          error: 'Access denied. This account does not have administrator privileges.',
          status: 403,
        };
      }
    } catch {}
  }

  if (!configured || !adminEmail) {
    return {
      ok: false,
      code: 'ADMIN_NOT_CONFIGURED',
      error:
        'Administrator credentials are not configured on the server. Set ADMIN_EMAIL and ADMIN_PASSWORD in your environment variables.',
      status: 503,
    };
  }

  const adminRecord = state.users[adminEmail];
  if (
    cleanEmail !== adminEmail ||
    !adminRecord ||
    !verifyPassword(params.password, adminRecord.password_hash)
  ) {
    return {
      ok: false,
      code: 'INVALID_CREDENTIALS',
      error: 'Invalid administrator email or password.',
      status: 401,
    };
  }

  adminRecord.last_login_at = new Date().toISOString();
  adminRecord.updated_at = adminRecord.last_login_at;
  saveState(state);

  const { password_hash: _omit, ...publicAdmin } = adminRecord;
  return { ok: true, user: publicAdmin };
}

export async function getUserRecordByEmail(
  email: string
): Promise<Omit<ServerUserRecord, 'password_hash'> | null> {
  await ensureAdminInitialized();
  const state = loadState();
  const rec = state.users[email.toLowerCase().trim()];
  if (!rec) return null;
  const { password_hash: _omit, ...pub } = rec;
  return pub;
}

export async function listAllManagedUsers(): Promise<Omit<ServerUserRecord, 'password_hash'>[]> {
  await ensureAdminInitialized();
  const state = loadState();
  const localUsers = Object.values(state.users).map(({ password_hash: _omit, ...pub }) => pub);

  const supaAdmin = getSupabaseServiceClient();
  if (supaAdmin) {
    try {
      const { data } = await supaAdmin
        .from('profiles')
        .select('id, email, full_name, role, created_at, updated_at')
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        const mergedMap = new Map<string, Omit<ServerUserRecord, 'password_hash'>>();
        for (const u of localUsers) mergedMap.set(u.email, u);
        for (const p of data) {
          const em = String(p.email || '').toLowerCase();
          if (!mergedMap.has(em)) {
            mergedMap.set(em, {
              id: p.id,
              email: em,
              full_name: p.full_name || em.split('@')[0],
              role: p.role === 'admin' ? 'admin' : 'user',
              active: true,
              created_at: p.created_at || new Date().toISOString(),
              updated_at: p.updated_at || new Date().toISOString(),
            });
          }
        }
        return Array.from(mergedMap.values());
      }
    } catch {}
  }

  return localUsers;
}

export async function adminUpdateUserAccount(
  userId: string,
  updates: { active?: boolean; full_name?: string }
): Promise<Omit<ServerUserRecord, 'password_hash'> | null> {
  const state = loadState();
  const entry = Object.values(state.users).find((u) => u.id === userId);
  if (!entry) return null;
  if (entry.role === 'admin') return null; // Protect primary admin from deactivation via user table

  if (typeof updates.active === 'boolean') entry.active = updates.active;
  if (typeof updates.full_name === 'string' && updates.full_name.trim()) {
    entry.full_name = updates.full_name.trim();
  }
  entry.updated_at = new Date().toISOString();
  saveState(state);

  const { password_hash: _omit, ...pub } = entry;
  return pub;
}

export async function adminDeleteUserAccount(userId: string): Promise<boolean> {
  const state = loadState();
  const entry = Object.values(state.users).find((u) => u.id === userId);
  if (!entry || entry.role === 'admin') return false;

  delete state.users[entry.email];
  saveState(state);
  return true;
}

export function getSiteSettings(): SiteSettings {
  const state = loadState();
  return state.settings;
}

export async function updateSiteSettings(
  patch: Partial<Omit<SiteSettings, 'updated_at'>>
): Promise<SiteSettings> {
  const state = loadState();
  state.settings = {
    ...state.settings,
    ...(typeof patch.site_name === 'string' && patch.site_name.trim()
      ? { site_name: patch.site_name.trim() }
      : {}),
    ...(typeof patch.allow_public_signup === 'boolean'
      ? { allow_public_signup: patch.allow_public_signup }
      : {}),
    ...(typeof patch.default_daily_calorie_goal === 'number' &&
    patch.default_daily_calorie_goal >= 800
      ? { default_daily_calorie_goal: Math.round(patch.default_daily_calorie_goal) }
      : {}),
    ...(typeof patch.default_daily_protein_goal === 'number' &&
    patch.default_daily_protein_goal >= 20
      ? { default_daily_protein_goal: Math.round(patch.default_daily_protein_goal) }
      : {}),
    ...(typeof patch.maintenance_banner === 'string'
      ? { maintenance_banner: patch.maintenance_banner.trim() }
      : {}),
    ...(typeof patch.notify_on_new_user === 'boolean'
      ? { notify_on_new_user: patch.notify_on_new_user }
      : {}),
    ...(typeof patch.notify_on_failed_login === 'boolean'
      ? { notify_on_failed_login: patch.notify_on_failed_login }
      : {}),
    updated_at: new Date().toISOString(),
  };
  saveState(state);

  const supaAdmin = getSupabaseServiceClient();
  if (supaAdmin) {
    try {
      await supaAdmin.from('admin_settings').upsert({
        id: 1,
        ...state.settings,
      });
    } catch {}
  }

  return state.settings;
}

export async function changeAdminPassword(params: {
  adminEmail: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (!params.newPassword || params.newPassword.length < 8) {
    return {
      ok: false,
      error: 'New administrator password must be at least 8 characters.',
      status: 400,
    };
  }

  await ensureAdminInitialized();
  const state = loadState();
  const cleanEmail = params.adminEmail.toLowerCase().trim();
  const adminRecord = state.users[cleanEmail];

  if (!adminRecord || adminRecord.role !== 'admin') {
    return { ok: false, error: 'Administrator account not found.', status: 404 };
  }

  if (!verifyPassword(params.currentPassword, adminRecord.password_hash)) {
    return { ok: false, error: 'Current password is incorrect.', status: 401 };
  }

  adminRecord.password_hash = hashPassword(params.newPassword);
  adminRecord.updated_at = new Date().toISOString();
  saveState(state);

  const supaAdmin = getSupabaseServiceClient();
  if (supaAdmin) {
    try {
      await supaAdmin
        .from('profiles')
        .update({ password_hash: adminRecord.password_hash })
        .eq('email', cleanEmail);
    } catch {}
  }

  return { ok: true };
}
