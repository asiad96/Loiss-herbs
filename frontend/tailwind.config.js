/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        sage: {
          50: "#f3f6f3",
          100: "#e2eae2",
          200: "#c6d5c7",
          300: "#a1b9a3",
          400: "#7c9a7e",
          500: "#5f7f62",
          600: "#4b664d",
          700: "#3d5340",
          800: "#334336",
          900: "#2c382e",
        },
        forest: "#3d5a40",
        cream: "#f7f3ec",
        soft: "#fdfaf5",
        warmbrown: "#6b4c2a",
        amber: {
          DEFAULT: "#c9963a",
          dark: "#a87d2a",
        },
      },
      fontFamily: {
        serif: ["'Cormorant Garamond'", "Georgia", "serif"],
        sans: ["'Inter'", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
