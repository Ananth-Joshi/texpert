import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        tex: [
          "Computer Modern Serif",
          "Cambria",
          "Georgia",
          "Times New Roman",
          "serif",
        ],
        mono: [
          "Cascadia Mono",
          "SFMono-Regular",
          "Consolas",
          "Liberation Mono",
          "Menlo",
          "monospace",
        ],
      },
      colors: {
        obsidian: "#0D1017",
        panel: "#131823",
        elevated: "#1A2130",
        viewer: "#090B10",
        line: {
          DEFAULT: "#242D40",
          strong: "#34405A",
        },
        txt: {
          DEFAULT: "#EDF1F7",
          muted: "#9AA5B8",
          subtle: "#6B768C",
        },
        brand: {
          DEFAULT: "#3B82F6",
          hover: "#2563EB",
        },
      },
    },
  },
  plugins: [],
};

export default config;
