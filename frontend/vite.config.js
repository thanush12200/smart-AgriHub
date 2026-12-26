import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The folder of the site below its domain: SITE_FOLDER=smart-AgriHub npm run build. Without it the site is at the root.
const folder = `/${process.env.SITE_FOLDER ?? ''}/`.replace(/\/+/g, '/');

// GitHub Pages has no rewrite rules. With a file for every page a direct link opens it, all other addresses get 404.html.
const filesForDirectLinks = () => ({
  name: 'files-for-direct-links',
  apply: 'build',
  enforce: 'post',
  generateBundle(options, bundle) {
    const app = readFileSync(new URL('src/App.jsx', import.meta.url), 'utf8');
    const pages = [...app.matchAll(/path="\/([\w-]+)"/g)].map(([, page]) => page);
    for (const page of ['404', ...pages]) {
      this.emitFile({ type: 'asset', fileName: `${page}.html`, source: bundle['index.html'].source });
    }
  }
});

export default defineConfig({
  base: folder,
  plugins: [react(), filesForDirectLinks()],
  server: {
    port: 5173,
    host: true
  }
});
