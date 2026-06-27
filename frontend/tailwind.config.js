/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        pm: {
          orange: "#FF6C37",
          orangeDark: "#E85A2A",
          bg: "#1E1E1E",
          panel: "#262626",
          panel2: "#2D2D2D",
          border: "#3A3A3A",
          text: "#ECECEC",
          textDim: "#A0A0A0",
          get: "#0F9D58",
          post: "#F5A623",
          put: "#3B82F6",
          patch: "#8B5CF6",
          del: "#EF4444",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Menlo", "monospace"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
