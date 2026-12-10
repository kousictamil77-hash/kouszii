import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  AdminAuditLogEntry,
  AnalyticsEventType,
  AnalyticsRange,
} from '@/lib/types';
import { getSupabaseServiceClient } from '@/lib/auth/serverAuthStore';

export interface TrackedAnalyticsEvent {
  id: string;
  event_type: AnalyticsEventType;
  user_email?: string | null;
  path?: string | null;
  created_at: string;
}

interface PersistedAnalyticsState {
  events: TrackedAnalyticsEvent[];
  auditLogs: AdminAuditLogEntry[];
}

function getAnalyticsStorePath(): string {
  return path.join(os.tmpdir(), 'fitplanner-analytics-store.json');
}

function loadAnalyticsState(): PersistedAnalyticsState {
  try {
    const p = getAnalyticsStorePath();
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      return {
        events: Array.isArray(parsed?.events) ? parsed.events : [],
        auditLogs: Array.isArray(parsed?.auditLogs) ? parsed.auditLogs : [],
      };
    }
  } catch {}
  return { events: [], auditLogs: [] };
}

function saveAnalyticsState(state: PersistedAnalyticsState): void {
  try {
    // Keep bounded history to prevent unbounded file growth
    const trimmed: PersistedAnalyticsState = {
      events: state.events.slice(-15000),
      auditLogs: state.auditLogs.slice(0, 1000),
    };
    fs.writeFileSync(getAnalyticsStorePath(), JSON.stringify(trimmed), 'utf8');
  } catch {}
}

export async function recordAnalyticsEvent(params: {
  event_type: AnalyticsEventType;
  user_email?: string | null;
  path?: string | null;
}): Promise<TrackedAnalyticsEvent> {
  const event: TrackedAnalyticsEvent = {
    id: `evt-${crypto.randomUUID()}`,
    event_type: params.event_type,
    user_email: params.user_email ? params.user_email.toLowerCase().trim() : null,
    path: params.path || null,
    created_at: new Date().toISOString(),
  };

  const state = loadAnalyticsState();
  state.events.push(event);
  saveAnalyticsState(state);

  const supa = getSupabaseServiceClient();
  if (supa) {
    try {
      await supa.from('analytics_events').insert({
        event_type: event.event_type,
        user_email: event.user_email,
        path: event.path,
        created_at: event.created_at,
      });
    } catch {}
  }

  return event;
}

export async function recordAdminAuditLog(params: {
  action: string;
  admin_email: string;
  target?: string | null;
  status?: 'success' | 'failed' | 'blocked';
  details?: string | null;
}): Promise<AdminAuditLogEntry> {
  const entry: AdminAuditLogEntry = {
    id: `aud-${crypto.randomUUID()}`,
    action: params.action,
    admin_email: params.admin_email.toLowerCase().trim(),
    target: params.target || null,
    status: params.status || 'success',
    details: params.details || null,
    created_at: new Date().toISOString(),
  };

  const state = loadAnalyticsState();
  state.auditLogs.unshift(entry);
  saveAnalyticsState(state);

  const supa = getSupabaseServiceClient();
  if (supa) {
    try {
      await supa.from('admin_audit_logs').insert({
        action: entry.action,
        admin_email: entry.admin_email,
        target: entry.target,
        status: entry.status,
        details: entry.details,
        created_at: entry.created_at,
      });
    } catch {}
  }

  return entry;
}

export async function listAdminAuditLogs(): Promise<AdminAuditLogEntry[]> {
  const state = loadAnalyticsState();

  const supa = getSupabaseServiceClient();
  if (supa) {
    try {
      const { data } = await supa
        .from('admin_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (data && data.length > 0) {
        return data as AdminAuditLogEntry[];
      }
    } catch {}
  }

  return state.auditLogs;
}

function toDayKey(date: Date): string {
  return date.toISOString().split('T')[0];
}

function toMonthKey(date: Date): string {
  return date.toISOString().slice(0, 7);
}

export interface AnalyticsBucketPoint {
  label: string;
  key: string;
  registrations: number;
  logins: number;
  visits: number;
  workouts: number;
  foodScans: number;
}

export async function buildAdminAnalyticsSummary(params: {
  range: AnalyticsRange;
  users: { email: string; active: boolean; role: string; created_at: string }[];
}) {
  const state = loadAnalyticsState();
  let allEvents = [...state.events];

  // Hydrate Supabase analytics & progress/food logs if Supabase is active
  const supa = getSupabaseServiceClient();
  if (supa) {
    try {
      const { data: dbEvents } = await supa
        .from('analytics_events')
        .select('id, event_type, user_email, path, created_at')
        .order('created_at', { ascending: true })
        .limit(5000);
      if (dbEvents && dbEvents.length > 0) {
        allEvents = dbEvents as TrackedAnalyticsEvent[];
      }
    } catch {}
  }

  const now = new Date();
  const todayKey = toDayKey(now);
  const weekAgo = new Date(now);
  weekAgo.setDate(weekAgo.getDate() - 6);
  const weekStartKey = toDayKey(weekAgo);

  const uniqueActiveToday = new Set<string>();
  const uniqueActiveWeek = new Set<string>();
  let loginEventsToday = 0;
  let websiteVisitsToday = 0;
  let totalWorkouts = 0;
  let aiFoodScans = 0;
  let newUsersToday = 0;
  let newUsersThisWeek = 0;

  const userActivityCounts: Record<
    string,
    { logins: number; pageViews: number; workouts: number; foodScans: number; lastActiveAt: string | null }
  > = {};

  for (const u of params.users) {
    const createdDay = (u.created_at || '').slice(0, 10);
    if (createdDay === todayKey) newUsersToday++;
    if (createdDay >= weekStartKey) newUsersThisWeek++;
  }

  for (const ev of allEvents) {
    const dayKey = ev.created_at.slice(0, 10);
    const email = ev.user_email?.toLowerCase().trim() || null;

    if (email) {
      if (!userActivityCounts[email]) {
        userActivityCounts[email] = {
          logins: 0,
          pageViews: 0,
          workouts: 0,
          foodScans: 0,
          lastActiveAt: ev.created_at,
        };
      } else if (ev.created_at > (userActivityCounts[email].lastActiveAt || '')) {
        userActivityCounts[email].lastActiveAt = ev.created_at;
      }

      if (dayKey === todayKey) uniqueActiveToday.add(email);
      if (dayKey >= weekStartKey) uniqueActiveWeek.add(email);
    }

    switch (ev.event_type) {
      case 'login':
        if (dayKey === todayKey) loginEventsToday++;
        if (email) userActivityCounts[email].logins++;
        break;
      case 'page_view':
        if (dayKey === todayKey) websiteVisitsToday++;
        if (email) userActivityCounts[email].pageViews++;
        break;
      case 'workout':
        totalWorkouts++;
        if (email) userActivityCounts[email].workouts++;
        break;
      case 'food_scan':
        aiFoodScans++;
        if (email) userActivityCounts[email].foodScans++;
        break;
      default:
        break;
    }
  }

  // Generate buckets for the selected filter range
  const buckets: AnalyticsBucketPoint[] = [];
  const bucketMap = new Map<string, AnalyticsBucketPoint>();

  if (params.range === 'today') {
    for (let hr = 0; hr < 24; hr += 3) {
      const key = `${todayKey}T${String(hr).padStart(2, '0')}`;
      const pt: AnalyticsBucketPoint = {
        label: `${String(hr).padStart(2, '0')}:00`,
        key,
        registrations: 0,
        logins: 0,
        visits: 0,
        workouts: 0,
        foodScans: 0,
      };
      buckets.push(pt);
      bucketMap.set(key, pt);
    }

    for (const ev of allEvents) {
      if (!ev.created_at.startsWith(todayKey)) continue;
      const hour = new Date(ev.created_at).getUTCHours();
      const slot = Math.floor(hour / 3) * 3;
      const pt = bucketMap.get(`${todayKey}T${String(slot).padStart(2, '0')}`);
      if (!pt) continue;
      if (ev.event_type === 'register') pt.registrations++;
      if (ev.event_type === 'login') pt.logins++;
      if (ev.event_type === 'page_view') pt.visits++;
      if (ev.event_type === 'workout') pt.workouts++;
      if (ev.event_type === 'food_scan') pt.foodScans++;
    }
  } else if (params.range === '7d' || params.range === '30d') {
    const daysCount = params.range === '7d' ? 7 : 30;
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = toDayKey(d);
      const label =
        daysCount === 7 ? `${dayNames[d.getDay()]} ${d.getDate()}` : `${d.getMonth() + 1}/${d.getDate()}`;
      const pt: AnalyticsBucketPoint = {
        label,
        key,
        registrations: 0,
        logins: 0,
        visits: 0,
        workouts: 0,
        foodScans: 0,
      };
      buckets.push(pt);
      bucketMap.set(key, pt);
    }

    for (const u of params.users) {
      const pt = bucketMap.get((u.created_at || '').slice(0, 10));
      if (pt) pt.registrations++;
    }
    for (const ev of allEvents) {
      const pt = bucketMap.get(ev.created_at.slice(0, 10));
      if (!pt) continue;
      if (ev.event_type === 'login') pt.logins++;
      if (ev.event_type === 'page_view') pt.visits++;
      if (ev.event_type === 'workout') pt.workouts++;
      if (ev.event_type === 'food_scan') pt.foodScans++;
    }
  } else {
    // 12m
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 15);
      const key = toMonthKey(d);
      const pt: AnalyticsBucketPoint = {
        label: monthNames[d.getMonth()],
        key,
        registrations: 0,
        logins: 0,
        visits: 0,
        workouts: 0,
        foodScans: 0,
      };
      buckets.push(pt);
      bucketMap.set(key, pt);
    }

    for (const u of params.users) {
      const pt = bucketMap.get((u.created_at || '').slice(0, 7));
      if (pt) pt.registrations++;
    }
    for (const ev of allEvents) {
      const pt = bucketMap.get(ev.created_at.slice(0, 7));
      if (!pt) continue;
      if (ev.event_type === 'login') pt.logins++;
      if (ev.event_type === 'page_view') pt.visits++;
      if (ev.event_type === 'workout') pt.workouts++;
      if (ev.event_type === 'food_scan') pt.foodScans++;
    }
  }

  // Dedicated monthly traffic series (last 6 months) so monthly traffic chart is always populated accurately
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyTraffic: { label: string; key: string; visits: number; logins: number }[] = [];
  const monthMap = new Map<string, { label: string; key: string; visits: number; logins: number }>();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 15);
    const key = toMonthKey(d);
    const entry = { label: monthNames[d.getMonth()], key, visits: 0, logins: 0 };
    monthlyTraffic.push(entry);
    monthMap.set(key, entry);
  }
  for (const ev of allEvents) {
    const m = monthMap.get(ev.created_at.slice(0, 7));
    if (!m) continue;
    if (ev.event_type === 'page_view') m.visits++;
    if (ev.event_type === 'login') m.logins++;
  }

  return {
    kpis: {
      totalRegisteredUsers: params.users.length,
      activeUsersToday: uniqueActiveToday.size,
      loginEventsToday,
      websiteVisitsToday,
      totalWorkouts,
      aiFoodScans,
      newUsersToday,
      newUsersThisWeek,
      weeklyActiveUsers: uniqueActiveWeek.size,
      adminAccounts: params.users.filter((u) => u.role === 'admin').length,
      totalEventsRecorded: allEvents.length,
    },
    series: buckets,
    monthlyTraffic,
    userActivityCounts,
  };
}
