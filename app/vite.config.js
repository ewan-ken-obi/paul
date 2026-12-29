import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import stylex from '@stylexjs/unplugin';
export default defineConfig({ base: './', publicDir: false, plugins: [stylex.vite({ useCSSLayers: true }), react()], build: { target: 'es2022', cssCodeSplit: false, assetsInlineLimit: 1e6, chunkSizeWarningLimit: 4000, modulePreload: false, rolldownOptions: { output: { codeSplitting: false } } } });
