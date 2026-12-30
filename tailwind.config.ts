import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    screens: {
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px",
    },
    extend: {
      colors: {
        royal: {
          50: "#eef2ff",
          100: "#e0e7ff",
          200: "#c7d2fe",
          300: "#a5b4fc",
          400: "#818cf8",
          500: "#6366f1",
          600: "#4f46e5",
          700: "#4338ca",
          800: "#3730a3",
          900: "#312e81",
          950: "#1e1b4b",
        },
        gold: {
          50: "#fffbeb",
          100: "#fef3c7",
          200: "#fde68a",
          300: "#fcd34d",
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
          700: "#b45309",
          800: "#92400e",
          900: "#78350f",
        },
        ink: {
          50: "#f8fafc",
          100: "#f1f5f9",
          200: "#e2e8f0",
          300: "#cbd5e1",
          400: "#94a3b8",
          500: "#64748b",
          600: "#475569",
          700: "#334155",
          800: "#1e293b",
          900: "#0f172a",
          950: "#020617",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Noto Sans HK",
          "Noto Sans TC",
          "PingFang HK",
          "PingFang TC",
          "Microsoft JhengHei",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: {
        card: "0 14px 34px -24px rgba(30, 27, 75, 0.28), 0 1px 2px rgba(30, 27, 75, 0.05)",
        lift: "0 22px 48px -26px rgba(30, 27, 75, 0.35)",
        chip: "0 1px 2px rgba(15, 23, 42, 0.08)",
        gold: "0 12px 26px -16px rgba(217, 119, 6, 0.8)",
      },
      keyframes: {
        riseIn: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        popIn: {
          "0%": { opacity: "0", transform: "scale(0.95) translateY(4px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        urgentPulse: {
          "0%, 100%": { boxShadow: "0 0 0 1px rgba(217, 119, 6, 0.55), 0 12px 30px -18px rgba(217, 119, 6, 0.75)" },
          "50%": { boxShadow: "0 0 0 3px rgba(245, 158, 11, 0.35), 0 16px 34px -16px rgba(217, 119, 6, 0.9)" },
        },
        softBob: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-2px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        spinSlow: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
      animation: {
        riseIn: "riseIn 420ms cubic-bezier(0.2, 0, 0, 1) both",
        fadeIn: "fadeIn 240ms ease-out both",
        popIn: "popIn 240ms cubic-bezier(0.16, 1, 0.3, 1) both",
        urgentPulse: "urgentPulse 2.2s ease-in-out infinite",
        softBob: "softBob 3.2s ease-in-out infinite",
        shimmer: "shimmer 1.6s linear infinite",
        spinSlow: "spinSlow 1.1s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
