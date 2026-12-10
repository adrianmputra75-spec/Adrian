import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig, Plugin} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function inlineSingleFilePlugin(): Plugin {
  return {
    name: 'inline-single-file-docs',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlEntry = Object.values(bundle).find(
        (item) => item.type === 'asset' && item.fileName.endsWith('.html')
      );
      if (!htmlEntry || htmlEntry.type !== 'asset') return;

      let html = String(htmlEntry.source);

      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type === 'asset' && fileName.endsWith('.css')) {
          const cssText = String(item.source);
          const escapedName = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const linkRe = new RegExp(
            `<link[^>]+href=["'](?:\\.\\/|\\/)?${escapedName}["'][^>]*>`,
            'gi'
          );
          if (linkRe.test(html)) {
            html = html.replace(linkRe, () => `<style>${cssText}</style>`);
            delete bundle[fileName];
          }
        } else if (item.type === 'chunk' && item.isEntry) {
          const safeJs = item.code.replace(/<\/script/gi, '<\\/script');
          const escapedName = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const scriptRe = new RegExp(
            `<script[^>]+src=["'](?:\\.\\/|\\/)?${escapedName}["'][^>]*>\\s*<\\/script>`,
            'gi'
          );
          if (scriptRe.test(html)) {
            // Remove from <head> and place deferred module script at end of <body>
            html = html.replace(scriptRe, '');
            html = html.replace(
              /<\/body>/i,
              () => `<script type="module">${safeJs}</script>\n  </body>`
            );
            delete bundle[fileName];
          }
        }
      }

      htmlEntry.source = html;
    },
  };
}

export default defineConfig(() => {
  const isSingleFile = process.env.VITE_SINGLE_FILE === 'true';

  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      ...(isSingleFile ? [inlineSingleFilePlugin()] : []),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: isSingleFile
      ? {
          assetsInlineLimit: 2_500_000,
          cssCodeSplit: false,
        }
      : undefined,
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
