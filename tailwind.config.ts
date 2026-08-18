import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FBF3E7',
        brown: {
          DEFAULT: '#4A2E1F',
          light: '#6B4530',
        },
        saffron: {
          DEFAULT: '#E8742C',
          dark: '#C85A1B',
          light: '#F4A261',
        },
        leaf: {
          DEFAULT: '#3D7A46',
          dark: '#2C5A34',
          light: '#5A9A63',
        },
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px rgba(74, 46, 31, 0.08)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};

export default config;
