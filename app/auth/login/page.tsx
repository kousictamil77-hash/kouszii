import React from 'react';
import { AuthForm } from '@/components/AuthForm';
import Lightfall from '@/components/Lightfall';

export const metadata = {
  title: 'Sign In | FitPulse SDG 3 Smart Fitness',
};

export default function LoginPage() {
  return (
    <div className="relative min-h-[85vh] flex items-center justify-center px-4 py-12 overflow-hidden">
      {/* Lightfall WebGL Background Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-60 z-0">
        <Lightfall
          colors={['#06D6C7', '#8B5CF6', '#3B82F6', '#A3E635']}
          backgroundColor="#101629"
          speed={0.8}
          streakCount={6}
          streakWidth={1.2}
          streakLength={1}
          glow={1}
          density={0.8}
          twinkle={1}
          zoom={2.2}
          backgroundGlow={0.6}
          opacity={0.85}
          mouseInteraction={true}
          mouseStrength={0.8}
          mouseRadius={0.8}
        />
      </div>

      <div className="relative z-10 w-full flex justify-center">
        <AuthForm mode="login" />
      </div>
    </div>
  );
}
