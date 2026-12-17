import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './features/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: '#14213D',
        royal: '#3157D5',
        trust: '#4776E6',
        lavender: '#EEF0FF',
        paleblue: '#EAF2FF',
        surface: '#F7F9FC',
        status: {
          verified: '#16A36A',
          review: '#E9A23B',
          suspicious: '#E47732',
          reported: '#DC4C64',
          neutral: '#64748B',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(20, 33, 61, 0.06), 0 2px 8px -2px rgba(20, 33, 61, 0.04)',
        card: '0 1px 3px rgba(20, 33, 61, 0.06), 0 8px 24px -6px rgba(20, 33, 61, 0.05)',
      },
    },
  },
  plugins: [],
};

export default config;
