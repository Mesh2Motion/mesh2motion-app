import { type RigConfigEntry } from '../lib/interfaces/RigConfigEntry'

/**
 * OpenAPI 3 description of the static API, plus the HTML page that renders it (Swagger UI).
 * Generated from RigConfig so the rig ids in the docs always match the real files.
 * Keep this file free of three.js and browser-only imports. It runs in node during the build.
 */

// pinned so the docs page doesn't change under us. Loaded from a CDN by api/index.html.
const DOCS_UI_URL = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14'

/** Builds the OpenAPI document. base is the already-trimmed URL prefix ('' means same origin). */
export function build_openapi_spec (rigs: RigConfigEntry[], base: string): Record<string, unknown> {
  const rig_id_parameter = {
    name: 'rig_id',
    in: 'path',
    required: true,
    description: 'Rig identifier, from the `id` field of the rig list.',
    schema: { type: 'string', enum: rigs.map(rig => rig.skeleton_type) }
  }
  const not_found = { description: 'Unknown rig. Static hosting returns the site\'s normal 404 page, not JSON.' }

  return {
    openapi: '3.0.3',
    info: {
      title: 'Mesh2Motion API',
      version: '1.0.0',
      description: 'Read-only, public API listing the rigs and 3D model variations available in Mesh2Motion, ' +
        'with direct URLs to the GLB files and preview images. No authentication. Every endpoint is a static `.json` file.'
    },
    servers: [{ url: base === '' ? '/' : base }],
    paths: {
      '/api/rigs.json': {
        get: {
          summary: 'List all rigs',
          operationId: 'listRigs',
          responses: {
            200: {
              description: 'All rigs.',
              content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Rig' } } } }
            }
          }
        }
      },
      '/api/rigs/{rig_id}.json': {
        get: {
          summary: 'Get a single rig',
          operationId: 'getRig',
          parameters: [rig_id_parameter],
          responses: {
            200: { description: 'One rig.', content: { 'application/json': { schema: { $ref: '#/components/schemas/Rig' } } } },
            404: not_found
          }
        }
      },
      '/api/rigs/{rig_id}/animations.json': {
        get: {
          summary: 'List animations for a rig',
          description: 'Every animation clip available for the rig. Each clip is a separate GLB file.',
          operationId: 'listRigAnimations',
          parameters: [rig_id_parameter],
          responses: {
            200: {
              description: 'Animations of the rig.',
              content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Animation' } } } }
            },
            404: not_found
          }
        }
      },
      '/api/rigs/{rig_id}/variations.json': {
        get: {
          summary: 'List model variations for a rig',
          description: 'Rigs without variations return an empty array.',
          operationId: 'listRigVariations',
          parameters: [rig_id_parameter],
          responses: {
            200: {
              description: 'Variations of the rig.',
              content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Variation' } } } }
            },
            404: not_found
          }
        }
      }
    },
    components: {
      schemas: {
        Rig: {
          type: 'object',
          required: ['id', 'display_name', 'model_url', 'rig_url', 'skeleton_template_image_url', 'variation_count', 'variations_url', 'animation_count', 'animations_url'],
          properties: {
            id: { type: 'string', description: 'Rig identifier. Use this in the other endpoints.', example: rigs[0]?.skeleton_type },
            display_name: { type: 'string', description: 'Name shown in the app' },
            model_url: { type: 'string', description: 'Default model GLB for the rig' },
            rig_url: { type: 'string', description: 'Skeleton/rig GLB' },
            skeleton_template_image_url: { type: 'string', description: 'Reference image of the skeleton layout' },
            variation_count: { type: 'integer', description: 'Number of model variations (can be 0)' },
            variations_url: { type: 'string', description: 'URL of this rig\'s variations file' }
          }
        },
        Animation: {
          type: 'object',
          required: ['name', 'model_url', 'tags', 'loop', 'root_motion', 'frame_count', 'duration'],
          properties: {
            name: { type: 'string', description: 'Clip name, e.g. Walk' },
            model_url: { type: 'string', description: 'GLB file containing this animation' },
            tags: { type: 'array', items: { type: 'string' }, description: 'Categories the animation belongs to, e.g. abilities or motion-capture' },
            loop: { type: 'boolean', description: 'Whether the animation is meant to loop' },
            root_motion: { type: 'boolean', description: 'Whether the clip moves the root bone through space' },
            frame_count: { type: 'integer', description: 'Number of frames in the clip' },
            duration: { type: 'number', description: 'Length in seconds' }
          }
        },
        Variation: {
          type: 'object',
          required: ['id', 'display_name', 'model_url', 'preview_image_url', 'license', 'attribution'],
          properties: {
            id: { type: 'string', description: 'Variation identifier (the model\'s file name without .glb)' },
            display_name: { type: 'string', description: 'Name shown in the app' },
            model_url: { type: 'string', description: 'Variation model GLB' },
            preview_image_url: { type: 'string', description: 'Thumbnail image' },
            license: { type: 'string', description: 'License of the model, for example CC0 or CC-BY' },
            attribution: { type: 'string', description: 'Credit for the model\'s creator. Empty when not required. Show it whenever the license is not CC0.' }
          }
        }
      }
    }
  }
}

/** The docs page served at /api/. It reads the spec from the neighbouring openapi.json. */
export function build_docs_page (): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mesh2Motion API</title>
  <link rel="stylesheet" href="${DOCS_UI_URL}/swagger-ui.css">
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="${DOCS_UI_URL}/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      window.SwaggerUIBundle({ url: './openapi.json', dom_id: '#swagger-ui' })
    }
  </script>
</body>
</html>
`
}
