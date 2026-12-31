import { clamp, cos, dot, exp, picture, scene, shader, sin, time, vec2, vec3, vec4 } from 'claude-code/shader'

// Every theme's wallpaper, moving like slow liquid. The Svg under the shader is
// the wallpaper; each pixel reads it a little way off, by an amount that
// drifts, and a soft band of light crosses it about every twenty seconds.
// Nothing here flashes: the drift is under two hundredths of the window.

const flow = picture(p => {
  const at = vec2((p.uv - 0.5) * 0.93 + 0.5)
  const t = time * 0.32
  const drift = vec2(
    sin(at.y * 4.2 + t) + 0.55 * sin(at.y * 7.1 - at.x * 3.3 + t * 1.4),
    cos(at.x * 3.7 - t * 0.9) + 0.55 * sin(at.x * 6.3 + at.y * 4.1 + t * 1.2),
  )
  const c = vec3(scene.sample(vec2(at + drift * 0.012)).rgb)
  const along = sin((at.x * 0.85 + at.y * 0.5) * 2.6 - time * 0.3)
  const band = exp((along - 1) * 6)
  const light = dot(c, vec3(0.3, 0.59, 0.11))

  return vec4(vec3(clamp(c * (1 + band * (0.05 + 0.16 * light)), 0, 1)), 1)
})

export default shader({ fps: 30, passes: [flow] })
