/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        telfresh: {
          dark: '#061226',
          navy: '#0e1a32',
          glass: 'rgba(255,255,255,0.08)',
          accent: '#34d399',
          accent2: '#a855f7',
          surface: '#111c35',
        },
      },

      boxShadow: {
        glow: '0 30px 70px rgba(15, 23, 42, 0.35)',
      },

      backgroundImage: {
        'hero-gradient':
          'radial-gradient(circle at top left, rgba(15,23,42,0.8), transparent 40%), linear-gradient(to bottom right, #020617, #061226, #0e1a32)',
      },
    },
  },
  plugins: [],
};