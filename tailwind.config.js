/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bgDeep: 'var(--color-bg-deep)',
        bgElevated: 'var(--color-bg-elevated)',
        cardBg: 'var(--color-card)',
        glassBorder: 'var(--color-border)',
        navBorder: 'var(--color-separator)',
        textMain: 'var(--color-text)',
        textMuted: 'var(--color-text-muted)',
        textSubtle: 'var(--color-text-subtle)',
        accent: 'var(--color-accent)',
        accentIndigo: 'var(--color-accent)',
        fill: 'var(--color-fill)',
        inputBg: 'var(--color-input)',
        success: 'var(--color-success)',
        danger: 'var(--color-danger)',
        warning: 'var(--color-warning)',
      },
      fontFamily: {
        sans: [
          'Plus Jakarta Sans',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'system-ui',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: 'var(--shadow-card)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'overlay-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'modal-in': {
          '0%': { opacity: '0', transform: 'scale(0.985) translateY(6px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.12s ease-out both',
        'fade-up': 'fade-up 0.12s ease-out both',
        'overlay-in': 'overlay-in 0.1s ease-out both',
        'modal-in': 'modal-in 0.14s cubic-bezier(0.2, 0.9, 0.3, 1) both',
        'slide-up': 'slide-up 0.14s cubic-bezier(0.2, 0.9, 0.3, 1) both',
      },
      transitionDuration: {
        subtle: '140ms',
      },
    },
  },
  plugins: [],
};
