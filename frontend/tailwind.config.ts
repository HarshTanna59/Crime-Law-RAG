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
        // Required 4-color foundation from reference design
        cobalt: "#2454D6",   // Poolside Cobalt (primary actions, links, active states)
        coral: "#F28C83",    // Coral Blush (subtle highlights, decorative icons)
        porcelain: "#F4EBDD",// Warm Porcelain (headings, readable text)
        ink: "#171A26",      // Deep Ink (primary background, dark surfaces)
        law: {
          cobalt: "#2454D6",
          coral: "#F28C83",
          porcelain: "#F4EBDD",
          ink: "#171A26",
          surface: "#1F2333",
          border: "#2A2F45",
        },
      },
    },
  },
  plugins: [],
};
export default config;
