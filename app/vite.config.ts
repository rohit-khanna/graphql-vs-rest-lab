import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The proxy makes API calls same-origin. Without it, the browser hides
// cross-origin sizes from Resource Timing and we could not measure bytes.
const API_SERVER = "http://127.0.0.1:4000";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": API_SERVER,
      "/graphql": API_SERVER,
    },
  },
});
