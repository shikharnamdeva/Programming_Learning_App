/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      colors: {
        navy: {
          950: '#050811',
          900: '#0A0F1E',
          800: '#11182E',
          700: '#192340',
          600: '#243258',
        },
        quest: {
          purple: '#7C3AED',
          purpleLight: '#A78BFA',
          purpleDark: '#5B21B6',
          cyan: '#06B6D4',
          cyanLight: '#22D3EE',
          emerald: '#10B981',
          amber: '#F59E0B',
          rose: '#F43F5E',
        },
      },
      boxShadow: {
        'glow-purple': '0 0 24px -4px rgba(124, 58, 237, 0.45)',
        'glow-cyan': '0 0 24px -4px rgba(6, 182, 212, 0.4)',
        'glow-emerald': '0 0 24px -4px rgba(16, 185, 129, 0.4)',
      },
      animation: {
        'pulse-slow': 'pulse 3.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 4s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
};
