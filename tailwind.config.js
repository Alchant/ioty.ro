/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Medieval/fantasy Romanian theme colors
        primary: {
          50: '#faf5f0',
          100: '#f4e8dc',
          200: '#e8d0ba',
          300: '#d9b08d',
          400: '#ca8d5f',
          500: '#b8733f',
          600: '#9a5d33',
          700: '#7d4a2c',
          800: '#673d28',
          900: '#563425',
        },
        accent: {
          50: '#f0f4f8',
          100: '#d9e5f1',
          200: '#b3cbe3',
          300: '#8cacd0',
          400: '#6a8fb9',
          500: '#4c6fa0',
          600: '#3e5684',
          700: '#33446b',
          800: '#2c3856',
          900: '#272f47',
        },
      },
      fontFamily: {
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'Times', 'serif'],
      },
    },
  },
  plugins: [],
};
