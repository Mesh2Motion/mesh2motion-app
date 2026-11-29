import { type Plugin } from 'vite'
import { build_api_files } from './StaticApi'

/**
 * Generates the static JSON API (see StaticApi.ts).
 * - build: emits the files into the output folder, next to the app
 * - dev: serves the same files from memory so /api works with `npm run dev`
 *
 * @param base_url Prefix for URLs inside the JSON. Set it with the M2M_API_BASE_URL environment
 * variable when building, e.g. 'https://app.mesh2motion.org'. Empty gives root-relative URLs.
 */
export function static_api_plugin (base_url: string = ''): Plugin {
  return {
    name: 'mesh2motion-static-api',

    // build: add each API file to the output as an asset (dist/api/...)
    generateBundle () {
      for (const [file_name, source] of Object.entries(build_api_files(base_url))) {
        this.emitFile({ type: 'asset', fileName: file_name, source })
      }
    },

    // dev: answer requests for API files from memory; everything else falls through to Vite
    configureServer (server) {
      server.middlewares.use((req, res, next) => {
        let path = (req.url ?? '').split('?')[0].replace(/^\//, '')
        // like the static host: '/api' redirects to '/api/' (the docs page uses relative URLs), which shows the docs page
        if (path === 'api') {
          res.statusCode = 301
          res.setHeader('Location', '/api/')
          res.end()
          return
        }
        if (path === 'api/') path = 'api/index.html'
        const source = build_api_files(base_url)[path]
        if (source === undefined) {
          next()
          return
        }
        res.setHeader('Content-Type', path.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8')
        res.setHeader('Access-Control-Allow-Origin', '*')
        res.end(source)
      })
    }
  }
}
