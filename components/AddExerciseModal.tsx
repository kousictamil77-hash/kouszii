'use client';

import React, { useState } from 'react';
import { Exercise, FitnessDifficulty, ExerciseCategory } from '@/lib/types';
import { X, Dumbbell, Plus, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { resolveExerciseVideoPaths } from '@/lib/exerciseVideos';

interface AddExerciseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExerciseAdded: (newExercise: Exercise) => void;
  categories?: ExerciseCategory[];
}

export function AddExerciseModal({
  isOpen,
  onClose,
  onExerciseAdded,
  categories = [],
}: AddExerciseModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<FitnessDifficulty>('beginner');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'c0000000-0000-0000-0000-000000000001');
  const [targetMuscles, setTargetMuscles] = useState('');
  const [caloriesPerMin, setCaloriesPerMin] = useState('7.0');
  const [recommendedSets, setRecommendedSets] = useState('3');
  const [recommendedReps, setRecommendedReps] = useState('12');
  const [videoUrl, setVideoUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [instructions, setInstructions] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Exercise name is required');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    const musclesArray = targetMuscles
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);

    const instructionsArray = instructions
      .split('\n')
      .map((i) => i.trim())
      .filter(Boolean);

    const cleanSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const defaultVideo = resolveExerciseVideoPaths(cleanSlug).primaryUrl;

    const newExercise: Exercise = {
      id: `custom-ex-${Date.now()}`,
      category_id: categoryId,
      name: name.trim(),
      slug: cleanSlug,
      description: description.trim() || 'Custom user created bodyweight exercise movement.',
      difficulty,
      target_muscles: musclesArray.length > 0 ? musclesArray : ['Full Body', 'Core'],
      met_multiplier: 5.5,
      recommended_reps: parseInt(recommendedReps) || 12,
      recommended_sets: parseInt(recommendedSets) || 3,
      recommended_duration_seconds: 45,
      instructions: instructionsArray.length > 0 ? instructionsArray : [
        'Get into starting posture with feet shoulder-width apart.',
        'Perform the motion with controlled tempo.',
        'Exhale on effort, brace core throughout.'
      ],
      form_tips: ['Keep core braced throughout the movement.'],
      calories_per_minute_est: parseFloat(caloriesPerMin) || 7.0,
      image_url: imageUrl.trim() || 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=800&auto=format&fit=crop&q=80',
      video_url: videoUrl.trim() || defaultVideo,
      sdg_alignment_note: 'Equipment-free community movement promoting daily activity (SDG 3.4).'
    };

    try {
      const res = await fetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newExercise),
      });

      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          onExerciseAdded(json.data);
          handleReset();
          onClose();
          return;
        }
      }
    } catch {
      // Fallback
    }

    // Save locally
    onExerciseAdded(newExercise);
    handleReset();
    onClose();
    setLoading(false);
  };

  const handleReset = () => {
    setName('');
    setDescription('');
    setTargetMuscles('');
    setVideoUrl('');
    setImageUrl('');
    setInstructions('');
    setErrorMsg(null);
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-fadeIn overflow-y-auto">
      <div 
        className="relative w-full max-w-lg rounded-3xl glass-modal border border-emerald-500/30 p-6 sm:p-8 shadow-2xl space-y-5 my-auto max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white font-heading">Add New Exercise</h3>
              <p className="text-xs text-slate-400">Add a custom movement to your library catalog</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Exercise Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Pistol Squats, Diamond Push-ups"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="c0000000-0000-0000-0000-000000000001">Upper Body</option>
                <option value="c0000000-0000-0000-0000-000000000002">Core</option>
                <option value="c0000000-0000-0000-0000-000000000003">Lower Body</option>
                <option value="c0000000-0000-0000-0000-000000000004">Cardio & HIIT</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as FitnessDifficulty)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Est. Cal/Min</label>
              <input
                type="number"
                step="0.1"
                value={caloriesPerMin}
                onChange={(e) => setCaloriesPerMin(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Rec. Sets</label>
              <input
                type="number"
                value={recommendedSets}
                onChange={(e) => setRecommendedSets(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Rec. Reps</label>
              <input
                type="number"
                value={recommendedReps}
                onChange={(e) => setRecommendedReps(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Target Muscles (Comma Separated)</label>
            <input
              type="text"
              value={targetMuscles}
              onChange={(e) => setTargetMuscles(e.target.value)}
              placeholder="e.g. Quads, Glutes, Core"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Video Demo URL (MP4 Link)</label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="/videos/bicep-curls.mp4 or https://.../demo.mp4"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Brief summary of the exercise..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Step-by-Step Instructions (1 per line)</label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={3}
              placeholder="Step 1: Start in position&#10;Step 2: Lower your body&#10;Step 3: Press up"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-neon-primary w-full py-3.5 rounded-2xl font-extrabold text-xs flex items-center justify-center gap-2"
          >
            {loading ? 'Creating Exercise...' : 'Add Exercise to Library'}
          </button>
        </form>
      </div>
    </div>
  );
}
