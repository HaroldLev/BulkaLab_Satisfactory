/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        satisfied: {
          orange: '#ff9f43',
          orangeLight: '#ffc47d',
          dark: '#101622',
          darker: '#070a0f',
          panel: '#111827',
          border: '#263146',
          text: '#eef2f7',
          muted: '#8b96ab',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
