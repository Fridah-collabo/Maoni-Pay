/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        royal: '#1E40AF',
        midnight: '#1E1B4B',
        gold: '#FACC15',
        navy: '#0F172A',
        slatebg: '#F8FAFC',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
      boxShadow: { glow: '0 30px 80px -20px rgba(251,146,60,0.45)' },
    },
  },
  plugins: [],
};
