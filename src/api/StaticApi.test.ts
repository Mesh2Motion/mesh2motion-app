import { describe, expect, it } from 'vitest'
import { build_api_files } from './StaticApi'
import { RigConfig } from '../lib/RigConfig'

describe('build_api_files', () => {
  it('writes a list, one file per rig, and one variations file per rig', () => {
    const files = build_api_files()
    const paths = Object.keys(files)
    expect(paths).toContain('api/rigs.json')
    for (const rig of RigConfig.all) {
      expect(paths).toContain(`api/rigs/${rig.skeleton_type}.json`)
      expect(paths).toContain(`api/rigs/${rig.skeleton_type}/variations.json`)
      expect(paths).toContain(`api/rigs/${rig.skeleton_type}/animations.json`)
    }
    expect(paths).toHaveLength(3 + RigConfig.all.length * 3)
  })

  it('uses root-relative URLs when no base url is given', () => {
    const rigs = JSON.parse(build_api_files()['api/rigs.json'])
    expect(rigs[0].model_url).toMatch(/^\/assets\//)
    expect(rigs[0].variations_url).toBe(`/api/rigs/${rigs[0].id}/variations.json`)
  })

  it('prefixes URLs with the base url and ignores a trailing slash', () => {
    const rigs = JSON.parse(build_api_files('https://example.com/')['api/rigs.json'])
    expect(rigs[0].model_url.startsWith('https://example.com/assets/')).toBe(true)
    expect(rigs[0].variations_url).toBe(`https://example.com/api/rigs/${rigs[0].id}/variations.json`)
  })

  it('does not expose app-internal fields', () => {
    const text = Object.values(build_api_files()).join('')
    expect(text).not.toContain('pelvis_position_scale')
    expect(text).not.toContain('expandArms')
  })

  it('writes an OpenAPI spec listing every rig id, and a docs page that loads it', () => {
    const files = build_api_files('https://example.com')
    const spec = JSON.parse(files['api/openapi.json'])
    expect(spec.servers[0].url).toBe('https://example.com')
    expect(spec.paths['/api/rigs/{rig_id}.json'].get.parameters[0].schema.enum).toEqual(RigConfig.all.map(r => r.skeleton_type))
    expect(files['api/index.html']).toContain('./openapi.json')
  })

  it('lists every animation of a rig with a URL to its GLB', () => {
    const rig = RigConfig.all[0]
    const animations = JSON.parse(build_api_files('https://example.com')[`api/rigs/${rig.skeleton_type}/animations.json`])
    expect(animations).toHaveLength(rig.animations.length)
    expect(animations[0]).toMatchObject({ name: rig.animations[0].name, duration: rig.animations[0].duration })
    expect(animations[0].model_url.startsWith('https://example.com/assets/')).toBe(true)
    const rigs = JSON.parse(build_api_files()['api/rigs.json'])
    expect(rigs[0].animation_count).toBe(rig.animations.length)
  })
})
