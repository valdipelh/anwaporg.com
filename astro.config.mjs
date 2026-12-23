// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
export default defineConfig({
  site: 'https://anwaporg.com',
  output: 'static',
  trailingSlash: 'never',
  compressHTML: true,

  integrations: [
    sitemap({
      filter: (page) => !page.includes('/draft/'),
    }),
  ],

  build: {
    inlineStylesheets: 'always',
  },

  vite: {
    build: {
      cssMinify: 'lightningcss',
    },
  },

  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
});