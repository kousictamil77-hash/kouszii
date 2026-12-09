'use client';

import React, { useState } from 'react';
import { Exercise } from '@/lib/types';
import { Flame, Play, Info, Repeat, Dumbbell } from 'lucide-react';
import WorkoutMedia from './WorkoutMedia';

interface ExerciseCardProps {
  exercise: Exercise;
  onSelectDetails: (exercise: Exercise) => void;
  onStartWorkout: (exercise: Exercise) => void;
}

export function ExerciseCard({
  exercise,
  onSelectDetails,
  onStartWorkout,
}: ExerciseCardProps) {
  const difficultyColors = {
    beginner: 'bg-[#A3E635]/20 text-[#A3E635] border-[#A3E635]/45',
    intermediate: 'bg-[#06D6C7]/20 text-[#06D6C7] border-[#06D6C7]/45',
    advanced: 'bg-[#FF6685]/20 text-[#FF6685] border-[#FF6685]/45',
  };

  return (
    <div className="group rounded-3xl glass-panel glass-panel-hover overflow-hidden border border-[#34415E] flex flex-col justify-between relative">
      
      <div>
        {/* Workout Video / Image Banner */}
        <div className="relative w-full h-48 sm:h-52 overflow-hidden bg-[#101629]">
          <WorkoutMedia
            videoUrl={exercise.video_url}
            imageUrl={exercise.image_url}
            slug={exercise.slug}
            alt={exercise.name}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 brightness-95 group-hover:brightness-105"
          />

          {/* Gradient Overlay */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101629] via-[#101629]/30 to-transparent" />

          {/* Top Floating Badges */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider backdrop-blur-md border ${
                difficultyColors[exercise.difficulty] || difficultyColors.beginner
              }`}
            >
              {exercise.difficulty}
            </span>

            <div className="flex items-center gap-1.5 text-[#F8FAFC] text-xs bg-[#151F35]/90 backdrop-blur-md px-3 py-1 rounded-full border border-[#FF6685]/40 shadow-md">
              <Flame className="w-3.5 h-3.5 text-[#FF6685] fill-[#FF6685]" />
              <span className="font-extrabold text-[#F8FAFC]">~{exercise.calories_per_minute_est}</span>
              <span className="text-[10px] text-[#AAB5CC] font-semibold">cal/m</span>
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-5 pt-3.5 space-y-3">
          <h3 className="text-lg font-extrabold text-[#F8FAFC] font-heading group-hover:text-[#06D6C7] transition-colors tracking-tight">
            {exercise.name}
          </h3>

          <p className="text-[#AAB5CC] text-xs sm:text-sm line-clamp-2 leading-relaxed">
            {exercise.description}
          </p>

          {/* Target Muscles Pills */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {exercise.target_muscles.slice(0, 3).map((muscle, idx) => (
              <span
                key={idx}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#06D6C7]/12 to-[#8B5CF6]/15 text-[#06D6C7] border border-[#06D6C7]/30 font-semibold"
              >
                {muscle}
              </span>
            ))}
            {exercise.target_muscles.length > 3 && (
              <span className="text-[10px] px-2 py-1 rounded-lg bg-[#151F35] text-[#AAB5CC] border border-[#34415E] font-medium">
                +{exercise.target_muscles.length - 3}
              </span>
            )}
          </div>

          {/* Suggested Cadence */}
          <div className="pt-3 border-t border-[#34415E]/80 flex items-center justify-between text-xs text-[#AAB5CC]">
            <div className="flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5 text-[#8B5CF6]" />
              <span>Target: <strong className="text-[#F8FAFC] font-bold">{exercise.recommended_sets} sets × {exercise.recommended_reps} reps</strong></span>
            </div>
            <span className="text-[#A3E635] font-bold bg-[#A3E635]/12 px-2.5 py-0.5 rounded-full border border-[#A3E635]/30">{exercise.recommended_duration_seconds}s rest</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="p-5 pt-0 flex items-center gap-2.5">
        <button
          onClick={() => onSelectDetails(exercise)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#151F35] hover:bg-[#202D49] text-[#F8FAFC] text-xs font-bold border border-[#34415E] hover:border-[#06D6C7]/50 transition-all"
        >
          <Info className="w-3.5 h-3.5 text-[#06D6C7]" />
          Instructions
        </button>

        <button
          onClick={() => onStartWorkout(exercise)}
          className="btn-neon-primary flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-extrabold"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          Start
        </button>
      </div>
    </div>
  );
}
