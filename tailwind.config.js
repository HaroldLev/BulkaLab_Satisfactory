/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        satisfied: {
          orange: '#fa9549',
          dark: '#1a1f2e',
          darker: '#12151f',
          panel: '#232a3d',
          border: '#3a4358',
          text: '#e8ecf4',
          muted: '#8b94a8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
