/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        inter: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        obsidian: '#0D0C0F',
        card: '#151318',
        cardHover: '#1E1B24',
        lavender: '#C4A7E7',
        lavenderBright: '#A88BFA',
        mauve: '#9E7FB9',
      },
      boxShadow: {
        glow: '0 0 40px -10px rgba(168, 139, 250, 0.25)',
        pillGlow: '0 0 24px rgba(196, 167, 231, 0.22)',
      },
    },
  },
  plugins: [],
};
