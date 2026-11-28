// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.PORTFOLIO_SITE_URL || 'https://yiseowon.github.io',
  output: 'static',
  devToolbar: { enabled: false },

  compressHTML: true,

  redirects: {
    '/about': '/#about',
    '/blog': '/journal/',
    '/naver-blog': '/journal/',
    '/news': '/journal/?post=d5dbef40-cc1c-4738-8039-ab3bc4f4ab86',
    '/contact': '/#contact',
  },

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      tsconfig: {
        configFile: true,
      },
    },
    define: {
      'import.meta.env.GITHUB_USERNAME': JSON.stringify(process.env.GITHUB_USERNAME || 'yiseowon'),
    },
  },

  integrations: [
    mdx(),
    sitemap({
      changefreq: 'weekly',
      priority: 0.7,
      lastmod: new Date(),
    }),
  ],
});
