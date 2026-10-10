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
        // Required exact palette
        law: {
          bg: "#FFFDE1",      // Main background
          yellow: "#FBE580",  // Soft yellow
          green: "#93BD57",   // Sage green
          red: "#980404",     // Deep red
          text: "#171717",    // Main text
          border: "#E7E2BF",  // Subtle border
          surface: "#FCFAF0", // Soft surface
          muted: "#4A4A4A",   // Secondary text
        },
      },
    },
  },
  plugins: [],
};
export default config;
