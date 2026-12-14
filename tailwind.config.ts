import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F4EEE2",
        sheet: "#FFFCF5",
        ink: "#2B2620",
        "ink-soft": "#6B5F51",
        "ink-faint": "#A2937C",
        rule: "#E7DCC7",
        edge: "#DCCFB4",
        vermilion: "#BE3A24",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Songti SC", "Noto Serif CJK SC", "SimSun", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        sheet: "0 1px 2px rgba(43,38,32,0.05), 0 18px 40px -24px rgba(43,38,32,0.25)",
        lift: "0 2px 4px rgba(43,38,32,0.06), 0 24px 48px -28px rgba(43,38,32,0.28)",
      },
    },
  },
  plugins: [],
};

export default config;
