import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://website-turns-away.pages.dev",
  output: "static",
  trailingSlash: "never",
  integrations: [{
    name: "local-photo-map",
    hooks: {
      "astro:config:setup": ({ command, injectRoute }) => {
        if (command === "dev") {
          injectRoute({
            pattern: "/api/images/map",
            entrypoint: "./src/lib/astro-dev-photo-map.ts",
            prerender: false,
          });
        }
      },
    },
  }],
});
