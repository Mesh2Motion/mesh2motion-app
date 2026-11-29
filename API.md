# API Guide

Mesh2Motion has a small, read-only JSON API under `/api`, published as static JSON files. It lets other tools and sites find out which rigs are available and which 3D model variations exist for each rig, along with direct URLs to the GLB files and preview images.

The API is public, needs no authentication, and only supports `GET` requests. Every endpoint is a plain `.json` file.


## Interactive docs

Browse the endpoints and try them out at `/api/` (https://app.mesh2motion.org/api/). The page is generated at build time from the same config as the API. The machine-readable OpenAPI 3 description is at `/api/openapi.json`, which you can import into Postman or a client generator. The docs page loads its UI (Swagger UI) from a CDN.


## Using the API

All examples use the production site, `https://app.mesh2motion.org`. When running locally, replace it with your local address (for example `http://localhost:8787`).

### List all rigs

    GET /api/rigs.json

    curl https://app.mesh2motion.org/api/rigs.json

Returns an array of rigs:

```json
[
  {
    "id": "human",
    "display_name": "Human",
    "model_url": "https://app.mesh2motion.org/models/model-human.glb",
    "rig_url": "https://app.mesh2motion.org/rigs/rig-human.glb",
    "skeleton_template_image_url": "https://app.mesh2motion.org/rigs/reference/human.png",
    "variation_count": 29,
    "variations_url": "https://app.mesh2motion.org/api/rigs/human/variations.json",
    "animation_count": 250,
    "animations_url": "https://app.mesh2motion.org/api/rigs/human/animations.json"
  }
]
```

| Field | Description |
|---|---|
| `id` | Rig identifier. Use this in the other endpoints. |
| `display_name` | Name shown in the app |
| `model_url` | Default model GLB for the rig |
| `rig_url` | Skeleton/rig GLB |
| `skeleton_template_image_url` | Reference image of the skeleton layout |
| `variation_count` | Number of model variations (can be `0`) |
| `variations_url` | Full URL for this rig's variations file |
| `animation_count` | Number of animation clips for the rig |
| `animations_url` | Full URL for this rig's animations file |

Current rig ids: `human`, `fox`, `bird`, `dragon`, `kaiju`, `spider`, `snake`, `fish`, `horse`.

### Get a single rig

    GET /api/rigs/:rig_id.json

    curl https://app.mesh2motion.org/api/rigs/fox.json

Returns one rig object with the same fields as above.

### List model variations for a rig

    GET /api/rigs/:rig_id/variations.json

    curl https://app.mesh2motion.org/api/rigs/fox/variations.json

Returns an array of variations:

```json
[
  {
    "id": "cat",
    "display_name": "Carrot",
    "model_url": "https://app.mesh2motion.org/models-variation/fox/cat.glb",
    "preview_image_url": "https://app.mesh2motion.org/variation-previews/fox/cat.png",
    "license": "CC-BY",
    "attribution": "David Revoy"
  }
]
```

| Field | Description |
|---|---|
| `id` | Variation identifier (the model's file name without `.glb`) |
| `display_name` | Name shown in the app |
| `model_url` | Variation model GLB |
| `preview_image_url` | Thumbnail image |
| `license` | License of the model, for example `CC0` or `CC-BY` |
| `attribution` | Credit for the model's creator. Empty when not required. Show this whenever the license is not `CC0`. |

Rigs without variations (for example `horse`) return an empty array `[]`.

### List animations for a rig

    GET /api/rigs/:rig_id/animations.json

    curl https://app.mesh2motion.org/api/rigs/human/animations.json

Returns an array with one entry per animation clip. Each clip is its own GLB file.

```json
[
  {
    "name": "Attack_Ground_Pound",
    "model_url": "https://app.mesh2motion.org/assets/human/animations/attack-ground-pound.glb",
    "tags": ["abilities"],
    "loop": false,
    "root_motion": false,
    "frame_count": 72,
    "duration": 2.9583
  }
]
```

| Field | Description |
|---|---|
| `name` | Clip name |
| `model_url` | GLB file containing this animation |
| `tags` | Categories the animation belongs to, for example `abilities` or `motion-capture` |
| `loop` | Whether the animation is meant to loop |
| `root_motion` | Whether the clip moves the root bone through space |
| `frame_count` | Number of frames |
| `duration` | Length in seconds |

### Errors

Unknown rigs or routes return the site's normal HTTP `404` page (not JSON).

### CORS

Every `/api` response includes `Access-Control-Allow-Origin: *`, so the API can be called from JavaScript on any website:

```js
const rigs = await fetch('https://app.mesh2motion.org/api/rigs.json').then(r => r.json())
```


## How it works

The API is generated, not served by code. `src/api/StaticApi.ts` builds the JSON from `RigConfig` (`src/lib/RigConfig.ts`), and a Vite plugin (`src/api/vite-plugin-static-api.ts`) writes the files into `dist/api/` on every `npm run build`. Cloudflare serves them as ordinary static assets, so no worker runs for API requests. `static/_headers` adds the CORS and cache headers.

`RigConfig` is also what the app itself uses, so the API never needs its own data. Adding a rig or variation to the config makes it show up in the API on the next build.

Only fields that are useful to outside callers are returned. Values used inside the app, such as `pelvis_position_scale`, `expandArms` and the position tracking bone, are left out on purpose.

### URL prefix (`M2M_API_BASE_URL`)

The URLs inside the JSON are built from the `M2M_API_BASE_URL` environment variable at build time:

| Value | Result |
|---|---|
| not set | root-relative, e.g. `/assets/fox/model.glb` |
| `https://app.mesh2motion.org` | absolute, e.g. `https://app.mesh2motion.org/assets/fox/model.glb` |

Set it to the public address of the deployment when other sites will consume the API. Root-relative URLs only work for callers on the same origin.

### Adding a new endpoint

Add the file to `build_api_files()` in `src/api/StaticApi.ts`, for example `api/rigs/:rig_id/stats.json`, and describe it in `src/api/OpenApiSpec.ts` so it appears in the docs. Keep it free of three.js and browser-only imports, because it runs in node during the build.


## Building and running locally

`npm run dev` serves the same files from memory, so `/api` works while developing:

    curl http://localhost:5173/api/rigs.json

`npm run build` writes them to `dist/api/`. To build with absolute URLs:

    M2M_API_BASE_URL=https://app.mesh2motion.org npm run build

(PowerShell: `$env:M2M_API_BASE_URL='https://app.mesh2motion.org'; npm run build`)


## Deploying

    npm run build
    npx wrangler deploy
