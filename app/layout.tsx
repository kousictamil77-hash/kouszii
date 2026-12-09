import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import PixelSnow from '@/components/PixelSnow';
import Lightfall from '@/components/Lightfall';
import GlowCursor from '@/components/GlowCursor';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'FitPulse – Smart Fitness & AI Nutrition Platform',
  description:
    'A modern neon fitness management system with equipment-free calisthenics, interactive exercise demonstrations, MET calorie telemetry, and AI Food Scanner nutrition analytics.',
  keywords: [
    'FitPulse',
    'FitPlanner',
    'Home Workout',
    'AI Food Scanner',
    'Nutrition Analyzer',
    'Calisthenics',
    'Fitness Tracker',
    'MET Calories',
  ],
  authors: [{ name: 'FitPulse Team' }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body className="min-h-screen bg-[#101629] text-[#F8FAFC] flex flex-col antialiased selection:bg-[#06D6C7] selection:text-[#101629] relative">
        {/* Abstract Fitness Grid Pattern */}
        <div className="fixed inset-0 pointer-events-none z-0 neon-grid-pattern opacity-60" />

        {/* Subtle Animated Purple & Cyan Ambient Neon Lighting */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div className="absolute -top-36 -left-28 w-[520px] h-[520px] rounded-full bg-[#8B5CF6]/18 blur-[130px] animate-ambient-slow" />
          <div
            className="absolute top-1/4 -right-32 w-[540px] h-[540px] rounded-full bg-[#06D6C7]/14 blur-[135px] animate-ambient-slow"
            style={{ animationDelay: '-5s' }}
          />
          <div
            className="absolute -bottom-40 left-1/3 w-[480px] h-[480px] rounded-full bg-[#3B82F6]/12 blur-[140px] animate-ambient-slow"
            style={{ animationDelay: '-9s' }}
          />
        </div>

        {/* Global Ambient Lightfall WebGL Layer */}
        <div className="fixed inset-0 pointer-events-none z-0 opacity-35">
          <Lightfall
            colors={['#06D6C7', '#8B5CF6', '#3B82F6', '#A3E635']}
            backgroundColor="#101629"
            speed={0.55}
            streakCount={5}
            streakWidth={1.1}
            streakLength={1}
            glow={0.95}
            density={0.65}
            twinkle={1}
            zoom={2.2}
            backgroundGlow={0.35}
            opacity={0.7}
            mouseInteraction={true}
            mouseStrength={0.65}
            mouseRadius={0.7}
          />
        </div>

        {/* Lightweight Glowing Particle Layer */}
        <div className="fixed inset-0 pointer-events-none z-0 opacity-18">
          <PixelSnow
            color="#06D6C7"
            flakeSize={0.011}
            minFlakeSize={1.2}
            pixelResolution={180}
            speed={0.8}
            density={0.18}
            direction={125}
            brightness={1.0}
            variant="square"
          />
        </div>

        {/* Interactive GlowCursor Layer */}
        <div className="fixed inset-0 pointer-events-none z-50">
          <GlowCursor
            color="#06D6C7"
            secondaryColor="#8B5CF6"
            trailLength={36}
            trailWidth={7}
            trailTaper={0.8}
            followSpeed={0.18}
            glowIntensity={1.7}
            glowSpread={1.15}
            hotspot={0.65}
            brightness={1.2}
            opacity={0.9}
            pulseSpeed={1.1}
            noiseStrength={0.03}
            idleFade
            idleTimeout={700}
            fadeDuration={900}
            blendMode="screen"
          />
        </div>

        <div className="relative z-10 flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-1 w-full animate-fadeIn">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
