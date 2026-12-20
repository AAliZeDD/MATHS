import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Les traductions sont chargées par src/i18n/request.ts
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Site privé : toutes les pages dépendent de l'utilisateur connecté (langue, session),
  // donc pas de Cache Components (rendu dynamique par défaut).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
