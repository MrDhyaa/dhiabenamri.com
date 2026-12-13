/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: {
          950: 'rgb(var(--ink-950) / <alpha-value>)',
          900: 'rgb(var(--ink-900) / <alpha-value>)',
          850: 'rgb(var(--ink-850) / <alpha-value>)',
          800: 'rgb(var(--ink-800) / <alpha-value>)',
          700: 'rgb(var(--ink-700) / <alpha-value>)',
          600: 'rgb(var(--ink-600) / <alpha-value>)',
          500: 'rgb(var(--ink-500) / <alpha-value>)',
          400: 'rgb(var(--ink-400) / <alpha-value>)',
          300: 'rgb(var(--ink-300) / <alpha-value>)',
          200: 'rgb(var(--ink-200) / <alpha-value>)',
          100: 'rgb(var(--ink-100) / <alpha-value>)',
        },
        // Overlay tone: white sheens in dark mode, slate sheens in light mode
        surface: {
          DEFAULT: 'rgb(var(--ov) / <alpha-value>)',
        },
        electric: {
          DEFAULT: '#3B82F6',
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: 'rgb(var(--el-300) / <alpha-value>)',
          400: 'rgb(var(--el-400) / <alpha-value>)',
          500: 'rgb(var(--el-500) / <alpha-value>)',
          600: 'rgb(var(--el-600) / <alpha-value>)',
          700: 'rgb(var(--el-700) / <alpha-value>)',
          800: 'rgb(var(--el-800) / <alpha-value>)',
          900: 'rgb(var(--el-900) / <alpha-value>)',
        },
        cyan: {
          DEFAULT: 'rgb(var(--cy-300) / <alpha-value>)',
          300: 'rgb(var(--cy-300) / <alpha-value>)',
          400: 'rgb(var(--cy-400) / <alpha-value>)',
          500: 'rgb(var(--cy-500) / <alpha-value>)',
        },
        crimson: {
          400: '#dc2626',
          500: '#ef4444',
        },
      },
      fontFamily: {
        sans: ['Inter', '"IBM Plex Sans Arabic"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Inter', '"IBM Plex Sans Arabic"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        arabic: ['"IBM Plex Sans Arabic"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'fluid-hero': 'clamp(2.5rem, 8vw, 6rem)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(59, 130, 246, 0.45)',
        'glow-sm': '0 0 20px -8px rgba(59, 130, 246, 0.4)',
        'glow-cyan': '0 0 40px -10px rgba(103, 232, 249, 0.35)',
        'glow-soft': '0 0 60px -20px rgba(59, 130, 246, 0.3)',
        soft: '0 20px 50px -20px rgba(0, 0, 0, 0.25)',
        'soft-lg': '0 40px 80px -30px rgba(0, 0, 0, 0.35)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '0.8' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        float: 'float 3.5s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 4s ease-in-out infinite',
        shimmer: 'shimmer 3s linear infinite',
      },
      backgroundImage: {
        'grid-faint':
          'linear-gradient(to right, rgba(128,140,160,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(128,140,160,0.06) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
