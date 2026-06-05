import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#06163a",
        ink: "#0B1F4D",
        gold: "#1565FF",
        champagne: "#E5E7EB",
        royal: "#1565FF",
        silver: "#C0C0C0",
        "light-silver": "#E5E7EB"
      },
      boxShadow: {
        premium: "0 24px 80px rgba(11, 31, 77, 0.14)",
        blue: "0 18px 48px rgba(21, 101, 255, 0.22)",
        glass: "0 20px 60px rgba(11, 31, 77, 0.10)"
      }
    }
  },
  plugins: []
};

export default config;
