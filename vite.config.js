import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  build: {
    // Split large bundles for better caching & faster initial load
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('preload-helper')) {
            return 'vendor-react'
          }
          if (!id.includes('node_modules')) return undefined
          if (
            id.includes('/node_modules/three/') ||
            id.includes('\\node_modules\\three\\') ||
            id.includes('/node_modules/three-') ||
            id.includes('\\node_modules\\three-') ||
            id.includes('/node_modules/@react-three/') ||
            id.includes('\\node_modules\\@react-three\\')
          ) {
            return 'vendor-three'
          }
          if (
            id.includes('/node_modules/react/') ||
            id.includes('\\node_modules\\react\\') ||
            id.includes('/node_modules/react-dom/') ||
            id.includes('\\node_modules\\react-dom\\') ||
            id.includes('/node_modules/react-router') ||
            id.includes('\\node_modules\\react-router') ||
            id.includes('/node_modules/scheduler/') ||
            id.includes('\\node_modules\\scheduler\\')
          ) {
            return 'vendor-react'
          }
          if (
            id.includes('/node_modules/framer-motion/') ||
            id.includes('\\node_modules\\framer-motion\\') ||
            id.includes('/node_modules/react-icons/') ||
            id.includes('\\node_modules\\react-icons\\') ||
            id.includes('/node_modules/react-hot-toast/') ||
            id.includes('\\node_modules\\react-hot-toast\\')
          ) {
            return 'vendor-ui'
          }
          if (
            id.includes('/node_modules/@emailjs/') ||
            id.includes('\\node_modules\\@emailjs\\')
          ) {
            return 'vendor-email'
          }
          return undefined
        },
      },
    },

    // Raise the inline-asset limit slightly (default 4 kB) to reduce
    // extra HTTP requests for small SVGs / fonts
    assetsInlineLimit: 8192,

    // Emit source maps only in CI / staging — comment out for prod if not needed
    // sourcemap: true,

    // Minify with esbuild (Vite default) — explicit for clarity
    minify: 'esbuild',

    // Target modern browsers; Three.js r128+ drops IE11 support anyway
    target: 'es2020',
  },

  // Improve HMR reliability in monorepos / symlinked projects
  server: {
    watch: {
      usePolling: false,
    },
  },
})