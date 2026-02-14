import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "#1E1E1E",
        accent: "#FF7A00"
      }
    }
  },
  plugins: []
};

export default config;
