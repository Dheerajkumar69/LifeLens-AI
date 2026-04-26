/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Life Score Band Colors
        score: {
          optimal: '#22c55e',
          good: '#14b8a6',
          average: '#eab308',
          below: '#f97316',
          critical: '#ef4444',
        },
        // Component Colors
        component: {
          sleep: '#14b8a6',      // teal
          productivity: '#3b82f6', // blue
          health: '#22c55e',     // green
          finance: '#f59e0b',    // amber
        },
        // Severity Colors
        severity: {
          info: '#3b82f6',
          warning: '#f59e0b',
          critical: '#ef4444',
        },
        // App theme
        brand: {
          50: '#f0f4ff',
          100: '#dbe4ff',
          200: '#bac8ff',
          300: '#91a7ff',
          400: '#748ffc',
          500: '#5c7cfa',
          600: '#4c6ef5',
          700: '#4263eb',
          800: '#3b5bdb',
          900: '#364fc7',
        },
      },
      animation: {
        'score-fill': 'scoreFill 1.2s ease-out forwards',
        'fade-in': 'fadeIn 0.5s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        scoreFill: {
          '0%': { strokeDashoffset: '565.48' },
          '100%': { strokeDashoffset: '0' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
    },
  },
  plugins: [],
}
