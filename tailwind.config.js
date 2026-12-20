/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: '#F8F9F7',
        surface: '#FFFFFF',
        ink: '#111815',
        muted: '#5A655E',
        line: '#E4E7E2',
        forest: {
          DEFAULT: '#146C43',
          hover: '#0F5434',
          soft: '#EDF5F0',
        },
      },
    },
  },
  plugins: [],
};
