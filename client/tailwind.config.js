/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        velvet: {
          burgundy: '#7B1E3A',
          'burgundy-dark': '#5A1529',
          'burgundy-light': '#9B2A4A',
          gold: '#C9A84C',
          'gold-light': '#E8D5A3',
          cream: '#FAF7F2',
          charcoal: '#1A1A2E',
          sage: '#4A6741',
          'sage-light': '#6B8F61',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'velvet-gradient': 'linear-gradient(135deg, #7B1E3A 0%, #5A1529 50%, #1A1A2E 100%)',
        'gold-shimmer': 'linear-gradient(90deg, #C9A84C 0%, #E8D5A3 50%, #C9A84C 100%)',
      },
      boxShadow: {
        velvet: '0 4px 24px rgba(123, 30, 58, 0.15)',
        gold: '0 4px 20px rgba(201, 168, 76, 0.25)',
        card: '0 8px 32px rgba(26, 26, 46, 0.08)',
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'toast-in': 'toastIn 0.35s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        toastIn: {
          '0%': { opacity: '0', transform: 'translateY(-12px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
    },
  },
  plugins: [],
}
