'use client';

import React, { useState, useEffect } from 'react';
import { StatWidget } from '@/components/Admin/StatWidget';
import { Users, Activity, Flame, Dumbbell, ShieldAlert, Plus } from 'lucide-react';
import { INITIAL_EXERCISES } from '@/lib/mockData';
import { Exercise } from '@/lib/types';
import { AddExerciseModal } from '@/components/AddExerciseModal';

export default function AdminDashboardPage() {
  const [exerciseList, setExerciseList] = useState<Exercise[]>(INITIAL_EXERCISES);
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalWorkouts: 0,
    totalCalories: 0,
    activeExercises: INITIAL_EXERCISES.length,
  });

  useEffect(() => {
    setStats({
      totalUsers: 124,
      totalWorkouts: 1485,
      totalCalories: 342000,
      activeExercises: exerciseList.length,
    });
  }, [exerciseList]);

  const handleExerciseAdded = (newEx: Exercise) => {
    setExerciseList((prev) => [newEx, ...prev]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF6685]/15 border border-[#FF6685]/40 text-[#FF6685] text-xs font-bold mb-2">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Admin Control Panel</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] font-heading">
            System Overview
          </h1>
          <p className="text-[#AAB5CC] text-sm mt-1">
            Monitor platform performance and manage workout library.
          </p>
        </div>
      </div>

      {/* KPI Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatWidget
          title="Total Users"
          value={stats.totalUsers.toLocaleString()}
          subtitle="Registered athletes"
          icon={Users}
          color="cyan"
        />
        <StatWidget
          title="Total Workouts"
          value={stats.totalWorkouts.toLocaleString()}
          subtitle="Sessions completed"
          icon={Activity}
          color="violet"
        />
        <StatWidget
          title="Calories Burned"
          value={`${(stats.totalCalories / 1000).toFixed(1)}k kcal`}
          subtitle="Platform total"
          icon={Flame}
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

      {/* Exercise Library Management */}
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
              {exerciseList.slice(0, 12).map((ex) => (
                <tr key={ex.id} className="hover:bg-[#151F35]/60 transition-colors">
                  <td className="px-4 py-3 font-semibold text-[#F8FAFC]">{ex.name}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#151F35] text-[#06D6C7] border border-[#34415E]">
                      {ex.category_id}
                    </span>
                  </td>
                  <td className="px-4 py-3 capitalize text-[#AAB5CC]">{ex.difficulty}</td>
                  <td className="px-4 py-3 text-[#A3E635] font-bold">{ex.calories_per_minute_est} kcal</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button className="text-[#06D6C7] hover:text-[#8B5CF6] font-semibold transition-colors">Edit</button>
                    <button
                      onClick={() => setExerciseList((prev) => prev.filter((item) => item.id !== ex.id))}
                      className="text-[#FF6685] hover:opacity-80 font-semibold"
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

      {/* Add Exercise Modal */}
      <AddExerciseModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onExerciseAdded={handleExerciseAdded}
      />
    </div>
  );
}
