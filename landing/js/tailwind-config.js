// Brand theme for the Tailwind Play CDN (loaded right after the CDN script)
tailwind.config = {
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#0b1f3a', soft: '#16315a' },
        // Page backgrounds: light blue-white and a slightly deeper band
        surface: { DEFAULT: '#f2f6fc', deep: '#e3ecf8' },
        // Academic royal blue accent
        brand: { DEFAULT: '#1f5bd8', soft: '#e6eefc', deep: '#1747a6' },
        line: '#d9e2ef',
        muted: '#53607a',
        whatsapp: { DEFAULT: '#25d366', dark: '#1a9e4b' },
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Source Serif 4"', 'ui-serif', 'Georgia', 'serif'],
      },
    },
  },
};
