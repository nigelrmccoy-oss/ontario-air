import { defineConfig } from 'vite';

// dd.weather.gc.ca (ECCC Datamart) sends no Access-Control-Allow-Origin header, so the
// browser reads the Ontario AQHI CSV through this same-origin proxy. If the proxy is not
// available (static hosting), src/feeds.ts falls back to the demo AQHI series.
const datamartProxy = {
  '/datamart': {
    target: 'https://dd.weather.gc.ca',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/datamart/, ''),
  },
};

export default defineConfig({
  base: './',
  server: { port: 5187, host: '127.0.0.1', strictPort: true, proxy: datamartProxy },
  preview: { port: 5187, host: '127.0.0.1', proxy: datamartProxy },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
});
