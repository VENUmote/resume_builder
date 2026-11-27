import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#F8FAFC",
        muted: "#94A3B8",
        paper: "#0A1024",
        green: "#3B82F6",
        lime: "#22D3EE"
      },
      boxShadow: {
        card: "0 16px 48px rgba(0, 0, 0, .28)"
      }
    }
  },
  plugins: []
};

export default config;
