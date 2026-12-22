/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#eff8fd', 100: '#d9eefa', 200: '#b8e0f5', 300: '#86cdee', 400: '#4db2e2', 500: '#2998d4', 600: '#1b7bb4', 700: '#196293', 800: '#1a527a', 900: '#1b4565' },
      },
      fontFamily: { sans: ['Segoe UI', 'Inter', 'system-ui', '-apple-system', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'] },
      keyframes: {
        fade: { from: { opacity: 0 }, to: { opacity: 1 } },
        pop: { from: { opacity: 0, transform: 'translateY(8px) scale(.98)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: { fade: 'fade .15s ease-out', pop: 'pop .18s ease-out' },
    },
  },
  plugins: [],
};
