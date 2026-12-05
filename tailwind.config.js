/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        coffee: {
          50: '#f8f5f0',
          700: '#765139',
          900: '#382a20',
        },
      },
    },
  },
  plugins: [],
};
