import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Playfair Display"', "Georgia", "serif"],
        sans: ['"Inter"', "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        // Premium Legal-Tech Palette (60-30-10 Rule)
        navy: "#0B1220",        // 60% Midnight navy main background
        "slate-blue": "#172338", // 30% Deep slate blue (sidebar, cards, panels)
        gold: "#C6A15B",        // 10% Champagne gold (primary actions, icons, highlights)
        ivory: "#F4F1E8",       // Soft ivory primary text
        "cool-grey": "#AAB4C5", // Cool grey secondary text
        slate: "#2B374A",       // Slate borders and dividers
        legal: {
          bg: "#0B1220",
          panel: "#172338",
          accent: "#C6A15B",
          text: "#F4F1E8",
          muted: "#AAB4C5",
          border: "#2B374A",
        },
      },
    },
  },
  plugins: [],
};
export default config;
