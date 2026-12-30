/** Real cloth shirts in WebGL2. Physics runs on the CPU (a small mass and spring sheet), fabric shading on the GPU. */
import { paint, paths, VW, VH, type Kit, type Print, type ShapeId } from './kit'

const NX = 24, NY = 27, N = NX * NY
const PX = 1.06 // the sheet is slightly larger than the drawing so edges never clip
const SW = 200, SH = 224 // size of the shape map

// ---------------------------------------------------------------- shape maps
type ShapeMap = { data: Float32Array; solid: Uint8Array; puff: Float32Array }
const shapeCache = new Map<ShapeId, ShapeMap>()
const blur = (src: Float32Array, w: number, h: number, r: number) => {
  const out = new Float32Array(src), tmp = new Float32Array(src.length)
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += out[y * w + Math.max(0, Math.min(w - 1, x))]; for (let x = 0; x < w; x++) { tmp[y * w + x] = s / (2 * r + 1); s += out[y * w + Math.min(w - 1, x + r + 1)] - out[y * w + Math.max(0, x - r)] } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += tmp[Math.max(0, Math.min(h - 1, y)) * w + x]; for (let y = 0; y < h; y++) { out[y * w + x] = s / (2 * r + 1); s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x] } }
  }
  return out
}
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v }
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const ridge = (v: number, p: number) => Math.pow(.5 + .5 * Math.sin(v), p)

function shapeMap(id: ShapeId): ShapeMap {
  const hit = shapeCache.get(id); if (hit) return hit
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH
  const c = cv.getContext('2d', { willReadFrequently: true })!
  c.setTransform(SW / (VW * PX), 0, 0, SH / (VH * PX), SW * (PX - 1) / 2 / PX, SH * (PX - 1) / 2 / PX)
  c.fillStyle = '#fff'; c.fill(new Path2D(paths(id, 'back').all))
  const px = c.getImageData(0, 0, SW, SH).data, a = new Float32Array(SW * SH)
  for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3] / 255
  c.clearRect(-20, -20, 300, 300); c.fill(new Path2D(paths(id, 'back').body))
  const bpx = c.getImageData(0, 0, SW, SH).data
  const tight = blur(a, SW, SH, 2), mid = blur(a, SW, SH, 6), wide = blur(a, SW, SH, 11)
  const long = id === 'sweater' || id === 'suit'
  const data = new Float32Array(SW * SH * 4)
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const i = y * SW + x, X = (x + .5) / SW * VW * PX - VW * (PX - 1) / 2, Y = (y + .5) / SH * VH * PX - VH * (PX - 1) / 2
    const edge = smooth(.5, 1, tight[i]) * .35 + smooth(.42, 1, mid[i]) * .65
    let w = 0
    const body = bpx[i * 4 + 3] > 128
    if (body) {
      // Folds fall from each armpit toward the waist, then settle into long vertical drapes.
      for (const f of [0, 1]) {
        const xx = f ? VW - X : X, dx = xx - 47, dy = Y - 84, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx)
        w += ridge(an * 9 + noise(X * .05 + f * 9, Y * .05) * 2.6 + f, 2.4) * Math.exp(-r / 38) * 1.05 * smooth(2, 16, r)
      }
      const warp = noise(X * .022 + 3, Y * .012) * 5.5 + noise(X * .05, Y * .02 + 7) * 1.4
      w += ridge(X * .15 + warp, 2.2) * smooth(80, 175, Y) * .95
      w += ridge(X * .33 + warp * 1.7 + 2, 3) * smooth(110, 215, Y) * .28
      // A soft pull across the chest from the hanger.
      w += ridge((Y - Math.abs(X - 100) * .55) * .2 + noise(X * .03, Y * .03) * 3, 3) * smooth(82, 40, Y) * .22
    } else {
      const f = X > 100, xx = f ? VW - X : X, u = Y - 30 + (45 - xx) * .3
      w += ridge(u * (long ? .2 : .24) + (xx * .12) + noise(X * .06, Y * .05) * 4, 2.2) * smooth(8, 30, u) * (long ? .85 : .5)
      w += ridge((xx + Y * .28) * .35 + noise(X * .05, Y * .04) * 3, 2.4) * .3
    }
    w += (noise(X * .11, Y * .085) - .5) * .1 + (noise(X * .24, Y * .2) - .5) * .05
    data[i * 4] = edge; data[i * 4 + 1] = w; data[i * 4 + 2] = wide[i]; data[i * 4 + 3] = a[i]
  }
  // Which cells of the sheet carry fabric.
  const near = blur(a, SW, SH, 2), solid = new Uint8Array((NX - 1) * (NY - 1)), puff = new Float32Array(N)
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
    let on = 0
    for (let y = Math.floor(j / (NY - 1) * SH); y < Math.ceil((j + 1) / (NY - 1) * SH) && !on; y++) for (let x = Math.floor(i / (NX - 1) * SW); x < Math.ceil((i + 1) / (NX - 1) * SW); x++) if (near[y * SW + x] > .04) { on = 1; break }
    solid[j * (NX - 1) + i] = on
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) puff[j * NX + i] = smooth(.35, 1, wide[Math.min(SH - 1, Math.round(j / (NY - 1) * SH)) * SW + Math.min(SW - 1, Math.round(i / (NX - 1) * SW))])
  const out = { data, solid, puff }; shapeCache.set(id, out); return out
}

// ---------------------------------------------------------------- physics
/** One hanging shirt. Positions are relative to the hook, in drawing units, y pointing down. */
export class Sheet {
  p = new Float32Array(N * 3); q = new Float32Array(N * 3); rest = new Float32Array(N * 2)
  pin = new Float32Array(N); links: number[] = []; len: number[] = []; nrm = new Float32Array(N * 3)
  yaw = 0; swing = 0; vswing = 0; x = 0; vx = 0; lastX = 0; lastYaw = 0; map: ShapeMap; t = Math.random() * 50
  constructor(public shape: ShapeId) {
    this.map = shapeMap(shape)
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, X = (i / (NX - 1) - .5) * VW * PX, Y = (j / (NY - 1) - .5) * VH * PX + VH / 2
      this.rest[k * 2] = X; this.rest[k * 2 + 1] = Y
      this.p[k * 3] = this.q[k * 3] = X; this.p[k * 3 + 1] = this.q[k * 3 + 1] = Y
      // The hanger holds the shoulders and neck.
      const ax = Math.abs(X); if (ax < 54 && Y < 14 + ax * .3 + 9) this.pin[k] = 1
      else if (ax < 60 && Y < 14 + ax * .3 + 18) this.pin[k] = .35
    }
    const has = (i: number, j: number) => { for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < NX - 1 && y < NY - 1 && this.map.solid[y * (NX - 1) + x]) return true } return false }
    const add = (i: number, j: number, a: number, b: number) => { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= NX || y >= NY || !has(i, j) || !has(x, y)) return; const k = j * NX + i, l = y * NX + x; this.links.push(k, l); this.len.push(Math.hypot(this.rest[k * 2] - this.rest[l * 2], this.rest[k * 2 + 1] - this.rest[l * 2 + 1])) }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { add(i, j, 1, 0); add(i, j, 0, 1); add(i, j, 1, 1); add(i, j, -1, 1); add(i, j, 2, 0); add(i, j, 0, 2) }
    this.settle()
  }
  settle(n = 90) { for (let i = 0; i < n; i++) this.step(1 / 60, 0) }
  /** Advance by dt. `wind` pushes the cloth out of the wall. */
  step(dt: number, wind: number, gx = 0) {
    const { p, q, pin, rest, links, len } = this
    this.t += dt
    const ax = (this.x - this.lastX) / dt, acc = (ax - this.vx) / dt; this.vx = ax; this.lastX = this.x
    this.vswing += (-Math.max(-9000, Math.min(9000, acc)) * .00045 * 6 - this.swing * 34 - this.vswing * 2.6) * dt; this.swing += this.vswing * dt
    this.swing = Math.max(-.6, Math.min(.6, this.swing))
    const cs = Math.cos(this.swing), sn = Math.sin(this.swing), cy = Math.cos(this.yaw), sy = Math.sin(this.yaw)
    // Carry the cloth round with the hanger, the hem a little behind, so a fast turn never wrings it.
    const turn = this.yaw - this.lastYaw; this.lastYaw = this.yaw
    if (turn) for (let k = 0; k < N; k++) {
      if (pin[k] === 1) continue
      const a = k * 3, d = Math.abs(turn) > .6 ? turn : turn * (1 - .13 * Math.min(1, Math.max(0, rest[k * 2 + 1] / VH))), c = Math.cos(d), s = Math.sin(d)
      for (const v of [p, q]) { const x = v[a], z = v[a + 2]; v[a] = x * c + z * s; v[a + 2] = z * c - x * s }
    }
    const g = 900 * dt * dt, drag = .975, wx = Math.sin(this.t * 1.3) * .5 + Math.sin(this.t * 2.9 + 1) * .3
    for (let k = 0; k < N; k++) {
      const a = k * 3, X = rest[k * 2], Y = rest[k * 2 + 1]
      const hx = X * cs - Y * sn, hy = X * sn + Y * cs, tx = hx * cy, tz = -hx * sy
      if (pin[k] === 1) { q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2]; p[a] = tx; p[a + 1] = hy; p[a + 2] = tz; continue }
      const vx = (p[a] - q[a]) * drag, vy = (p[a + 1] - q[a + 1]) * drag, vz = (p[a + 2] - q[a + 2]) * drag
      q[a] = p[a]; q[a + 1] = p[a + 1]; q[a + 2] = p[a + 2]
      const w = (wind + wx * 6) * dt * dt * (Y / VH) * (1 + .5 * Math.sin(X * .05 + this.t * 2.1 + Y * .03))
      p[a] += vx + (sy * w * 8 - acc * .00012 * dt) + gx * dt * dt; p[a + 1] += vy + g; p[a + 2] += vz + cy * w * 8
      // Fabric remembers its cut: a light pull home keeps the silhouette readable.
      const hold = pin[k] ? .3 : .028; p[a] += (tx - p[a]) * hold; p[a + 1] += (hy - p[a + 1]) * hold; p[a + 2] += (tz - p[a + 2]) * hold
    }
    for (let it = 0; it < 4; it++) for (let l = 0, n = len.length; l < n; l++) {
      const a = links[l * 2] * 3, b = links[l * 2 + 1] * 3, pa = pin[links[l * 2]] === 1 ? 0 : 1, pb = pin[links[l * 2 + 1]] === 1 ? 0 : 1; if (!(pa + pb)) continue
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, f = (d - len[l]) / d / (pa + pb) * .9
      p[a] += dx * f * pa; p[a + 1] += dy * f * pa; p[a + 2] += dz * f * pa; p[b] -= dx * f * pb; p[b + 1] -= dy * f * pb; p[b + 2] -= dz * f * pb
    }
  }
  normals() {
    const { p, nrm } = this
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const l = (j * NX + Math.max(0, i - 1)) * 3, r = (j * NX + Math.min(NX - 1, i + 1)) * 3, u = (Math.max(0, j - 1) * NX + i) * 3, d = (Math.min(NY - 1, j + 1) * NX + i) * 3
      const ax = p[r] - p[l], ay = p[r + 1] - p[l + 1], az = p[r + 2] - p[l + 2], bx = p[d] - p[u], by = p[d + 1] - p[u + 1], bz = p[d + 2] - p[u + 2]
      const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, m = Math.hypot(x, y, z) || 1, k = (j * NX + i) * 3
      nrm[k] = x / m; nrm[k + 1] = y / m; nrm[k + 2] = z / m
    }
  }
}

// ---------------------------------------------------------------- shading
const VS = `#version 300 es
in vec3 aPos; in vec3 aNrm; in vec2 aUv; in float aPuff;
uniform vec4 uCam; uniform vec3 uOrg; uniform float uScale, uThick, uShadow; uniform vec2 uOff;
out vec2 vUv; out vec3 vN; out vec3 vP;
void main(){
  vec3 n = aNrm; vec3 p = aPos + n * aPuff * uThick;
  if(uShadow > 0.) { p.z = -46.; p.x += uOff.x * (1. + clamp(aPos.z * .012, -.45, .45)); p.y += uOff.y; }
  p = p * uScale + uOrg; vUv = aUv; vN = n; vP = p;
  float w = 1. - p.z / uCam.z;
  gl_Position = vec4((p.x) / uCam.x, -(p.y) / uCam.y, 0., w);
}`
const FS = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vN; in vec3 vP; out vec4 o;
uniform sampler2D uTex, uMap; uniform float uSide, uShadow, uFade, uDark, uDetail; uniform vec3 uWall;
void main(){
  if(uShadow > 0.){ float a = texture(uMap, vUv).b; a = smoothstep(.04, 1., a); o = vec4(0.,0.,0., a * uShadow * uFade); return; }
  vec2 tuv = uSide > 0. ? vUv : vec2(1. - vUv.x, vUv.y);
  vec4 t = texture(uTex, tuv); if(t.a < .004) discard;
  vec3 c = t.rgb / t.a; c = pow(c, vec3(2.2));
  vec2 e = vec2(1./200., 1./224.);
  vec4 m = texture(uMap, vUv);
  vec2 dx = texture(uMap, vUv + vec2(e.x, 0.)).rg - texture(uMap, vUv - vec2(e.x, 0.)).rg;
  vec2 dy = texture(uMap, vUv + vec2(0., e.y)).rg - texture(uMap, vUv - vec2(0., e.y)).rg;
  vec2 g = vec2(dx.x * 1.5 + dx.y * 2.7, dy.x * 1.5 + dy.y * 2.7);
  // Knitted mesh, visible only when the shirt is close.
  vec2 w = vUv * vec2(200., 224.) * 1.15; vec2 cell = fract(vec2(w.x + step(1., mod(w.y, 2.)) * .5, w.y)) - .5;
  float hole = smoothstep(.34, .12, length(cell)); float fine = uDetail * (1. - smoothstep(.25, .7, fwidth(w.x)));
  vec3 N = normalize(vN) * uSide;
  vec3 T = normalize(vec3(1., 0., 0.) - N * N.x), B = cross(N, T);
  N = normalize(N - T * g.x - vec3(0., 1., 0.) * g.y);
  vec3 L = normalize(vec3(-.55, -.72, .62)), V = vec3(0., 0., 1.);
  float key = dot(N, L); float wrap = clamp((key + .38) / 1.38, 0., 1.);
  float fill = clamp(dot(N, normalize(vec3(.8, .15, .5))), 0., 1.);
  float ao = mix(.62, 1., smoothstep(.0, .55, m.r)) * mix(.86, 1., clamp(m.g * .9 + .25, 0., 1.));
  float rim = pow(1. - clamp(abs(N.z), 0., 1.), 2.4);
  vec3 H = normalize(L + V); float spec = pow(clamp(dot(N, H), 0., 1.), 22.);
  float lit = (.33 + .88 * wrap * wrap + .2 * fill) * ao;
  float l = dot(c, vec3(.3, .6, .1));
  vec3 bounce = pow(uWall, vec3(2.2)) * (.02 + .055 * rim) * (1. - .55 * l);
  vec3 col = c * lit * 1.02 + bounce + vec3(.020 + .030 * (1. - l)) * rim * 2. + spec * vec3(.055);
  col *= 1. - hole * fine * .22;
  if(uDark > 0.) { col = c * (.10 + .10 * wrap) + bounce * .3; float open = 1. - smoothstep(.45, .8, uDark - 1.); t.a *= vUv.y < .25 ? 1. : open * smoothstep(.55, .9, m.b); }
  col = col / (1. + max(vec3(0.), col - .86) * .55);
  col = pow(max(col, 0.), vec3(1./2.2));
  o = vec4(col * t.a, t.a) * uFade;
}`
const FV = `#version 300 es
in vec2 aQ; uniform vec4 uCam, uBox; uniform float uZ, uRot; uniform vec2 uPiv; out vec2 q; out vec2 px;
void main(){ q = aQ; vec2 p = uBox.xy + aQ * uBox.zw; px = p; vec2 d = p - uPiv; float c = cos(uRot), s = sin(uRot); p = uPiv + vec2(d.x * c - d.y * s, d.x * s + d.y * c); gl_Position = vec4(p.x / uCam.x, -p.y / uCam.y, 0., 1. - uZ / uCam.z); }`
const FF = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float uKind, uAlpha; uniform sampler2D uTex;
void main(){
  if(uKind < .5){ float y = q.y * 2. - 1.; float s = sqrt(max(0., 1. - y * y)); float l = .24 + .62 * pow(max(0., dot(vec2(s, -y), normalize(vec2(.6, .8)))), 1.6) + .5 * pow(max(0., dot(vec2(s, -y), normalize(vec2(.45, .9)))), 40.); o = vec4(vec3(.86, .88, .9) * l, 1.) * uAlpha; }
  else if(uKind < 1.5){ float y = q.y * 2. - 1.; o = vec4(0., 0., 0., (1. - y * y) * (1. - y * y) * uAlpha); }
  else { vec4 t = texture(uTex, q); o = t * uAlpha; }
}`

const compile = (gl: WebGL2RenderingContext, v: string, f: string) => {
  const p = gl.createProgram()!
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) ?? 'shader'); gl.attachShader(p, h) }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link')
  const u: Record<string, WebGLUniformLocation> = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; u[a.name] = gl.getUniformLocation(p, a.name)! }
  return { p, u }
}

export type Skin = { front: WebGLTexture; back: WebGLTexture }

export class Studio {
  gl: WebGL2RenderingContext; cloth; flat; pos; nrm; puffBuf; vao; qvao; idx = new Map<ShapeId, { ib: WebGLBuffer; n: number; all: number }>(); maps = new Map<ShapeId, WebGLTexture>(); hangerTex: WebGLTexture
  w = 1; h = 1; cam: [number, number, number] = [1, 1, 900]; aniso
  constructor(public canvas: HTMLCanvasElement, keep = false) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: keep, powerPreference: 'high-performance' })
    if (!gl) throw new Error('no webgl2')
    this.gl = gl; this.cloth = compile(gl, VS, FS); this.flat = compile(gl, FV, FF)
    gl.getExtension('OES_texture_float_linear'); this.aniso = gl.getExtension('EXT_texture_filter_anisotropic')
    this.vao = gl.createVertexArray()!; gl.bindVertexArray(this.vao)
    const attr = (name: string, size: number, data: Float32Array | null, dyn = false) => { const b = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, b); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); else gl.bufferData(gl.ARRAY_BUFFER, N * size * 4, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); const l = gl.getAttribLocation(this.cloth.p, name); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return b }
    this.pos = attr('aPos', 3, null, true); this.nrm = attr('aNrm', 3, null, true)
    const uv = new Float32Array(N * 2); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { uv[(j * NX + i) * 2] = i / (NX - 1); uv[(j * NX + i) * 2 + 1] = j / (NY - 1) }
    attr('aUv', 2, uv); this.puffBuf = attr('aPuff', 1, null, true)
    this.qvao = gl.createVertexArray()!; gl.bindVertexArray(this.qvao); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const l = gl.getAttribLocation(this.flat.p, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0)
    this.hangerTex = this.upload(hanger()); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST)
  }
  upload(cv: HTMLCanvasElement) {
    const gl = this.gl, t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    return t
  }
  /** Paint a kit into textures for both sides. */
  skin(kit: Kit, size = 768, back: Print = {}, front: Print = {}): Skin {
    const side = (s: 'front' | 'back', pr: Print) => { const cv = document.createElement('canvas'); cv.width = size; cv.height = Math.round(size * VH / VW); const c = cv.getContext('2d')!, k = size / (VW * PX); c.setTransform(k, 0, 0, k, k * VW * (PX - 1) / 2, k * VH * (PX - 1) / 2); paint(c, kit, s, pr); return this.upload(cv) }
    return { front: side('front', front), back: side('back', back) }
  }
  free(s: Skin) { this.gl.deleteTexture(s.front); this.gl.deleteTexture(s.back) }
  private map(id: ShapeId) {
    let t = this.maps.get(id); if (t) return t
    const gl = this.gl, m = shapeMap(id), half = new Float32Array(m.data); t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, SW, SH, 0, gl.RGBA, gl.FLOAT, half)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); this.maps.set(id, t); return t
  }
  private index(id: ShapeId) {
    let e = this.idx.get(id); if (e) return e
    const gl = this.gl, m = shapeMap(id), ix: number[] = []; for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) if (m.solid[j * (NX - 1) + i]) { const a = j * NX + i; ix.push(a, a + 1, a + NX, a + 1, a + NX + 1, a + NX) }
    gl.bindVertexArray(this.vao); const ib = gl.createBuffer()!; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); const n = ix.length
    const all: number[] = []; for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; all.push(a, a + 1, a + NX, a + 1, a + NX + 1, a + NX) }
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([...ix, ...all]), gl.STATIC_DRAW); e = { ib, n, all: all.length }; this.idx.set(id, e); return e
  }
  /** Set the view: how many drawing units fit in the height of the canvas. */
  begin(units: number, dpr = Math.min(2, devicePixelRatio || 1), cw = this.canvas.clientWidth, ch = this.canvas.clientHeight) {
    const gl = this.gl, w = Math.max(1, Math.round(cw * dpr)), h = Math.max(1, Math.round(ch * dpr)); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h }
    this.w = w; this.h = h; this.cam = [units / 2 * w / h, units / 2, 900]; gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
  }
  quad(kind: number, box: [number, number, number, number], z = 0, alpha = 1, rot = 0, piv: [number, number] = [0, 0]) {
    const gl = this.gl, { p, u } = this.flat; gl.useProgram(p); gl.bindVertexArray(this.qvao); gl.uniform4f(u.uCam, ...this.cam, 0); gl.uniform4f(u.uBox, ...box); gl.uniform1f(u.uZ, z); gl.uniform1f(u.uKind, kind); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uRot, rot); gl.uniform2f(u.uPiv, ...piv); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.hangerTex); gl.uniform1i(u.uTex, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  shirt(s: Sheet, skin: Skin, o: { x: number; y: number; z?: number; scale?: number; wall?: [number, number, number]; shadow?: number; fade?: number; hanger?: boolean; detail?: number; near?: number }) {
    const gl = this.gl, { p, u } = this.cloth, z = o.z ?? 0, k = o.scale ?? 1, fade = o.fade ?? 1
    s.normals(); const e = this.index(s.shape)
    const bind = () => { gl.useProgram(p); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e.ib); gl.uniform4f(u.uCam, ...this.cam, 0); gl.uniform3f(u.uOrg, o.x, o.y, z); gl.uniform1f(u.uScale, k); gl.uniform1f(u.uFade, fade); gl.uniform1f(u.uDetail, o.detail ?? 1); gl.uniform3f(u.uWall, ...(o.wall ?? [.5, .5, .5])); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uMap, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.map(s.shape)); gl.activeTexture(gl.TEXTURE0) }
    bind()
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pos); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.p); gl.bindBuffer(gl.ARRAY_BUFFER, this.nrm); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.nrm); gl.bindBuffer(gl.ARRAY_BUFFER, this.puffBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.map.puff)
    const layer = (side: 1 | -1, dark: number, sh = 0) => { gl.uniform1f(u.uSide, side); gl.uniform1f(u.uThick, side * 9); gl.uniform1f(u.uDark, dark); gl.uniform1f(u.uShadow, sh); gl.bindTexture(gl.TEXTURE_2D, side > 0 ? skin.front : skin.back); if (sh) gl.drawElements(gl.TRIANGLES, e.all, gl.UNSIGNED_SHORT, e.n * 2); else gl.drawElements(gl.TRIANGLES, e.n, gl.UNSIGNED_SHORT, 0) }
    if (o.shadow) { const nr = o.near ?? 1; gl.uniform2f(u.uOff, 26 * nr, 34 * nr); layer(1, 0, o.shadow); gl.uniform2f(u.uOff, 9 * nr, 12 * nr); layer(1, 0, o.shadow * .5) }
    const near: 1 | -1 = Math.cos(s.yaw) >= 0 ? 1 : -1
    layer(-near as 1 | -1, 1 + Math.abs(Math.cos(s.yaw)))
    if (o.hanger) { const c = Math.max(.12, Math.abs(Math.cos(s.yaw))); this.quad(2, [o.x - 62 * k * c, o.y - 40 * k, 124 * k * c, 90 * k], z, fade, s.swing, [o.x, o.y]); bind() }
    layer(near, 0)
  }
}

function hanger() {
  const cv = document.createElement('canvas'); cv.width = 496; cv.height = 360; const c = cv.getContext('2d')!; c.scale(4, 4); c.translate(62, 40); c.lineCap = 'round'; c.lineJoin = 'round'
  // Steel hook.
  const hook = new Path2D('M0 10V-8C0 -14 9 -14 9 -22C9 -34 -9 -34 -9 -23')
  c.strokeStyle = '#5d6469'; c.lineWidth = 2.6; c.stroke(hook); c.strokeStyle = '#eef2f4'; c.lineWidth = .9; c.save(); c.translate(-.5, -.3); c.stroke(hook); c.restore()
  // Beech arms.
  const g = c.createLinearGradient(0, 4, 0, 34); g.addColorStop(0, '#e9c998'); g.addColorStop(.5, '#cfa268'); g.addColorStop(1, '#8d6334'); c.fillStyle = g
  c.fill(new Path2D('M-57 24Q-54 18 -44 17Q-16 13 -7 5Q0 1 7 5Q16 13 44 17Q54 18 57 24Q59 31 52 30Q18 23 8 16Q0 12 -8 16Q-18 23 -52 30Q-59 31 -57 24Z'))
  c.strokeStyle = 'rgba(255,240,215,.55)'; c.lineWidth = .8; c.stroke(new Path2D('M-52 21Q-16 16 -6 7Q0 3.6 6 7Q16 16 52 21'))
  return cv
}

// ---------------------------------------------------------------- still pictures
let still: Studio | null | undefined
const poses = new Map<string, Sheet>()
/** Photograph one shirt into a canvas. Used for every small shirt in the app. Returns false when WebGL is missing. */
export function photograph(target: HTMLCanvasElement, kit: Kit, o: { w: number; h: number; back?: boolean; print?: Print; yaw?: number; wall?: [number, number, number]; shadow?: number; hang?: boolean }) {
  const dpr = Math.min(2, devicePixelRatio || 1); target.width = Math.round(o.w * dpr); target.height = Math.round(o.h * dpr); const c = target.getContext('2d')!
  if (still === undefined) { try { still = new Studio(document.createElement('canvas'), true) } catch { still = null } }
  if (!still) { const k = target.height / 236; c.setTransform(k, 0, 0, k, (target.width - 200 * k) / 2, 6 * k); paint(c, kit, o.back ? 'back' : 'front', o.print); return false }
  const yaw = (o.yaw ?? 0) + (o.back ? Math.PI : 0), key = kit.shape + yaw.toFixed(2)
  let sheet = poses.get(key); if (!sheet) { sheet = new Sheet(kit.shape); sheet.t = 7.3; sheet.yaw = yaw; sheet.settle(160); poses.set(key, sheet) }
  const px = target.height > 700 ? 1024 : target.height > 330 ? 640 : 384, skin = still.skin(kit, px, o.back ? o.print : {}, o.back ? {} : o.print)
  still.begin(o.hang ? 294 : 246, dpr, o.w, o.h); still.shirt(sheet, skin, { x: 0, y: o.hang ? -105 : -116, hanger: o.hang, near: .42, wall: o.wall, shadow: o.shadow, detail: target.height > 500 ? 1 : 0 }); still.free(skin)
  c.clearRect(0, 0, target.width, target.height); c.drawImage(still.canvas, 0, 0); return true
}
