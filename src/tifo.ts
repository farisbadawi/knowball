/**
 * A stand full of people holding coloured cards, the way fans spell out words before a big match.
 * One quad and one shader. The processor only decides which card each person holds and when they turn it.
 */
import { block, type Block } from './block'
import { mix, rgb, type Theme } from './color'
import type { Kit } from './kit'

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`
const FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp usampler2D;
uniform vec2 uRes; uniform vec2 uCell; uniform vec2 uFade; uniform vec3 uPal[10]; uniform vec3 uSmokeCol; uniform vec3 uPtr;
uniform float uDpr, uNow, uBow, uEnergy, uSmoke, uWave, uFlash; uniform ivec2 uGrid;
uniform usampler2D uFace; uniform sampler2D uStart; out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 4; i++){ s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
void main(){
  vec2 size = uRes / uDpr, p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr, at = p;
  float side = (p.x / size.x - .5) * 2.; p.y += uBow * side * side;
  vec2 id = floor(p / uCell), q = fract(p / uCell) - .5; float r = hash(id), r2 = hash(id + 41.7), px = 1. / (uCell.x * uDpr);
  ivec2 g = clamp(ivec2(id), ivec2(0), uGrid - 1);
  float front = (uNow - uWave) * 1.15 - .12, w = exp(-pow((p.x / size.x - front) * 7., 2.));
  q.y += sin(uNow * (1.1 + r * 1.7) + r2 * 6.28) * .022 + w * .32 + uEnergy * abs(sin(uNow * 6.4 + r * 2.4 + id.x * .21)) * .17;
  // the person
  vec3 dark = mix(uPal[0], vec3(0.), .1), shirt = r < .42 ? uPal[1] * .74 : r < .6 ? uPal[3] * .8 : r < .74 ? vec3(.78) : r < .88 ? vec3(.12, .13, .16) : uPal[2] * .72;
  vec3 skin = mix(vec3(.29, .18, .12), vec3(.82, .62, .48), r2);
  vec3 col = dark; float body = length((q - vec2(0., .52)) * vec2(1., 1.18)) - .43, head = length((q - vec2((r - .5) * .1, -.1)) * vec2(1.12, 1.)) - .2;
  col = mix(col, shirt * (.86 - q.y * .3), smoothstep(px, -px, body)); col = mix(col, (r2 > .8 ? shirt * 1.05 : skin) * (.82 - q.y * .8), smoothstep(px, -px, head));
  col *= .8;
  // the card
  uvec4 f = texelFetch(uFace, g, 0); float t = clamp((uNow - texelFetch(uStart, g, 0).r) / .46, 0., 1.); t = t * t * (3. - 2. * t);
  float ang = t * 3.14159, d = length(at - uPtr.xy), lift = uPtr.z * exp(-d * d / 9000.); uint face = ang < 1.5708 ? f.r : f.g;
  float open = abs(cos(ang)); if (face % 5u != 0u) open *= 1. - lift * (.5 + .5 * sin(d * .075 - uNow * 9.)) * .8;
  float tilt = (r2 - .5) * .13, cs = cos(tilt), sn = sin(tilt); vec2 k = mat2(cs, -sn, sn, cs) * (q + vec2(0., .02)); float edge = .462;
  float card = smoothstep(px, -px, abs(k.x) - edge) * smoothstep(px, -px, abs(k.y) - edge * open) * (face % 5u == 0u ? 0. : 1.);
  vec3 c = uPal[face] * (.965 + (r - .5) * .1 - k.y * .09 + sin(ang) * .3 + lift * .16 + w * .16);
  c += pow(max(0., sin((at.x + at.y * .5) / 380. - uNow * .55)), 14.) * .055;
  c = mix(c, c * .8, smoothstep(.36, .5, k.y / max(open, .01)) * .55);
  col = mix(col, c, card);
  // somebody in the stand takes a photo
  float tick = uNow * 3. + r * 9., pop = step(1. - uFlash, hash(id + floor(tick) * 17.13)); col += pop * exp(-fract(tick) * 7.) * vec3(1., .98, .92) * .95 * exp(-dot(q, q) * 7.);
  if (uSmoke > .01) { float up = 1. - at.y / size.y, n = fbm(vec2(at.x / 210. + uNow * .05, at.y / 170. + uNow * .42)), n2 = fbm(vec2(at.x / 90. - uNow * .08, at.y / 80. + uNow * .7)); float m = smoothstep(.2, .78, n * 1.05 + n2 * .28 - up * .8 + uSmoke * .32) * uSmoke; col = mix(col, uSmokeCol * (.72 + n2 * .75), m * .66); }
  float a = (uFade.x > 0. ? smoothstep(0., uFade.x, at.y) : 1.) * (uFade.y > 0. ? smoothstep(0., uFade.y, size.y - at.y) : 1.);
  o = vec4(clamp(col, 0., 1.) * a, a);
}`

export type Box = { x0: number; x1: number; y0: number; y1: number }
export type Look = { cell: number; bow: number; top: number; bottom: number; box: Box }
const STRETCH = ['ultra-condensed', 'extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded', 'extra-expanded']
const v3 = (h: string) => rgb(h).map(v => v / 255)

export class Stand {
  gl: WebGL2RenderingContext; prog: WebGLProgram; u: Record<string, WebGLUniformLocation | null> = {}; faceTex; startTex
  cols = 0; rows = 0; from = new Uint8Array(0); to = new Uint8Array(0); start = new Float32Array(0); set = 0; pal: string[][] = [[], []]
  now = 0; word = ''; up = 1; energy = 0; goalEnergy = 0; smoke = 0; goalSmoke = 0; wave = -9; ptr = [0, 0, 0]; goalPtr = 0; busy = 0; w = 0; h = 0; dpr = 1; smokeCol = '#ffffff'; pattern = 'plain'
  constructor(public cv: HTMLCanvasElement, public look: Look) {
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2'); this.gl = gl
    const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) ?? 'shader'); return x }
    const p = this.prog = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p)
    for (const n of ['uRes', 'uCell', 'uFade', 'uPal', 'uSmokeCol', 'uPtr', 'uDpr', 'uNow', 'uBow', 'uEnergy', 'uSmoke', 'uWave', 'uFlash', 'uGrid', 'uFace', 'uStart']) this.u[n] = gl.getUniformLocation(p, n)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0)
    const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t }
    this.faceTex = tex(); this.startTex = tex(); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.uniform1i(this.u.uFace, 0); gl.uniform1i(this.u.uStart, 1)
  }
  /** New team, new cards. The old colours stay in people's hands until each one turns theirs over. */
  dress(kit: Kit, t: Theme) {
    const second = [kit.trim, kit.sleeve, kit.mark].find(c => c !== kit.body) ?? t.ink, accent = mix(t.wall, '#000000', .38), next = [mix(t.wall, '#000000', .62), t.wall, t.ink, accent, mix(t.wall, second, .13)]
    if (this.pal[this.set].join() === next.join()) return
    this.set ^= 1; this.pal[this.set] = next; if (!this.pal[this.set ^ 1].length) this.pal[this.set ^ 1] = next; this.pattern = kit.pattern; this.smokeCol = mix(t.wall, '#ffffff', .5)
  }
  size() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight, dpr = Math.min(1.6, devicePixelRatio || 1, Math.sqrt(2.1e6 / (w * h || 1))); if (!w || !h) return false; if (w === this.w && h === this.h && dpr === this.dpr) return true
    this.w = w; this.h = h; this.dpr = dpr; this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.gl.viewport(0, 0, this.cv.width, this.cv.height)
    const c = this.look.cell, cols = Math.ceil(w / c), rows = Math.ceil((h + this.look.bow) / (c * 1.14)); if (cols === this.cols && rows === this.rows) return true
    const first = !this.cols; this.cols = cols; this.rows = rows; const n = cols * rows; this.from = new Uint8Array(n); this.to = new Uint8Array(n); this.start = new Float32Array(n).fill(-99); const faces = this.faces()
    if (first) { this.from.fill(this.set * 5); this.to.set(this.from) } else { this.from.set(faces); this.to.set(faces) } this.push(); return true
  }
  /** Who holds which card. 0 no card, 1 wall colour, 2 letter, 3 the shadow of a letter, 4 the shirt's stripe. */
  faces() {
    const { cols, rows, word, up } = this, out = new Uint8Array(cols * rows), base = this.set * 5, { box } = this.look, c = document.createElement('canvas'); c.width = cols; c.height = rows
    const x = c.getContext('2d', { willReadFrequently: true })!; let ink: Uint8ClampedArray | null = null
    if (word) {
      const X0 = box.x0 * cols, W = (box.x1 - box.x0) * cols, Y0 = box.y0 * rows, H = (box.y1 - box.y0) * rows; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'
      // Plenty of cards to a letter: use the site's own lettering. Too few: use the block alphabet, on two lines if that reads better.
      const w = word.split(' '), put = (b: Block, y: number, h: number) => { const x0 = Math.round(X0 + (W - b.w) / 2), y0 = Math.round(y + (h - b.h) / 2); for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (b.at(i, j)) x.fillRect(x0 + i, y0 + j, 1, 1) }
      if (W / word.length >= (/\d/.test(word) ? 23 : 14) && H >= 13) {      // any lower and the gaps in an S close up
        const set = (st: string, z: number) => { x.font = `850 ${z}px "Anybody Variable", "Arial Narrow", sans-serif`; Object.assign(x, { fontStretch: st }) }
        set('normal', 100); const z = H / (x.measureText('H').actualBoundingBoxAscent / 100 || .7); let best = STRETCH[0]; for (const st of STRETCH) { set(st, z); if (x.measureText(word).width <= W) best = st }
        set(best, z); const m = x.measureText(word).width, k = Math.min(1.12, W / m), tall = k < .72 ? k / .72 : 1; x.save(); x.translate(X0 + (W - m * k) / 2, Y0 + (H + H * tall) / 2); x.scale(k, tall); x.fillText(word, 0, 0); x.restore()
      } else {
        const whole = block(word, Math.floor(W), H), size = (b: Block | null) => b ? Math.min(b.h, b.wide * 1.9) : 0, lh = Math.floor((H - 2) / 2); let two: Block[] | null = null, best = size(whole) * 1.1
        for (let n = 1; n < w.length; n++) { const t = [block(w.slice(0, n).join(' '), Math.floor(W), lh), block(w.slice(n).join(' '), Math.floor(W), lh)]; if (t[0] && t[1] && Math.min(size(t[0]), size(t[1])) > best) { best = Math.min(size(t[0]), size(t[1])); two = [t[0], t[1]] } }
        if (two) { put(two[0], Y0, lh); put(two[1], Y0 + H - lh, lh) } else if (whole) put(whole, Y0, H)
      }
      ink = x.getImageData(0, 0, cols, rows).data
    }
    const on = (i: number, j: number) => !!ink && i >= 0 && j >= 0 && i < cols && j < rows && ink[(j * cols + i) * 4 + 3] > 118, drop = this.look.cell > 9 ? 2 : 1, wide = Math.max(3, Math.round(66 / this.look.cell))
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const stripe = /stripe|pins|side|halves/.test(this.pattern) ? Math.floor(i / wide) % 2 : /hoop|band/.test(this.pattern) ? Math.floor(j / wide) % 2 : /check|quarter/.test(this.pattern) ? (Math.floor(i / wide) + Math.floor(j / wide)) % 2 : 0
      const f = on(i, j) ? 2 : on(i - drop, j - drop) || drop > 1 && on(i - 1, j - 1) ? 3 : stripe ? 4 : 1, h = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453) % 1
      out[j * cols + i] = base + (f === 2 || h < up ? f : 0)
    }
    return out
  }
  /** Everyone turns to the new picture, starting from one spot and spreading out. */
  show(word: string, { up = 1, at = [.5, .8], speed = 1.5, now = false }: { up?: number; at?: [number, number]; speed?: number; now?: boolean } = {}) {
    this.word = word; this.up = up; if (!this.cols) return; const f = this.faces(), { cols, rows } = this, t = this.now; let last = 0
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i, cur = t > this.start[k] + .23 ? this.to[k] : this.from[k]; if (cur === f[k]) { if (this.to[k] !== f[k]) { this.from[k] = this.to[k] = f[k]; this.start[k] = -99 } continue }
      const d = Math.hypot(i / cols - at[0], (j / rows - at[1]) * rows / cols), s = now ? -99 : t + d / speed + Math.random() * .13; this.from[k] = cur; this.to[k] = f[k]; this.start[k] = s; last = Math.max(last, s)
    }
    this.busy = last + .5; this.push()
  }
  push() {
    const gl = this.gl, n = this.cols * this.rows, both = new Uint8Array(n * 2); for (let i = 0; i < n; i++) { both[i * 2] = this.from[i]; both[i * 2 + 1] = this.to[i] }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.faceTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8UI, this.cols, this.rows, 0, gl.RG_INTEGER, gl.UNSIGNED_BYTE, both)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.startTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, this.cols, this.rows, 0, gl.RED, gl.FLOAT, this.start)
  }
  get lively() { return this.now < this.busy || this.energy > .04 || this.smoke > .02 || this.ptr[2] > .02 || this.now - this.wave < 1.3 }
  draw(dt: number, still = false) {
    if (!this.size() || !this.pal[0].length) return; const { gl, u, look } = this; this.now += dt; const e = 1 - Math.exp(-dt * 3.2); this.energy += (this.goalEnergy - this.energy) * e; this.smoke += (this.goalSmoke - this.smoke) * e * .6; this.ptr[2] += (this.goalPtr - this.ptr[2]) * (1 - Math.exp(-dt * 5))
    gl.uniform2f(u.uRes, this.cv.width, this.cv.height); gl.uniform2f(u.uCell, this.w / this.cols, look.cell * 1.14); gl.uniform2f(u.uFade, look.top, look.bottom); gl.uniform3fv(u.uPal, new Float32Array([...this.pal[0], ...this.pal[1]].flatMap(v3))); gl.uniform3fv(u.uSmokeCol, v3(this.smokeCol)); gl.uniform3f(u.uPtr, this.ptr[0], this.ptr[1], this.ptr[2])
    gl.uniform1f(u.uDpr, this.dpr); gl.uniform1f(u.uNow, this.now); gl.uniform1f(u.uBow, look.bow); gl.uniform1f(u.uEnergy, still ? 0 : this.energy); gl.uniform1f(u.uSmoke, still ? 0 : this.smoke); gl.uniform1f(u.uWave, this.wave); gl.uniform1f(u.uFlash, still ? 0 : .00035 + this.energy * .0022); gl.uniform2i(u.uGrid, this.cols, this.rows)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  free() { this.gl.getExtension('WEBGL_lose_context')?.loseContext() }
}
