/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: 'oklch(0.6483 0.2810 259.2935)',
        secondary: 'oklch(0.5995 0.2498 260.0311)',
        accent: 'oklch(0.6887 0.2078 260.9633)',
        background: 'oklch(0.9791 0 0)',
        foreground: 'oklch(0.1367 0 0)',
        muted: 'oklch(0.9700 0 0)',
        mutedForeground: 'oklch(0.5560 0 0)',
        border: 'oklch(0.9200 0 0)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}