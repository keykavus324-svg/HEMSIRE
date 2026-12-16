/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bordo: '#8B1D24',
        bordoDark: '#6E141A',
        lacivert: '#162A45',
        lacivertLight: '#24395A',
        turkuaz: '#0D9488',
        turkuazDark: '#0B7A70',
        kirik: '#F8FAFC',
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'Tahoma', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(22, 42, 69, 0.08), 0 4px 14px rgba(22, 42, 69, 0.06)',
      },
    },
  },
  plugins: [],
};
