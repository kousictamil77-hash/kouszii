'use client';

import React, { useState, useEffect } from 'react';
import { Exercise, ExerciseCategory } from '@/lib/types';
import { INITIAL_CATEGORIES, INITIAL_EXERCISES } from '@/lib/mockData';
import { ExerciseCard } from '@/components/ExerciseCard';
import { ExerciseDetailModal } from '@/components/ExerciseDetailModal';
import { ActiveWorkoutSession } from '@/components/ActiveWorkoutSession';
import { AddExerciseModal } from '@/components/AddExerciseModal';
import { 
  Search, 
  Filter, 
  Dumbbell, 
  Shield, 
  Footprints, 
  Flame, 
  Sparkles, 
  RotateCcw,
  Plus
} from 'lucide-react';

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>(INITIAL_EXERCISES);
  const [categories, setCategories] = useState<ExerciseCategory[]>(INITIAL_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  // Modals
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false);
  const [activeSessionExercise, setActiveSessionExercise] = useState<Exercise | null>(null);
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);

  // Fetch exercises and categories from API with fallback
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [catRes, exRes] = await Promise.all([
          fetch('/api/categories'),
          fetch(`/api/exercises?category=${selectedCategory}&difficulty=${selectedDifficulty}&q=${encodeURIComponent(searchQuery)}`),
        ]);

        if (catRes.ok) {
          const catJson = await catRes.json();
          if (catJson.data) setCategories(catJson.data);
        }

        if (exRes.ok) {
          const exJson = await exRes.json();
          if (exJson.data) setExercises(exJson.data);
        }
      } catch {
        // Fallback filtering
        let filtered = [...INITIAL_EXERCISES];
        if (selectedCategory !== 'all') {
          filtered = filtered.filter((e) => e.category_id === selectedCategory);
        }
        if (selectedDifficulty !== 'all') {
          filtered = filtered.filter((e) => e.difficulty === selectedDifficulty);
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          filtered = filtered.filter(
            (e) =>
              e.name.toLowerCase().includes(q) ||
              e.description.toLowerCase().includes(q) ||
              e.target_muscles.some((m) => m.toLowerCase().includes(q))
          );
        }
        setExercises(filtered);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [selectedCategory, selectedDifficulty, searchQuery]);

  const handleOpenDetails = (exercise: Exercise) => {
    setSelectedExercise(exercise);
    setDetailModalOpen(true);
  };

  const handleStartWorkout = (exercise: Exercise) => {
    setActiveSessionExercise(exercise);
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedDifficulty('all');
    setSearchQuery('');
  };

  const categoryIcons: Record<string, any> = {
    'upper-body': Dumbbell,
    'core': Shield,
    'lower-body': Footprints,
    'cardio': Flame,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#06D6C7]/15 to-[#8B5CF6]/20 border border-[#06D6C7]/40 text-[#06D6C7] text-xs font-bold">
            <Dumbbell className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>Equipment-Free Calisthenics Index</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] font-heading">
            Exercise Directory
          </h1>

          <p className="text-[#AAB5CC] text-sm max-w-2xl">
            Browse our curated catalog of bodyweight movements with interactive video demonstrations. Filter by muscle group, difficulty, or search specific techniques.
          </p>
        </div>

        <button
          onClick={() => setAddModalOpen(true)}
          className="btn-neon-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>Add Custom Exercise</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="space-y-4 rounded-3xl glass-panel border border-[#34415E] p-5 sm:p-6">
        {/* Search row */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#AAB5CC] absolute left-4 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exercises by name, muscle (e.g. Quads, Triceps, Abs)..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs sm:text-sm focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-3 text-xs text-[#AAB5CC] hover:text-[#F8FAFC]"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
              selectedCategory === 'all'
                ? 'btn-neon-primary border-transparent'
                : 'bg-[#151F35] text-[#AAB5CC] border-[#34415E] hover:text-[#F8FAFC] hover:border-[#06D6C7]/50'
            }`}
          >
            All Categories ({INITIAL_EXERCISES.length})
          </button>

          {categories.map((cat) => {
            const Icon = categoryIcons[cat.slug] || Sparkles;
            const isSelected = selectedCategory === cat.id || selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                  isSelected
                    ? 'btn-neon-primary border-transparent'
                    : 'bg-[#151F35] text-[#AAB5CC] border-[#34415E] hover:text-[#F8FAFC] hover:border-[#06D6C7]/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Difficulty Sub-Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#34415E]/80 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[#AAB5CC] font-semibold">Difficulty:</span>
            {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((diff) => (
              <button
                key={diff}
                onClick={() => setSelectedDifficulty(diff)}
                className={`px-3 py-1 rounded-lg font-semibold capitalize transition-colors ${
                  selectedDifficulty === diff
                    ? 'bg-[#8B5CF6]/25 text-[#F8FAFC] border border-[#8B5CF6]/50 font-bold'
                    : 'text-[#AAB5CC] hover:text-[#F8FAFC]'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          {(selectedCategory !== 'all' || selectedDifficulty !== 'all' || searchQuery) && (
            <button
              onClick={resetFilters}
              className="flex items-center gap-1 text-[#AAB5CC] hover:text-[#06D6C7] transition-colors text-xs font-semibold"
            >
              <RotateCcw className="w-3 h-3" /> Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Exercises Results Grid */}
      {exercises.length === 0 ? (
        <div className="rounded-3xl glass-panel border border-slate-800 p-12 text-center space-y-3">
          <Dumbbell className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-white">No exercises match your filter</h3>
          <p className="text-xs text-slate-400">
            Try adjusting your search keyword or switching category tabs.
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 rounded-xl bg-emerald-500 text-dark-bg text-xs font-bold shadow-glow-emerald"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {exercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              onSelectDetails={handleOpenDetails}
              onStartWorkout={handleStartWorkout}
            />
          ))}
        </div>
      )}



      {/* Modals */}
      <AddExerciseModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        categories={categories}
        onExerciseAdded={(newEx) => {
          setExercises((prev) => [newEx, ...prev]);
        }}
      />

      <ExerciseDetailModal
        exercise={selectedExercise}
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        onStartWorkout={handleStartWorkout}
      />

      {activeSessionExercise && (
        <ActiveWorkoutSession
          exercise={activeSessionExercise}
          onClose={() => setActiveSessionExercise(null)}
          onWorkoutSaved={() => {
            setActiveSessionExercise(null);
          }}
        />
      )}
    </div>
  );
}
