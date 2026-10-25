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
        // Strict Black & Red 60-30-10 Legal Palette
        black: "#000000",        // 60% Main background
        "dark-red": "#830000",   // 30% Sidebar, navigation, panels, cards
        "bright-red": "#FF0000", // 10% Primary buttons, active states, highlights
        white: "#FFFFFF",        // Text and readability
        law: {
          bg: "#000000",         // 60% Background
          darkRed: "#830000",    // 30% Dark Red panels
          brightRed: "#FF0000",  // 10% Bright Red highlights
          text: "#FFFFFF",       // White text
          border: "#830000",     // Border
          card: "#830000",       // Cards
        },
      },
    },
  },
  plugins: [],
};
export default config;
