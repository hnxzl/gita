import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

const [repositoryOwner, repositoryName] = (process.env.GITHUB_REPOSITORY ?? '').split('/');
const isGitHubProjectSite = process.env.GITHUB_ACTIONS === 'true'
  && repositoryName
  && repositoryName !== `${repositoryOwner}.github.io`;

export default defineConfig({
  plugins: [react()],
  base: isGitHubProjectSite ? `/${repositoryName}/` : '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  server: {
    port: 3000,
    open: true,
  },
});