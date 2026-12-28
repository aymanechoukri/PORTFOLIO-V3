import visits from "./api/visits.js";
import {
  defineConfig,
  loadEnv,
  type ViteDevServer,
  type PreviewServer,
} from "vite";
import tailwind from "@tailwindcss/vite";
function analytics(server: ViteDevServer | PreviewServer) {
  const env = loadEnv(server.config.mode, server.config.root, [
    "SUPABASE_DB_URL",
    "VISITOR_SECRET",
  ]);
  server.middlewares.use("/api/visits", (req, res, next) => {
    visits(req, res, env).catch(next);
  });
}
export default defineConfig({
  plugins: [
    tailwind(),
    {
      name: "portfolio-stats",
      configureServer: analytics,
      configurePreviewServer: analytics,
    },
  ],
});
