import type { Plugin } from 'vite';
import fs from 'fs';
import path from 'path';

/**
 * Vite plugin that rewrites og:image and twitter:image meta tags to an
 * absolute URL, based on the VITE_SITE_URL env var (set in the Vercel panel).
 * If VITE_SITE_URL is not defined, the HTML is left untouched and the
 * relative fallback in index.html (/opengraph.jpg) is used.
 */
export function metaImagesPlugin(): Plugin {
  return {
    name: 'vite-plugin-meta-images',
    transformIndexHtml(html) {
      const baseUrl = getSiteUrl();
      if (!baseUrl) {
        log('[meta-images] VITE_SITE_URL not set, keeping relative og:image');
        return html;
      }

      // Check if opengraph image exists in public directory
      const publicDir = path.resolve(process.cwd(), 'client', 'public');
      const opengraphPngPath = path.join(publicDir, 'opengraph.png');
      const opengraphJpgPath = path.join(publicDir, 'opengraph.jpg');
      const opengraphJpegPath = path.join(publicDir, 'opengraph.jpeg');

      let imageExt: string | null = null;
      if (fs.existsSync(opengraphPngPath)) {
        imageExt = 'png';
      } else if (fs.existsSync(opengraphJpgPath)) {
        imageExt = 'jpg';
      } else if (fs.existsSync(opengraphJpegPath)) {
        imageExt = 'jpeg';
      }

      if (!imageExt) {
        log('[meta-images] OpenGraph image not found, skipping meta tag updates');
        return html;
      }

      const imageUrl = `${baseUrl}/opengraph.${imageExt}`;

      log('[meta-images] updating meta image tags to:', imageUrl);

      html = html.replace(
        /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/g,
        `<meta property="og:image" content="${imageUrl}" />`
      );

      html = html.replace(
        /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/g,
        `<meta name="twitter:image" content="${imageUrl}" />`
      );

      return html;
    },
  };
}

function getSiteUrl(): string | null {
  const raw = process.env.VITE_SITE_URL;
  if (!raw) return null;
  // Normalize: strip trailing slash so `${baseUrl}/opengraph.jpg` is clean
  return raw.replace(/\/+$/, '');
}

function log(...args: any[]): void {
  console.log(...args);
}
