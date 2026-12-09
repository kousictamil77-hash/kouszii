import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        sdg: {
          50: "#ecfdf5",
          100: "#d1fae5",
          200: "#a7f3d0",
          300: "#6ee7b7",
          400: "#06D6C7",
          500: "#06D6C7",
          600: "#0891B2",
          700: "#0E7490",
          800: "#155E75",
          900: "#164E63",
          950: "#083344",
        },
        neon: {
          purple: "#8B5CF6",
          cyan: "#06D6C7",
          lime: "#A3E635",
          coral: "#FF6685",
        },
        brand: {
          cyan: "#06D6C7",
          violet: "#8B5CF6",
          lime: "#A3E635",
          coral: "#FF6685",
          orange: "#f97316",
          rose: "#FF6685",
        },
        dark: {
          bg: "#101629",
          surface: "#151F35",
          card: "#202D49",
          border: "#34415E",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "sans-serif"],
        heading: ["var(--font-heading)", "Plus Jakarta Sans", "sans-serif"],
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "glow-pulse": "glowPulse 3s ease-in-out infinite",
        float: "float 6s ease-in-out infinite",
        "timer-ring": "timerRing 1s linear infinite",
        fadeIn: "fadeIn 0.35s ease-out forwards",
        fadeInUp: "fadeInUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards",
      },
      keyframes: {
        glowPulse: {
          "0%, 100%": { opacity: "0.45", transform: "scale(1)" },
          "50%": { opacity: "0.85", transform: "scale(1.04)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      boxShadow: {
        "glow-emerald": "0 0 26px -4px rgba(6, 214, 199, 0.48)",
        "glow-cyan": "0 0 26px -4px rgba(6, 214, 199, 0.52)",
        "glow-purple": "0 0 26px -4px rgba(139, 92, 246, 0.52)",
        "glow-neon": "0 8px 30px -6px rgba(6, 214, 199, 0.42), 0 4px 20px -6px rgba(139, 92, 246, 0.45)",
        glass: "0 14px 38px -10px rgba(4, 8, 20, 0.6)",
      },
    },
  },
  plugins: [],
};
export default config;
