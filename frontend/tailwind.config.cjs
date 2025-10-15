/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    // This line is the most important part. It tells Tailwind to look at all
    // .jsx and other relevant files inside your src folder for CSS classes.
    "./src/**/*.{js,ts,jsx,tsx}", 
  ],
  theme: {
    extend: {
      fontFamily: {
        // This makes the 'Inter' font available as the default sans-serif font
        // which we set up in the index.css file.
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

