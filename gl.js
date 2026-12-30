// The little bit of WebGL that both pictures need.
export function setup(canvas, frag, opts) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power', ...opts })
  if (!gl) return null
  const make = (type, src) => {
    const s = gl.createShader(type)
    gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    return s
  }
  const p = gl.createProgram()
  gl.attachShader(p, make(gl.VERTEX_SHADER, `#version 300 es
void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(v,0,1);}`))
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, frag))
  gl.linkProgram(p); gl.useProgram(p)
  const at = {}
  const u = n => at[n] ??= gl.getUniformLocation(p, n)
  return { gl, u, draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3) }
}
export function texture(gl, unit, src, { mips, near, w, h, fmt } = {}) {
  const t = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  if (w) gl.texImage2D(gl.TEXTURE_2D, 0, fmt === 1 ? gl.R8 : gl.RGBA8, w, h, 0, fmt === 1 ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, src)
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src)
  const f = near ? gl.NEAREST : gl.LINEAR
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : f)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  if (mips) gl.generateMipmap(gl.TEXTURE_2D)
  return t
}
export const calm = matchMedia('(prefers-reduced-motion: reduce)')
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
