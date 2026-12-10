'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { StatWidget } from '@/components/Admin/StatWidget';
import {
  AdminAnalyticsCharts,
  AdminChartPoint,
  MonthlyTrafficPoint,
} from '@/components/Admin/AdminAnalyticsCharts';
import { AdminActivityLogTab } from '@/components/Admin/AdminActivityLogTab';
import {
  Users,
  Activity,
  Dumbbell,
  ShieldCheck,
  Plus,
  LogOut,
  Settings,
  Apple,
  UserCheck,
  UserX,
  Trash2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  LogIn,
  Globe,
  ScanLine,
  UserPlus,
  CalendarDays,
  Search,
  Edit3,
  KeyRound,
  RefreshCw,
  FileText,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import {
  AdminAuditLogEntry,
  AnalyticsRange,
  Exercise,
  FitnessDifficulty,
  SiteSettings,
  UserRole,
} from '@/lib/types';
import { AddExerciseModal } from '@/components/AddExerciseModal';

interface ManagedUserRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  active: boolean;
  last_login_at?: string | null;
  created_at: string;
  updated_at: string;
  activity?: {
    logins: number;
    pageViews: number;
    workouts: number;
    foodScans: number;
  };
}

interface NutritionCatalogRow {
  id: string;
  name: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  source: string;
  isCustom?: boolean;
}

interface SystemStatusInfo {
  environment: string;
  supabaseConfigured: boolean;
  geminiVisionConfigured: boolean;
  openAiVisionConfigured: boolean;
  usdaCustomKeyConfigured: boolean;
  adminEnvConfigured: boolean;
  sessionSecretConfigured: boolean;
}

interface AdminDashboardClientProps {
  adminEmail: string;
  adminName: string;
}

type AdminTab = 'analytics' | 'users' | 'website' | 'settings' | 'audit';

export function AdminDashboardClient({ adminEmail, adminName }: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [range, setRange] = useState<AnalyticsRange>('7d');

  // Analytics & Stats
  const [stats, setStats] = useState({
    totalRegisteredUsers: 0,
    activeUsersToday: 0,
    loginEventsToday: 0,
    websiteVisitsToday: 0,
    totalWorkouts: 0,
    aiFoodScans: 0,
    newUsersToday: 0,
    newUsersThisWeek: 0,
    weeklyActiveUsers: 0,
    totalExercises: 0,
    referenceFoods: 0,
  });
  const [series, setSeries] = useState<AdminChartPoint[]>([]);
  const [monthlyTraffic, setMonthlyTraffic] = useState<MonthlyTrafficPoint[]>([]);

  // User Management
  const [users, setUsers] = useState<ManagedUserRow[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);
  const [userTotalCount, setUserTotalCount] = useState(0);

  // Content / Website Management
  const [exerciseList, setExerciseList] = useState<Exercise[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [foods, setFoods] = useState<NutritionCatalogRow[]>([]);
  const [newFood, setNewFood] = useState({
    name: '',
    calories_per_100g: 150,
    protein_per_100g: 10,
    carbs_per_100g: 15,
    fat_per_100g: 5,
  });

  // Settings, Status & Audit Log
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [systemStatus, setSystemStatus] = useState<SystemStatusInfo | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogEntry[]>([]);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  // Confirmation modal for destructive actions
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [loadingData, setLoadingData] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const loadAnalyticsAndWorkspace = useCallback(async () => {
    setLoadingData(true);
    try {
      const [ovRes, exRes, nutRes, setRes, auditRes, stRes] = await Promise.all([
        fetch(`/api/admin/overview?range=${range}`, { cache: 'no-store' }),
        fetch('/api/admin/exercises', { cache: 'no-store' }),
        fetch('/api/admin/nutrition', { cache: 'no-store' }),
        fetch('/api/admin/settings', { cache: 'no-store' }),
        fetch('/api/admin/audit-logs', { cache: 'no-store' }),
        fetch('/api/admin/status', { cache: 'no-store' }),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        router.replace('/admin/login');
        return;
      }

      const [ovData, exData, nutData, setData, auditData, stData] = await Promise.all([
        ovRes.json(),
        exRes.json(),
        nutRes.json(),
        setRes.json(),
        auditRes.json(),
        stRes.json(),
      ]);

      if (ovData?.success && ovData.stats) {
        setStats(ovData.stats);
        setSeries(Array.isArray(ovData.series) ? ovData.series : []);
        setMonthlyTraffic(Array.isArray(ovData.monthlyTraffic) ? ovData.monthlyTraffic : []);
      }
      if (exData?.success && Array.isArray(exData.exercises)) {
        setExerciseList(exData.exercises);
      }
      if (nutData?.success && Array.isArray(nutData.foods)) {
        setFoods(nutData.foods);
      }
      if (setData?.success && setData.settings) {
        setSettings(setData.settings);
      }
      if (auditData?.success && Array.isArray(auditData.logs)) {
        setAuditLogs(auditData.logs);
      }
      if (stData?.success && stData.status) {
        setSystemStatus(stData.status);
      }
    } catch {
      setStatusBanner({ type: 'err', text: 'Failed to load live administrative data.' });
    } finally {
      setLoadingData(false);
    }
  }, [range, router]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/admin/users?q=${encodeURIComponent(userSearch)}&page=${userPage}&pageSize=10`,
        { cache: 'no-store' }
      );
      if (res.status === 401 || res.status === 403) return;
      const data = await res.json();
      if (data?.success) {
        setUsers(data.users || []);
        setUserTotalPages(data.totalPages || 1);
        setUserTotalCount(data.total || 0);
      }
    } catch {}
  }, [userSearch, userPage]);

  useEffect(() => {
    loadAnalyticsAndWorkspace();
  }, [loadAnalyticsAndWorkspace]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggleUserActive = async (u: ManagedUserRow) => {
    setStatusBanner(null);
    const res = await fetch(`/api/admin/users/${encodeURIComponent(u.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !u.active }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setStatusBanner({ type: 'err', text: data.error || 'Could not update user.' });
      return;
    }
    setStatusBanner({
      type: 'ok',
      text: `${u.active ? 'Suspended' : 'Reactivated'} account for ${u.email}.`,
    });
    loadUsers();
    loadAnalyticsAndWorkspace();
  };

  const handleDeleteUser = (u: ManagedUserRow) => {
    setConfirmModal({
      title: 'Delete User Account',
      message: `Are you sure you want to permanently remove ${u.email}? This action cannot be undone.`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/users/${encodeURIComponent(u.id)}`, {
          method: 'DELETE',
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setStatusBanner({ type: 'err', text: data.error || 'Could not delete user.' });
          return;
        }
        setStatusBanner({ type: 'ok', text: `Deleted user ${u.email}.` });
        loadUsers();
        loadAnalyticsAndWorkspace();
      },
    });
  };

  const handleSaveEditedExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExercise) return;
    const res = await fetch('/api/admin/exercises', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingExercise),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setStatusBanner({ type: 'err', text: data.error || 'Failed to update exercise.' });
      return;
    }
    setEditingExercise(null);
    setStatusBanner({ type: 'ok', text: `Updated exercise "${data.data.name}".` });
    loadAnalyticsAndWorkspace();
  };

  const handleDeleteExercise = (ex: Exercise) => {
    setConfirmModal({
      title: 'Delete Exercise',
      message: `Remove "${ex.name}" from the Exercise Library?`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/exercises?id=${encodeURIComponent(ex.id)}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          setStatusBanner({ type: 'ok', text: `Deleted exercise "${ex.name}".` });
          loadAnalyticsAndWorkspace();
        }
      },
    });
  };

  const handleAddCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFood.name.trim()) return;
    const res = await fetch('/api/admin/nutrition', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newFood),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setNewFood({ name: '', calories_per_100g: 150, protein_per_100g: 10, carbs_per_100g: 15, fat_per_100g: 5 });
      setStatusBanner({ type: 'ok', text: `Added nutrition record "${data.data.name}".` });
      loadAnalyticsAndWorkspace();
    }
  };

  const handleDeleteCustomFood = (food: NutritionCatalogRow) => {
    setConfirmModal({
      title: 'Remove Nutrition Entry',
      message: `Delete "${food.name}" from the nutrition database?`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/nutrition?id=${encodeURIComponent(food.id)}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          setStatusBanner({ type: 'ok', text: `Removed "${food.name}".` });
          loadAnalyticsAndWorkspace();
        }
      },
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    setStatusBanner(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusBanner({ type: 'err', text: data.error || 'Failed to save settings.' });
      } else {
        setSettings(data.settings);
        setStatusBanner({ type: 'ok', text: 'Website configuration saved and audit-logged.' });
        loadAnalyticsAndWorkspace();
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPassword(true);
    setStatusBanner(null);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatusBanner({ type: 'err', text: data.error || 'Could not update password.' });
      } else {
        setCurrentPassword('');
        setNewPassword('');
        setStatusBanner({ type: 'ok', text: data.message });
        loadAnalyticsAndWorkspace();
      }
    } finally {
      setChangingPassword(false);
    }
  };

  const handleAdminLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
      window.dispatchEvent(new Event('hw-user-changed'));
      router.push('/admin/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6685]/15 border border-[#FF6685]/45 text-[#FF6685] text-xs font-extrabold uppercase tracking-wider mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ADMIN • FitPulse Control Panel</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] font-heading">
            Admin Control Center
          </h1>
          <p className="text-[#AAB5CC] text-sm mt-1">
            Signed in as <span className="text-[#06D6C7] font-semibold">{adminName}</span> (
            {adminEmail})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <button
            type="button"
            onClick={() => {
              loadAnalyticsAndWorkspace();
              loadUsers();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] text-xs font-bold text-[#06D6C7]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh Live Data</span>
          </button>
          <button
            type="button"
            onClick={handleAdminLogout}
            disabled={loggingOut}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6685]/15 hover:bg-[#FF6685]/25 border border-[#FF6685]/40 text-[#FF6685] text-xs font-extrabold transition-all"
          >
            {loggingOut ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
            <span>Admin Logout</span>
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`flex items-center justify-between gap-2 px-4 py-3 rounded-xl text-xs font-semibold border ${
            statusBanner.type === 'ok'
              ? 'bg-[#A3E635]/15 border-[#A3E635]/40 text-[#A3E635]'
              : 'bg-[#FF6685]/15 border-[#FF6685]/40 text-[#FF6685]'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </div>
          <button type="button" onClick={() => setStatusBanner(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#34415E]/70 pb-3">
        {[
          { id: 'analytics' as const, label: 'Analytics & KPIs', icon: Activity },
          { id: 'users' as const, label: `User Management (${userTotalCount})`, icon: Users },
          { id: 'website' as const, label: 'Website Management', icon: Dumbbell },
          { id: 'settings' as const, label: 'Admin Settings', icon: Settings },
          { id: 'audit' as const, label: `Activity Log (${auditLogs.length})`, icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                active
                  ? 'bg-gradient-to-r from-[#06D6C7]/20 to-[#8B5CF6]/20 text-[#F8FAFC] border border-[#06D6C7]/45'
                  : 'bg-[#151F35] text-[#AAB5CC] border border-[#34415E] hover:text-[#F8FAFC]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#06D6C7]' : 'text-[#AAB5CC]'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYTICS & KPIs (All 8 Real Metrics A-H + 6 Graphs) */}
      {activeTab === 'analytics' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatWidget
              title="Total Registered Users"
              value={stats.totalRegisteredUsers}
              subtitle="Verified platform accounts"
              icon={Users}
              color="cyan"
            />
            <StatWidget
              title="Active Users Today"
              value={stats.activeUsersToday}
              subtitle="Unique active accounts today"
              icon={UserCheck}
              color="emerald"
            />
            <StatWidget
              title="Login Events Today"
              value={stats.loginEventsToday}
              subtitle="Successful sign-in events"
              icon={LogIn}
              color="violet"
            />
            <StatWidget
              title="Website Visits Today"
              value={stats.websiteVisitsToday}
              subtitle="Recorded page views today"
              icon={Globe}
              color="cyan"
            />
            <StatWidget
              title="Total Workouts"
              value={stats.totalWorkouts}
              subtitle="Logged training sessions"
              icon={Dumbbell}
              color="emerald"
            />
            <StatWidget
              title="AI Food Scans"
              value={stats.aiFoodScans}
              subtitle="Total scanner analyses run"
              icon={ScanLine}
              color="rose"
            />
            <StatWidget
              title="New Users"
              value={`${stats.newUsersToday} today / ${stats.newUsersThisWeek} wk`}
              subtitle="Registrations today & 7d"
              icon={UserPlus}
              color="violet"
            />
            <StatWidget
              title="Weekly Activity"
              value={stats.weeklyActiveUsers}
              subtitle="Unique users in last 7 days"
              icon={CalendarDays}
              color="amber"
            />
          </div>

          <AdminAnalyticsCharts
            range={range}
            onChangeRange={setRange}
            series={series}
            monthlyTraffic={monthlyTraffic}
          />
        </div>
      )}

      {/* TAB 2: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#F8FAFC] font-heading">User Management</h2>
              <p className="text-xs text-[#AAB5CC]">
                Search registered users, inspect activity &amp; last login, or suspend/delete accounts. Passwords &amp; secrets are never exposed.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#AAB5CC] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#34415E] text-[#AAB5CC] uppercase text-[10px] tracking-wider bg-[#151F35]/80">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role / Status</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3">Activity</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34415E]/50 text-[#F8FAFC]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#151F35]/60">
                    <td className="px-4 py-3">
                      <div className="font-bold">{u.full_name}</div>
                      <div className="text-[11px] text-[#AAB5CC]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase mr-1.5 ${
                          u.role === 'admin'
                            ? 'bg-[#FF6685]/20 text-[#FF6685] border border-[#FF6685]/40'
                            : 'bg-[#06D6C7]/15 text-[#06D6C7] border border-[#06D6C7]/35'
                        }`}
                      >
                        {u.role}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          u.active ? 'text-[#A3E635]' : 'text-[#FF6685]'
                        }`}
                      >
                        {u.active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#AAB5CC] whitespace-nowrap">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3 text-[#AAB5CC] whitespace-nowrap">
                      {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-[#AAB5CC] whitespace-nowrap">
                      {u.activity
                        ? `${u.activity.logins} logins • ${u.activity.workouts} wkt • ${u.activity.foodScans} scans`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.role === 'admin' ? (
                        <span className="text-[11px] text-[#AAB5CC] italic">Protected Admin</span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleToggleUserActive(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#151F35] border border-[#34415E] text-[11px] font-bold text-[#06D6C7]"
                          >
                            {u.active ? (
                              <>
                                <UserX className="w-3.5 h-3.5" />
                                <span>Suspend</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF6685]/15 border border-[#FF6685]/35 text-[11px] font-bold text-[#FF6685]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between text-xs text-[#AAB5CC] pt-2">
            <span>
              Showing page {userPage} of {userTotalPages} ({userTotalCount} total accounts)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={userPage <= 1}
                onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-[#151F35] border border-[#34415E] disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={userPage >= userTotalPages}
                onClick={() => setUserPage((p) => Math.min(userTotalPages, p + 1))}
                className="p-1.5 rounded-lg bg-[#151F35] border border-[#34415E] disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WEBSITE MANAGEMENT (Exercises, Media URLs, Food Catalog, Announcements) */}
      {activeTab === 'website' && (
        <div className="space-y-6">
          {/* Exercises Manager */}
          <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#F8FAFC] font-heading">
                  Exercise Library &amp; Media Manager ({exerciseList.length})
                </h2>
                <p className="text-xs text-[#AAB5CC]">
                  Add, edit, or remove exercises and manage image/video demonstration URLs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="btn-neon-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-extrabold"
              >
                <Plus className="w-4 h-4" />
                <span>Add Exercise</span>
              </button>
            </div>

            {editingExercise && (
              <form
                onSubmit={handleSaveEditedExercise}
                className="p-4 rounded-2xl bg-[#101629]/90 border border-[#06D6C7]/45 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              >
                <div className="space-y-1">
                  <label className="text-[10px] text-[#AAB5CC]">Name</label>
                  <input
                    type="text"
                    required
                    value={editingExercise.name}
                    onChange={(e) => setEditingExercise({ ...editingExercise, name: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#AAB5CC]">Difficulty</label>
                  <select
                    value={editingExercise.difficulty}
                    onChange={(e) =>
                      setEditingExercise({
                        ...editingExercise,
                        difficulty: e.target.value as FitnessDifficulty,
                      })
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                  >
                    <option value="beginner">beginner</option>
                    <option value="intermediate">intermediate</option>
                    <option value="advanced">advanced</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#AAB5CC]">Image URL</label>
                  <input
                    type="text"
                    value={editingExercise.image_url || ''}
                    onChange={(e) =>
                      setEditingExercise({ ...editingExercise, image_url: e.target.value })
                    }
                    placeholder="/images/..."
                    className="w-full px-3 py-1.5 rounded-lg bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-[#AAB5CC]">Video URL</label>
                  <input
                    type="text"
                    value={editingExercise.video_url || ''}
                    onChange={(e) =>
                      setEditingExercise({ ...editingExercise, video_url: e.target.value })
                    }
                    placeholder="/videos/..."
                    className="w-full px-3 py-1.5 rounded-lg bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="btn-neon-primary flex-1 py-2 rounded-lg text-xs font-extrabold"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingExercise(null)}
                    className="px-3 py-2 rounded-lg bg-[#151F35] border border-[#34415E] text-xs text-[#AAB5CC]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#34415E] text-[#AAB5CC] uppercase text-[10px] bg-[#151F35]/80">
                  <tr>
                    <th className="px-4 py-3">Exercise</th>
                    <th className="px-4 py-3">Difficulty</th>
                    <th className="px-4 py-3">Cal/Min</th>
                    <th className="px-4 py-3">Video / Image Asset</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#34415E]/50 text-[#F8FAFC]">
                  {exerciseList.slice(0, 15).map((ex) => (
                    <tr key={ex.id} className="hover:bg-[#151F35]/60">
                      <td className="px-4 py-3 font-bold">{ex.name}</td>
                      <td className="px-4 py-3 capitalize text-[#AAB5CC]">{ex.difficulty}</td>
                      <td className="px-4 py-3 text-[#A3E635] font-bold">
                        {ex.calories_per_minute_est} kcal
                      </td>
                      <td className="px-4 py-3 text-[11px] text-[#06D6C7] truncate max-w-[200px]">
                        {ex.video_url || ex.image_url || `/videos/${ex.slug}.webm`}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingExercise(ex)}
                          className="text-[#06D6C7] hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExercise(ex)}
                          className="text-[#FF6685] hover:underline font-semibold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Supported Nutrition Records & AI Scanner Stats */}
          <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-[#F8FAFC] font-heading flex items-center gap-2">
                  <Apple className="w-5 h-5 text-[#A3E635]" />
                  Nutrition Database &amp; Food Scanner Usage ({stats.aiFoodScans} scans)
                </h2>
                <p className="text-xs text-[#AAB5CC]">
                  Add custom verified foods or review existing IFCT/USDA catalog items.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleAddCustomFood}
              className="p-4 rounded-2xl bg-[#101629]/85 border border-[#34415E] grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end"
            >
              <div className="col-span-2 space-y-1">
                <label className="text-[10px] text-[#AAB5CC]">Food Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Soya Chunks (Cooked)"
                  value={newFood.name}
                  onChange={(e) => setNewFood({ ...newFood, name: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#AAB5CC]">kcal/100g</label>
                <input
                  type="number"
                  value={newFood.calories_per_100g}
                  onChange={(e) =>
                    setNewFood({ ...newFood, calories_per_100g: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#AAB5CC]">Protein (g)</label>
                <input
                  type="number"
                  step="0.1"
                  value={newFood.protein_per_100g}
                  onChange={(e) =>
                    setNewFood({ ...newFood, protein_per_100g: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-[#AAB5CC]">Fat (g)</label>
                <input
                  type="number"
                  step="0.1"
                  value={newFood.fat_per_100g}
                  onChange={(e) =>
                    setNewFood({ ...newFood, fat_per_100g: Number(e.target.value) })
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                />
              </div>
              <button
                type="submit"
                className="btn-neon-primary py-2 px-3 rounded-lg text-xs font-extrabold"
              >
                + Add Food
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#34415E] text-[#AAB5CC] uppercase text-[10px] bg-[#151F35]/80">
                  <tr>
                    <th className="px-4 py-2.5">Food Item</th>
                    <th className="px-4 py-2.5">Calories</th>
                    <th className="px-4 py-2.5">Protein</th>
                    <th className="px-4 py-2.5">Carbs</th>
                    <th className="px-4 py-2.5">Fat</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#34415E]/50 text-[#F8FAFC]">
                  {foods.slice(0, 15).map((f) => (
                    <tr key={f.id} className="hover:bg-[#151F35]/60">
                      <td className="px-4 py-2.5 font-semibold">{f.name}</td>
                      <td className="px-4 py-2.5 text-[#A3E635] font-bold">
                        {f.calories_per_100g} kcal
                      </td>
                      <td className="px-4 py-2.5 text-[#06D6C7] font-bold">
                        {f.protein_per_100g} g
                      </td>
                      <td className="px-4 py-2.5 text-[#AAB5CC]">{f.carbs_per_100g} g</td>
                      <td className="px-4 py-2.5 text-[#FF6685] font-bold">{f.fat_per_100g} g</td>
                      <td className="px-4 py-2.5 text-right">
                        {f.isCustom ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomFood(f)}
                            className="text-[#FF6685] font-semibold hover:underline"
                          >
                            Delete
                          </button>
                        ) : (
                          <span className="text-[10px] text-[#AAB5CC]">Core Reference</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ADMIN SETTINGS */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Site & Notification Configuration */}
          {settings && (
            <form
              onSubmit={handleSaveSettings}
              className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4"
            >
              <h2 className="text-xl font-bold text-[#F8FAFC] font-heading">
                Website &amp; Notification Settings
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#AAB5CC]">Platform Name</label>
                  <input
                    type="text"
                    value={settings.site_name}
                    onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#AAB5CC]">
                    Default Calorie Goal (kcal)
                  </label>
                  <input
                    type="number"
                    min={800}
                    max={8000}
                    value={settings.default_daily_calorie_goal}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        default_daily_calorie_goal: Number(e.target.value) || 2000,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#AAB5CC]">
                  Website Announcement Banner
                </label>
                <input
                  type="text"
                  value={settings.maintenance_banner}
                  onChange={(e) =>
                    setSettings({ ...settings, maintenance_banner: e.target.value })
                  }
                  placeholder="Optional site notice for users..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                />
              </div>

              <div className="space-y-2 pt-1 text-xs">
                <label className="flex items-center gap-2.5 text-[#F8FAFC]">
                  <input
                    type="checkbox"
                    checked={settings.allow_public_signup}
                    onChange={(e) =>
                      setSettings({ ...settings, allow_public_signup: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#06D6C7]"
                  />
                  <span>Allow Public User Registrations</span>
                </label>
                <label className="flex items-center gap-2.5 text-[#F8FAFC]">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.notify_on_new_user)}
                    onChange={(e) =>
                      setSettings({ ...settings, notify_on_new_user: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#06D6C7]"
                  />
                  <span>Log Admin Alert on New Registrations</span>
                </label>
                <label className="flex items-center gap-2.5 text-[#F8FAFC]">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.notify_on_failed_login)}
                    onChange={(e) =>
                      setSettings({ ...settings, notify_on_failed_login: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#06D6C7]"
                  />
                  <span>Audit Alert on Failed Admin Login Attempts</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="btn-neon-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold"
              >
                {savingSettings ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Save Website Settings</span>
              </button>
            </form>
          )}

          {/* Admin Account, Password Change & Integration Health */}
          <div className="space-y-6">
            <form
              onSubmit={handleChangePassword}
              className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4"
            >
              <h2 className="text-xl font-bold text-[#F8FAFC] font-heading flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#06D6C7]" />
                Administrator Security
              </h2>
              <div className="p-3 rounded-xl bg-[#101629]/85 border border-[#34415E] text-xs text-[#AAB5CC]">
                Active Admin: <strong className="text-[#F8FAFC]">{adminEmail}</strong> • Role:{' '}
                <strong className="text-[#FF6685]">ADMIN</strong>
              </div>

              <div className="space-y-2.5">
                <input
                  type="password"
                  required
                  placeholder="Current Administrator Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="New Password (minimum 8 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-xs text-[#F8FAFC]"
                />
              </div>

              <button
                type="submit"
                disabled={changingPassword}
                className="btn-neon-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold"
              >
                {changingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Update Admin Password</span>
              </button>
            </form>

            {systemStatus && (
              <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-3">
                <h3 className="text-base font-extrabold text-[#F8FAFC] font-heading">
                  Application &amp; Integration Status
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {[
                    ['Supabase Database', systemStatus.supabaseConfigured],
                    ['Gemini AI Vision', systemStatus.geminiVisionConfigured],
                    ['USDA Custom Key', systemStatus.usdaCustomKeyConfigured],
                    ['Admin Env Credentials', systemStatus.adminEnvConfigured],
                    ['Session Signing Secret', systemStatus.sessionSecretConfigured],
                  ].map(([label, ok]) => (
                    <div
                      key={String(label)}
                      className="p-2.5 rounded-xl bg-[#101629]/85 border border-[#34415E] flex items-center justify-between"
                    >
                      <span className="text-[#AAB5CC]">{label}</span>
                      <span
                        className={`font-extrabold ${
                          ok ? 'text-[#A3E635]' : 'text-amber-300'
                        }`}
                      >
                        {ok ? 'Configured' : 'Fallback / Unset'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ADMIN ACTIVITY LOG */}
      {activeTab === 'audit' && <AdminActivityLogTab logs={auditLogs} />}

      {/* Add Exercise Modal */}
      <AddExerciseModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onExerciseAdded={() => {
          setStatusBanner({ type: 'ok', text: 'New exercise added to library.' });
          loadAnalyticsAndWorkspace();
        }}
      />

      {/* Destructive Action Confirmation Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="max-w-sm w-full rounded-3xl glass-panel border border-[#FF6685]/45 p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-[#F8FAFC] font-heading">
              {confirmModal.title}
            </h3>
            <p className="text-xs text-[#AAB5CC] leading-relaxed">{confirmModal.message}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-xs font-bold text-[#AAB5CC]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await fn();
                }}
                className="px-4 py-2 rounded-xl bg-[#FF6685] text-[#101629] text-xs font-extrabold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
