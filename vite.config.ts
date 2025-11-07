// Fix: Changed import to use `vitest/config` to provide TypeScript types for the `test` config.
// This resolves the error "Cannot find type definition file for 'vitest'".
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './tests/setup.ts', // Points to the setup file for tests
  },
});
