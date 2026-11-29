import { resolve } from 'path'
import { defineConfig } from 'vite'
import glsl from 'vite-plugin-glsl' // allows us to use external shaders files to be imported into our materials
import { static_api_plugin } from './src/api/vite-plugin-static-api'

const is_code_sandbox = 'SANDBOX_URL' in process.env || 'CODESANDBOX_HOST' in process.env

export default defineConfig({
  root: 'src/',
  publicDir: '../static/',
  base: './',
  define: {
    // Allowlist only: this is inlined into the public bundle, and the CI env holds secrets (CLOUDFLARE_API_TOKEN).
    PROCESS_ENV: JSON.stringify({
      WORKERS_CI_COMMIT_SHA: process.env.WORKERS_CI_COMMIT_SHA,
      WORKERS_CI_BRANCH: process.env.WORKERS_CI_BRANCH
    })
  },
  server:
    {
      host: true,
      open: !is_code_sandbox // Open window if it's not a CodeSandbox
    },
  build:
    {
      outDir: '../dist',
      // bundled JS/CSS go here instead of the default 'assets', which is the asset library folder in static/
      assetsDir: 'bundle',
      emptyOutDir: true,
      sourcemap: true,
      rollupOptions: {
        input: {
          main: resolve(import.meta.dirname, 'src/index.html'),
          create: resolve(import.meta.dirname, 'src/create.html'),
          retarget: resolve(import.meta.dirname, 'src/retarget/index.html'),
          composer: resolve(import.meta.dirname, 'src/composer/index.html'),
          'new-animation': resolve(import.meta.dirname, 'src/newAnimation/index.html'),
          // Developer-only internal camera harness; deliberately not linked in the UI.
          'pose-inspect': resolve(import.meta.dirname, 'src/authoringObservation/inspect.html')
        }
      }
    },
  plugins:
    [
      glsl(),
      // static JSON API under /api. M2M_API_BASE_URL sets the URL prefix inside the JSON (empty = root-relative)
      static_api_plugin(process.env.M2M_API_BASE_URL ?? '')
    ]
})
