import { RigConfig } from '../lib/RigConfig'
import { type ModelVariation } from '../lib/interfaces/ModelVariation'
import { type RigConfigEntry } from '../lib/interfaces/RigConfigEntry'
import { type RigAnimation } from '../lib/interfaces/RigAnimation'
import { build_docs_page, build_openapi_spec } from './OpenApiSpec'

/**
 * Public read-only API, generated as static JSON files at build time (and served by the Vite dev server).
 * Data comes straight from RigConfig so the API always matches what the app uses.
 *
 * api/rigs.json                        list of rigs
 * api/rigs/:rig_id.json                a single rig
 * api/rigs/:rig_id/variations.json     3D model variations for a rig
 * api/rigs/:rig_id/animations.json    animation clips for a rig
 * api/openapi.json                    OpenAPI description of the above
 * api/index.html                      documentation page (served at /api/)
 *
 * Keep this file free of three.js and browser-only imports. It runs in node during the build.
 */

export const API_FOLDER = 'api'

/** Map of published path (relative to the site root) to the JSON text of that file */
export type ApiFiles = Record<string, string>

/**
 * Builds every API file in memory. Called by the Vite plugin for both build and dev.
 * @param base_url Prefix for every URL in the responses, e.g. 'https://app.mesh2motion.org'.
 * Empty string gives root-relative URLs like '/assets/fox/model.glb'.
 */
export function build_api_files (base_url: string = '', rigs: RigConfigEntry[] = RigConfig.all): ApiFiles {
  const base = base_url.replace(/\/+$/, '')
  const files: ApiFiles = {}

  files[`${API_FOLDER}/rigs.json`] = to_json(rigs.map(rig => rig_summary(rig, base)))

  files[`${API_FOLDER}/openapi.json`] = to_json(build_openapi_spec(rigs, base))
  files[`${API_FOLDER}/index.html`] = build_docs_page()

  for (const rig of rigs) {
    const rig_path = `${API_FOLDER}/rigs/${rig.skeleton_type}`
    files[`${rig_path}.json`] = to_json(rig_summary(rig, base))
    files[`${rig_path}/animations.json`] = to_json(rig.animations.map(a => animation_summary(a, base)))
    files[`${rig_path}/variations.json`] = to_json(rig.model_variations.map(v => variation_summary(v, base)))
  }

  return files
}

// Public fields for one rig. Used for both the rig list and the single-rig file.
function rig_summary (rig: RigConfigEntry, base: string): Record<string, unknown> {
  return {
    id: rig.skeleton_type,
    display_name: rig.rig_display_name,
    model_url: asset_url(rig.model_file, base),
    rig_url: asset_url(rig.rig_file, base),
    skeleton_template_image_url: asset_url(rig.skeleton_template_image_url, base),
    variation_count: rig.model_variations.length,
    variations_url: `${base}/${API_FOLDER}/rigs/${rig.skeleton_type}/variations.json`,
    animation_count: rig.animations.length,
    animations_url: `${base}/${API_FOLDER}/rigs/${rig.skeleton_type}/animations.json`
  }
}

// Public fields for one model variation. Internal app values (pelvis scale, arm expansion) are left out.
function variation_summary (variation: ModelVariation, base: string): Record<string, unknown> {
  return {
    id: variation.name,
    display_name: variation.display_name,
    model_url: asset_url(variation.model_file, base),
    preview_image_url: asset_url(variation.preview_image, base),
    license: variation.license,
    attribution: variation.attribution
  }
}

// Public fields for one animation clip. Each clip is its own GLB file.
function animation_summary (animation: RigAnimation, base: string): Record<string, unknown> {
  return {
    name: animation.name,
    model_url: asset_url(animation.file, base),
    tags: animation.tags,
    loop: animation.loop,
    root_motion: animation.root_motion,
    frame_count: animation.frame_count,
    duration: animation.duration
  }
}

// config paths are relative to the static root, so they map directly onto the site root
function asset_url (static_path: string, base: string): string {
  return `${base}/${encodeURI(static_path)}`
}

// Pretty-printed so the files are readable when opened directly, with a trailing newline.
function to_json (data: unknown): string {
  return JSON.stringify(data, null, 2) + '\n'
}
