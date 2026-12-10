'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { StatWidget } from '@/components/Admin/StatWidget';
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
} from 'lucide-react';
import { INITIAL_EXERCISES } from '@/lib/mockData';
import { Exercise, SiteSettings, UserRole } from '@/lib/types';
import { AddExerciseModal } from '@/components/AddExerciseModal';

interface ManagedUserRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  active: boolean;
  created_at: string;
  updated_at: string;
}

interface NutritionRefRow {
  name: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  category?: string;
}

interface AdminDashboardClientProps {
  adminEmail: string;
  adminName: string;
}

type AdminTab = 'overview' | 'users' | 'nutrition' | 'settings';

export function AdminDashboardClient({ adminEmail, adminName }: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [exerciseList, setExerciseList] = useState<Exercise[]>(INITIAL_EXERCISES);
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);

  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    adminAccounts: 1,
    totalExercises: INITIAL_EXERCISES.length,
    referenceFoods: 0,
  });

  const [users, setUsers] = useState<ManagedUserRow[]>([]);
  const [foods, setFoods] = useState<NutritionRefRow[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const loadAdminWorkspace = useCallback(async () => {
    setLoadingData(true);
    try {
      const [ovRes, usersRes, nutRes, setRes] = await Promise.all([
        fetch('/api/admin/overview', { cache: 'no-store' }),
        fetch('/api/admin/users', { cache: 'no-store' }),
        fetch('/api/admin/nutrition', { cache: 'no-store' }),
        fetch('/api/admin/settings', { cache: 'no-store' }),
      ]);

      if (ovRes.status === 401 || ovRes.status === 403) {
        router.replace('/admin/login');
        return;
      }

      const [ovData, usersData, nutData, setData] = await Promise.all([
        ovRes.json(),
        usersRes.json(),
        nutRes.json(),
        setRes.json(),
      ]);

      if (ovData?.success && ovData.stats) {
        setStats(ovData.stats);
      }
      if (usersData?.success && Array.isArray(usersData.users)) {
        setUsers(usersData.users);
      }
      if (nutData?.success && Array.isArray(nutData.foods)) {
        setFoods(nutData.foods);
      }
      if (setData?.success && setData.settings) {
        setSettings(setData.settings);
      }
    } catch {
      setStatusBanner({ type: 'err', text: 'Failed to load live administrative data.' });
    } finally {
      setLoadingData(false);
    }
  }, [router]);

  useEffect(() => {
    loadAdminWorkspace();
  }, [loadAdminWorkspace]);

  const handleExerciseAdded = (newEx: Exercise) => {
    setExerciseList((prev) => [newEx, ...prev]);
    setStats((prev) => ({ ...prev, totalExercises: prev.totalExercises + 1 }));
  };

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
    setUsers((prev) => prev.map((row) => (row.id === u.id ? data.user : row)));
    setStatusBanner({
      type: 'ok',
      text: `Updated account status for ${u.email}.`,
    });
  };

  const handleDeleteUser = async (u: ManagedUserRow) => {
    setStatusBanner(null);
    const res = await fetch(`/api/admin/users/${encodeURIComponent(u.id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setStatusBanner({ type: 'err', text: data.error || 'Could not delete user.' });
      return;
    }
    setUsers((prev) => prev.filter((row) => row.id !== u.id));
    setStats((prev) => ({ ...prev, totalUsers: Math.max(0, prev.totalUsers - 1) }));
    setStatusBanner({ type: 'ok', text: `Deleted user ${u.email}.` });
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
        setStatusBanner({ type: 'ok', text: 'Website settings saved securely.' });
      }
    } finally {
      setSavingSettings(false);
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6685]/15 border border-[#FF6685]/45 text-[#FF6685] text-xs font-extrabold uppercase tracking-wider mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ADMIN • Verified Control Panel</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] font-heading">
            Administrator Dashboard
          </h1>
          <p className="text-[#AAB5CC] text-sm mt-1">
            Signed in as <span className="text-[#06D6C7] font-semibold">{adminName}</span> (
            {adminEmail})
          </p>
        </div>

        <button
          onClick={handleAdminLogout}
          disabled={loggingOut}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6685]/15 hover:bg-[#FF6685]/25 border border-[#FF6685]/40 text-[#FF6685] text-xs font-extrabold transition-all self-start md:self-auto"
        >
          {loggingOut ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LogOut className="w-4 h-4" />
          )}
          <span>Admin Logout</span>
        </button>
      </div>

      {/* KPI Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatWidget
          title="Registered Accounts"
          value={stats.totalUsers}
          subtitle={`${stats.activeUsers} active accounts`}
          icon={Users}
          color="cyan"
        />
        <StatWidget
          title="Admin Accounts"
          value={stats.adminAccounts}
          subtitle="Server-verified admins"
          icon={ShieldCheck}
          color="violet"
        />
        <StatWidget
          title="Verified Foods"
          value={stats.referenceFoods}
          subtitle="AI Food Scanner reference items"
          icon={Activity}
          color="amber"
        />
        <StatWidget
          title="Active Exercises"
          value={exerciseList.length}
          subtitle="In the exercise library"
          icon={Dumbbell}
          color="emerald"
        />
      </div>

      {statusBanner && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold border ${
            statusBanner.type === 'ok'
              ? 'bg-[#A3E635]/15 border-[#A3E635]/40 text-[#A3E635]'
              : 'bg-[#FF6685]/15 border-[#FF6685]/40 text-[#FF6685]'
          }`}
        >
          {statusBanner.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#34415E]/70 pb-3">
        {[
          { id: 'overview' as const, label: 'Exercise Library', icon: Dumbbell },
          { id: 'users' as const, label: `Users (${users.length})`, icon: Users },
          { id: 'nutrition' as const, label: `Nutrition Data (${foods.length})`, icon: Apple },
          { id: 'settings' as const, label: 'Website Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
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

      {loadingData && (
        <div className="flex items-center gap-2 text-xs text-[#AAB5CC]">
          <Loader2 className="w-4 h-4 animate-spin text-[#06D6C7]" />
          <span>Syncing live server records...</span>
        </div>
      )}

      {/* TAB 1: Exercises */}
      {activeTab === 'overview' && (
        <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#F8FAFC] font-heading">Exercise Library</h2>
            <button
              onClick={() => setAddModalOpen(true)}
              className="btn-neon-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Add Exercise</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#34415E] text-[#AAB5CC] uppercase text-[10px] tracking-wider font-semibold bg-[#151F35]/80">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Difficulty</th>
                  <th className="px-4 py-3">Calories/Min</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34415E]/50 text-[#F8FAFC]">
                {exerciseList.slice(0, 15).map((ex) => (
                  <tr key={ex.id} className="hover:bg-[#151F35]/60 transition-colors">
                    <td className="px-4 py-3 font-semibold text-[#F8FAFC]">{ex.name}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#151F35] text-[#06D6C7] border border-[#34415E]">
                        {ex.category_id}
                      </span>
                    </td>
                    <td className="px-4 py-3 capitalize text-[#AAB5CC]">{ex.difficulty}</td>
                    <td className="px-4 py-3 text-[#A3E635] font-bold">
                      {ex.calories_per_minute_est} kcal
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() =>
                          setExerciseList((prev) => prev.filter((item) => item.id !== ex.id))
                        }
                        className="text-[#FF6685] hover:opacity-80 font-semibold"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Users */}
      {activeTab === 'users' && (
        <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[#F8FAFC] font-heading">User Management</h2>
            <p className="text-xs text-[#AAB5CC] mt-0.5">
              All public accounts default to the <code className="text-[#06D6C7]">user</code> role.
              Role promotion is disabled to protect system integrity.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#34415E] text-[#AAB5CC] uppercase text-[10px] tracking-wider font-semibold bg-[#151F35]/80">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34415E]/50 text-[#F8FAFC]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#151F35]/60 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#F8FAFC]">{u.full_name}</div>
                      <div className="text-[11px] text-[#AAB5CC]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          u.role === 'admin'
                            ? 'bg-[#FF6685]/20 text-[#FF6685] border border-[#FF6685]/40'
                            : 'bg-[#06D6C7]/15 text-[#06D6C7] border border-[#06D6C7]/35'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-bold ${
                          u.active ? 'text-[#A3E635]' : 'text-[#FF6685]'
                        }`}
                      >
                        {u.active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.role === 'admin' ? (
                        <span className="text-[11px] text-[#AAB5CC] italic">Protected</span>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => handleToggleUserActive(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#151F35] border border-[#34415E] text-[11px] font-bold text-[#06D6C7] hover:border-[#06D6C7]/50"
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
                            onClick={() => handleDeleteUser(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF6685]/15 border border-[#FF6685]/35 text-[11px] font-bold text-[#FF6685] hover:bg-[#FF6685]/25"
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
        </div>
      )}

      {/* TAB 3: Food & Nutrition Data */}
      {activeTab === 'nutrition' && (
        <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[#F8FAFC] font-heading">
              Verified Nutrition Dataset
            </h2>
            <p className="text-xs text-[#AAB5CC] mt-0.5">
              Curated reference values per 100g backing AI Food Scanner nutrition lookups.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#34415E] text-[#AAB5CC] uppercase text-[10px] tracking-wider font-semibold bg-[#151F35]/80">
                <tr>
                  <th className="px-4 py-3">Food Item</th>
                  <th className="px-4 py-3">Calories</th>
                  <th className="px-4 py-3">Protein</th>
                  <th className="px-4 py-3">Carbs</th>
                  <th className="px-4 py-3">Fat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34415E]/50 text-[#F8FAFC]">
                {foods.slice(0, 20).map((f) => (
                  <tr key={f.name} className="hover:bg-[#151F35]/60">
                    <td className="px-4 py-2.5 font-semibold capitalize">{f.name}</td>
                    <td className="px-4 py-2.5 text-[#A3E635] font-bold">
                      {f.calories_per_100g} kcal
                    </td>
                    <td className="px-4 py-2.5 text-[#06D6C7] font-bold">
                      {f.protein_per_100g} g
                    </td>
                    <td className="px-4 py-2.5 text-[#AAB5CC]">{f.carbs_per_100g} g</td>
                    <td className="px-4 py-2.5 text-[#AAB5CC]">{f.fat_per_100g} g</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Website Settings */}
      {activeTab === 'settings' && settings && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-5 max-w-2xl"
        >
          <h2 className="text-xl font-bold text-[#F8FAFC] font-heading">Website Settings</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#AAB5CC]">Platform Name</label>
              <input
                type="text"
                value={settings.site_name}
                onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#AAB5CC]">
                Default Daily Calorie Goal (kcal)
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
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#AAB5CC]">
                Default Daily Protein Goal (g)
              </label>
              <input
                type="number"
                min={20}
                max={400}
                value={settings.default_daily_protein_goal}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    default_daily_protein_goal: Number(e.target.value) || 120,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              />
            </div>

            <div className="flex items-center gap-3 pt-5">
              <input
                id="allowPublicSignup"
                type="checkbox"
                checked={settings.allow_public_signup}
                onChange={(e) =>
                  setSettings({ ...settings, allow_public_signup: e.target.checked })
                }
                className="w-4 h-4 accent-[#06D6C7]"
              />
              <label htmlFor="allowPublicSignup" className="text-xs font-semibold text-[#F8FAFC]">
                Allow Public User Registration
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-[#AAB5CC]">
              Announcement / Maintenance Banner
            </label>
            <input
              type="text"
              value={settings.maintenance_banner}
              onChange={(e) => setSettings({ ...settings, maintenance_banner: e.target.value })}
              placeholder="Optional site-wide notice..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
            />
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
            <span>Save Settings</span>
          </button>
        </form>
      )}

      {/* Add Exercise Modal */}
      <AddExerciseModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onExerciseAdded={handleExerciseAdded}
      />
    </div>
  );
}
