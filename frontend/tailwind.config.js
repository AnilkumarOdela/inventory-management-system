module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: '#3B82F6',
        secondary: '#10B981',
        danger: '#EF4444',
        brand: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bbdffd',
          300: '#7cc2fd',
          400: '#36a2fc',
          500: '#0c85eb',
          600: '#0267c7',
          700: '#0352a1',
          800: '#074685',
          900: '#0c3b6e',
          950: '#08264a',
        },
        dark: {
          bg: '#090d16',
          card: 'rgba(19, 25, 38, 0.7)',
          border: 'rgba(255, 255, 255, 0.08)',
          muted: '#64748b',
        },
      },
      boxShadow: {
        'premium': '0 20px 40px -15px rgba(0, 0, 0, 0.5)',
        'premium-hover': '0 30px 60px -15px rgba(0, 0, 0, 0.7)',
        'glow-blue': '0 0 40px 2px rgba(59, 130, 246, 0.2)',
        'glow-purple': '0 0 40px 2px rgba(168, 85, 247, 0.2)',
      },
      animation: {
        'pulse-slow': 'pulse 6s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}
