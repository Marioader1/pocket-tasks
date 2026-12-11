import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/**
 * The page may only load its own files and may not contact any server.
 * This is what backs the promise that tasks never leave the device.
 * Added to the production build only, since the dev server needs inline scripts.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function securityHeaders(): Plugin {
  const charset = '<meta charset="UTF-8" />';
  return {
    name: 'pocket-tasks:security',
    apply: 'build',
    transformIndexHtml(html) {
      if (!html.includes(charset)) throw new Error('index.html must contain <meta charset="UTF-8" />');
      return html.replace(
        charset,
        `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />` +
          '\n    <meta name="referrer" content="no-referrer" />',
      );
    },
  };
}

/** Writes sw.js with the list of every built file, so the whole app is cached for offline use. */
function serviceWorker(): Plugin {
  return {
    name: 'pocket-tasks:service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const publicDir = new URL('./public/', import.meta.url);
      const publicFiles = readdirSync(publicDir).filter((f: string) => !f.startsWith('.'));
      const files = [...Object.keys(bundle).filter((f) => !f.endsWith('.map')), ...publicFiles].sort();

      const hash = createHash('sha256').update(pkg.version);
      for (const file of files) {
        const chunk = bundle[file];
        if (chunk) hash.update(file).update(chunk.type === 'chunk' ? chunk.code : chunk.source);
        else hash.update(file).update(readFileSync(new URL(file, publicDir)));
      }

      const precache = ['./', ...files.filter((f) => f !== 'index.html').map((f) => `./${f}`)];
      const template = readFileSync(new URL('./src/service-worker.js', import.meta.url), 'utf8');
      const source = template
        .replace("const VERSION = '__VERSION__';", `const VERSION = '${hash.digest('hex').slice(0, 16)}';`)
        .replace('const PRECACHE = __PRECACHE__;', `const PRECACHE = ${JSON.stringify(precache)};`);
      if (source.includes('__VERSION__') || source.includes('__PRECACHE__')) {
        throw new Error('service-worker.js placeholders were not filled in');
      }
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Relative asset paths so the build works on GitHub Pages
  // (https://<owner>.github.io/<repo>/) or any static host.
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [securityHeaders(), serviceWorker()],
  test: {
    include: ['src/**/*.test.ts'],
  },
});
