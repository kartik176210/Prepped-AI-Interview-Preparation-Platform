/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', 'serif'],
      },
      colors: {
        accent: {
          DEFAULT: '#7CFFB2', // mint-green accent — signal of "growth/readiness", not a generic tell color
          dim: '#4fae7d',
        },
      },
    },
  },
  plugins: [],
};
