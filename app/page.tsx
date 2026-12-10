import React from 'react';
import { HomeShowcase } from '@/components/HomeShowcase';

export const metadata = {
  title: 'FitPulse – Build Your Strength. Track Your Progress. Stay Hard.',
  description:
    'FitPulse black-and-white performance platform for strength training, bodyweight workouts, MET telemetry, and AI food nutrition scanning.',
};

export default function HomePage() {
  return <HomeShowcase />;
}
