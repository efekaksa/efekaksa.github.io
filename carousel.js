// The TouchDesigner loops as cards on a wire. Cards turn over on their way to the side and stretch
// around the edge of the window; the one in front is blob-tracked while it plays.
// Press it and it goes full screen, from the big film in td/full. Moving the pointer over it breaks it.
import { calm, clamp } from './gl.js'
import { fingers } from './hands.js'

// file in td/, name (only read out by screen readers), when, width / height, how it fills the screen ('fill' = cut to fit, 'whole' = all of
// it on black, 'mirror' = mirrored past its sides); 'busy' = its date needs a dark label
export const VISUALS = [
  ['mirror', 'movieout.5', 'March 2026', 16 / 9, 'fill'],
  ['plant', 'audioreactive', 'June 2026', 1, 'fill'],
  ['chrome', 'generativeorganicstructure', 'June 2026', 1, 'fill', 'busy'],
  ['moth', 'movieout.10', 'March 2026', 1, 'whole'],
  ['flame', 'movieout.4', 'March 2026', 9 / 16, 'whole'],
  ['smoke', 'particlesystem', 'March 2026', 9 / 16, 'mirror', 'busy'],
  ['bat', 'sumnoriginal', 'June 2026', 9 / 16, 'mirror', 'busy'],
  ['flower', 'digitalflower', 'March 2026', 1, 'whole'],
]
const N = VISUALS.length, MW = 40, MH = 50, BG = [.902, .91, .914]

const VERT = `#version 300 es
in vec2 aUv;uniform vec2 uView,uSize;uniform float uP,uOpen,uCh,uEdge,uSide;out vec2 vUv;out float vF;
void main(){
  float a=abs(uP),g=uP<0.?-1.:1.,th=uP*3.14159265*(1.-uOpen),s=mix(mix(1.,.72,smoothstep(0.,1.,a)),1.,uOpen),half_=uView.x*.5;
  vec2 l=(aUv-.5)*uSize*s;
  float z=l.x*sin(th),k=1./(1.-z/(uView.x*.9+500.));
  float cx=g*mix(uP*g*half_,uSide,smoothstep(0.,1.,min(a,1.)))+g*max(0.,a-1.)*half_*1.5;cx=mix(cx,uP*(uView.x+24.),uOpen);
  vec2 p=vec2(cx+l.x*cos(th)*k,l.y*k);
  // past uEdge the card is pulled wider and taller, each color a little differently
  float t=max(0.,(abs(p.x)-uEdge)/(half_-uEdge))*(1.-uOpen);t=min(t,1.6);
  float c=1.+uCh*.085;
  p.x+=sign(p.x)*t*t*(half_-uEdge)*.9;p.y*=1.+1.45*t*t*c;
  vUv=aUv;vF=t;gl_Position=vec4(p/uView*2.*vec2(1,-1),0,1);
}`
const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;in float vF;uniform sampler2D uVid,uText,uMask;uniform vec2 uSize,uCrop;uniform float uR,uCh,uT,uInk,uSoft,uMir,uBig;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21)+.13);p+=dot(p,p+45.32);return fract(p.x*p.y);}
float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 pic(vec2 uv){vec2 q=(uv-.5)*uCrop+.5;q.x+=uCh*vF*.03;if(uMir>.5)return texture(uVid,q).rgb;vec2 e=smoothstep(vec2(-.001),vec2(.001+.06*uSoft),q)*smoothstep(vec2(-.001),vec2(.001+.06*uSoft),1.-q);return texture(uVid,q).rgb*e.x*e.y;}
// a smoother way to enlarge than the chip's own
vec3 fine(vec2 uv){vec2 N=vec2(textureSize(uVid,0)),p=((uv-.5)*uCrop+.5)*N-.5,f=fract(p);p=floor(p);
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=(p+.5+w2/w)/N,a=(p-.5)/N,b=(p+2.5)/N;
  vec3 c=texture(uVid,m).rgb*w.x*w.y+(texture(uVid,vec2(m.x,a.y)).rgb*w0.y+texture(uVid,vec2(m.x,b.y)).rgb*w3.y)*w.x+(texture(uVid,vec2(a.x,m.y)).rgb*w0.x+texture(uVid,vec2(b.x,m.y)).rgb*w3.x)*w.y;
  vec2 q=(uv-.5)*uCrop+.5,e=uMir>.5?vec2(1.):smoothstep(vec2(-.001),vec2(.001+.06*uSoft),q)*smoothstep(vec2(-.001),vec2(.001+.06*uSoft),1.-q);
  return clamp(c/(w.x*w.y+(w0.y+w3.y)*w.x+(w0.x+w3.x)*w.y),0.,1.)*e.x*e.y;}
void main(){
  vec2 px=vUv*uSize,at=px;float B=48.;vec2 b=floor(px/B);if(h(b)>.35){B=24.;b=floor(px/B);if(h(b+7.)>.6){B=12.;b=floor(px/B);}}
  float m=texture(uMask,(b+.5)*B/uSize).r,soft=texture(uMask,vUv).r,r=h(b+B),beat=floor(uT*(1.+r*3.));
  bool moved=m>.04&&r<m*.95;
  if(moved)at+=(vec2(h(b+beat),h(b+beat+3.))-.5)*uSize*vec2(.5,.3)*m;
  vec3 c=uBig>.5&&!moved?fine(at/uSize):pic(at/uSize);
  if(soft>.08){float l=lum(c),run=soft*90.*h(vec2(floor(px.y/3.),3.));for(int i=1;i<18;i++){float d=float(i)*5.;if(d>run)break;vec3 n=pic((at-vec2(d,0.))/uSize);if(lum(n)<l-.12)break;c=max(c,n);}
    if(moved&&h(b+11.)>.8)c=1.-c;
    if(soft>.5&&h(b+5.)<.3){vec2 d=mod(floor(px/1.5),4.);c=vec3(step(.42,lum(c)))*(d.x<1.&&d.y<1.?0.:1.);}}
  vec4 t=texture(uText,vUv)*uInk;c=c*(1.-t.a)+t.rgb;
  vec2 q=abs(px-uSize*.5)-uSize*.5+uR;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uR;
  o=vec4(c,clamp(.5-d/max(fwidth(d),1e-4),0.,1.));
}`

export function startCarousel({ section, canvas, over, picks, close, key }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const prog = gl.createProgram()
  for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
    gl.attachShader(prog, s)
  }
  gl.linkProgram(prog); gl.useProgram(prog)
  const at = {}, u = n => at[n] ??= gl.getUniformLocation(prog, n)
  const GX = 56, GY = 20, pts = [], idx = []
  for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) pts.push(i / GX, j / GY)
  for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const a = j * (GX + 1) + i; idx.push(a, a + 1, a + GX + 1, a + 1, a + GX + 2, a + GX + 1) }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'aUv'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
  gl.uniform1i(u('uVid'), 0); gl.uniform1i(u('uText'), 1); gl.uniform1i(u('uMask'), 2)

  const tex = (src, px) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px))
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.MIRRORED_REPEAT)
    return t
  }
  const film = preload => { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = preload; v.setAttribute('playsinline', ''); return v }
  const cards = VISUALS.map(([file, name, when, asp, fit, busy]) => {
    return { file, name, when, asp, fit, busy, video: film('none'), big: null, sharp: false, tex: null, text: null, seen: -1, asked: false }
  })
  const poster = c => { if (c.asked) return; c.asked = true; gl.activeTexture(gl.TEXTURE0); c.tex = tex(null, [18, 20, 21, 255]); const i = new Image(); i.onload = () => { if (!c.on) { gl.activeTexture(gl.TEXTURE0); gl.deleteTexture(c.tex); c.tex = tex(i) } }; i.src = `td/${c.file}.webp` }
  const mask = new Float32Array(MW * MH), bytes = new Uint8Array(MW * MH); let hurt = false
  gl.activeTexture(gl.TEXTURE2); const maskTex = tex(null, [0, 0, 0, 0]); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, MW, MH, 0, gl.RED, gl.UNSIGNED_BYTE, bytes)

  let vw, vh, d, W, H, side, edge, pos = 0, want = 0, vel = 0, open = 0, isOpen = false, near = false, inView = false
  const pen = over.getContext('2d')
  function measure() {
    const r = canvas.getBoundingClientRect(); vw = r.width; vh = r.height; d = Math.min(devicePixelRatio || 1, 2)
    for (const c of [canvas, over]) { c.width = Math.round(vw * d); c.height = Math.round(vh * d) }
    gl.viewport(0, 0, canvas.width, canvas.height)
    H = Math.min(vh * .62, vw * .8 * 1.25, 640); W = H * .8
    const half = vw / 2, inner = Math.max(half * .66, W / 2 + (vw < 760 ? 12 : 60)); side = inner + W * .36; edge = inner + (half - inner) * .3
    gl.activeTexture(gl.TEXTURE1)
    for (const c of cards) {
      const t = document.createElement('canvas'), k = Math.min(2, d); t.width = W * k; t.height = H * k
      const x = t.getContext('2d'); x.scale(k, k); x.fontStretch = 'semi-condensed'
      const s = Math.min(22, W * .062), pad = W * .062
      for (const [t, y, f, wt] of [[c.when, H - pad, s * .78, 500]]) {
        x.font = `${wt} ${f}px "Ubuntu Sans"`
        if (c.busy) { x.fillStyle = '#14191b'; x.fillRect(pad - f * .45, y - f, x.measureText(t).width + f * .9, f * 1.38) }
        x.fillStyle = '#fff'; x.fillText(t, pad, y)
      }
      if (c.text) gl.deleteTexture(c.text); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); c.text = tex(t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    }
  }
  const size = c => { const e = open * open * (3 - 2 * open); return [W + (vw - W) * e, H + (vh - H) * e, e] }
  const crop = (c, w, h, e) => { // how much of the film shows: a card is always filled; full screen depends on the film
    const a = w / h, fill = a > c.asp ? [1, c.asp / a] : [a / c.asp, 1], whole = a > c.asp ? [a / c.asp, 1] : [1, c.asp / a]
    return fill.map((v, i) => v + (whole[i] - v) * (c.fit === 'fill' ? 0 : e))
  }

  // ---- full screen: the big film takes over from the small one at the same moment
  function sharpen(c) {
    if (c.big) return
    const v = c.big = film('auto'); v.src = `td/full/${c.file}.mp4`
    v.addEventListener('canplay', () => {
      if (c.big !== v) return
      v.currentTime = Math.min(v.duration - .1, c.video.currentTime + .06)
      v.addEventListener('seeked', () => v.play().then(() => { if (c.big === v) { c.sharp = true; c.seen = 0; c.video.pause() } }).catch(() => {}), { once: true })
    }, { once: true })
  }
  function blunt(c) {
    if (!c.big) return
    if (c.sharp && c.video.readyState) c.video.currentTime = c.big.currentTime % (c.video.duration || 1)
    c.big.pause(); c.big.removeAttribute('src'); c.big.load(); c.big = null; c.sharp = false
  }

  // ---- blob tracking: what stands out from the background, in boxes that keep their number
  // the film is made tiny on the graphics chip and only that is read, a moment later, so nothing has to wait
  const EW = 72, small = gl.createProgram(), eyeTex = gl.createTexture(), eyeBuf = gl.createFramebuffer(), pbo = gl.createBuffer()
  for (const [k, src] of [[gl.VERTEX_SHADER, `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}`], [gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;uniform sampler2D uVid;uniform vec2 uN,uCrop;uniform float uMir;out vec4 o;
void main(){vec3 c=vec3(0);for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec2 q=((floor(gl_FragCoord.xy)+(vec2(i,j)+.5)/4.)/uN-.5)*uCrop+.5;if(uMir>.5||q==clamp(q,0.,1.))c+=texture(uVid,q).rgb;}o=vec4(c/16.,1);}`]]) {
    const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(small, s)
  }
  gl.linkProgram(small)
  const sN = gl.getUniformLocation(small, 'uN'), sCrop = gl.getUniformLocation(small, 'uCrop'), sMir = gl.getUniformLocation(small, 'uMir')
  let EH = 0, asked = null
  let blobs = [], nextId = 1, lookAt = 0, before = null, shown = 0, tracking = true
  function track(c, cr, now) {
    if (asked) {
      if (gl.getSyncParameter(asked.fence, gl.SYNC_STATUS) !== gl.SIGNALED) return
      const px = new Uint8Array(EW * asked.EH * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
      gl.deleteSync(asked.fence); const same = asked.c === c && asked.EH === EH; asked = null
      if (same) find(c, px)
    }
    if (now - lookAt < 66) return; lookAt = now
    const [w, h] = size(c), eh = Math.round(EW * h / w)
    gl.activeTexture(gl.TEXTURE0)
    if (eh !== EH) { EH = eh; before = null; gl.bindTexture(gl.TEXTURE_2D, eyeTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, EW, EH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, EW * EH * 4, gl.STREAM_READ) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, eyeBuf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, eyeTex, 0)
    gl.viewport(0, 0, EW, EH); gl.useProgram(small); gl.disable(gl.BLEND); gl.uniform2f(sN, EW, EH); gl.uniform2f(sCrop, ...cr); gl.uniform1f(sMir, +(c.fit === 'mirror')); gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pbo); gl.readPixels(0, 0, EW, EH, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    asked = { fence: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), c, EH }; gl.flush()
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(prog); gl.enable(gl.BLEND)
  }
  function find(c, px) {
    const n = EW * EH, l = new Float32Array(n), count = [new Uint16Array(32), new Uint16Array(32), new Uint16Array(32)]
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) count[k][px[i * 4 + k] >> 3]++
    const back = count.map(a => a.indexOf(Math.max(...a)) * 8 + 4)
    for (let i = 0; i < n; i++) l[i] = Math.abs(px[i * 4] - back[0]) + Math.abs(px[i * 4 + 1] - back[1]) + Math.abs(px[i * 4 + 2] - back[2])
    const s = new Float32Array(n)
    for (let i = 0; i < n; i++) s[i] = l[i] + (before ? 2.2 * Math.abs(l[i] - before[i]) : 0)
    before = l
    const cut = Math.max(70, Float32Array.from(s).sort()[n * .93 | 0]), seen = new Uint8Array(n), found = []
    for (let i = 0; i < n; i++) {
      if (seen[i] || s[i] < cut) continue
      let q = [i], x0 = EW, x1 = 0, y0 = EH, y1 = 0, a = 0; seen[i] = 1
      while (q.length) { const j = q.pop(), x = j % EW, y = j / EW | 0; a++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, k = Y * EW + X; if (X >= 0 && Y >= 0 && X < EW && Y < EH && !seen[k] && s[k] >= cut) { seen[k] = 1; q.push(k) } } }
      if (a > 2) found.push({ x: (x0 + x1 + 1) / 2 / EW, y: (y0 + y1 + 1) / 2 / EH, w: (x1 - x0 + 1) / EW, h: (y1 - y0 + 1) / EH, a })
    }
    found.sort((a, b) => b.a - a.a); found.length = Math.min(found.length, c.busy ? 5 : 9)
    const left = [...blobs]; blobs = []
    for (const f of found) {
      let best = -1, bd = .11; left.forEach((b, i) => { const D = Math.hypot(b.tx - f.x, b.ty - f.y); if (D < bd) { bd = D; best = i } })
      const b = best < 0 ? { id: nextId++, ly: 0, x: f.x, y: f.y, w: f.w, h: f.h, on: 0 } : left.splice(best, 1)[0]
      Object.assign(b, { tx: f.x, ty: f.y, tw: f.w, th: f.h, miss: 0 }); blobs.push(b)
    }
    for (const b of left) if (++b.miss < 5) blobs.push(b)
  }
  function drawBlobs(c, dt) {
    const [w, h, e] = size(c), X = v => vw / 2 + (v - .5) * w, Y = v => vh / 2 + (v - .5) * h, k = Math.min(1, dt * 14)
    pen.save(); pen.globalAlpha = shown; pen.lineWidth = 1
    pen.font = '500 11px "Ubuntu Sans"'; pen.fontStretch = 'condensed'
    const lime = c.file === 'chrome' ? '#0b0d0e' : '#b6f12f'
    for (const b of blobs) { b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; b.w += (b.tw - b.w) * k; b.h += (b.th - b.h) * k; b.on = Math.min(1, b.on + dt * 6) }
    const all = [...blobs].sort((a, b) => a.id - b.id)
    // one thread through all of them, in the order they turned up
    pen.strokeStyle = lime; pen.globalAlpha = shown * .7; pen.beginPath(); all.forEach((b, i) => i ? pen.lineTo(X(b.x), Y(b.y)) : pen.moveTo(X(b.x), Y(b.y))); pen.stroke()
    // the biggest ones are read out next to the card, on wires; without room, next to their box
    const out = vw >= 900 && e < .02 ? [...blobs].sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 6) : []
    for (const b of all) {
      const x = Math.round(X(b.x - b.w / 2)) - 3.5, y = Math.round(Y(b.y - b.h / 2)) - 3.5, bw = Math.round(b.w * w) + 7, bh = Math.round(b.h * h) + 7
      pen.globalAlpha = shown * b.on; pen.strokeStyle = pen.fillStyle = lime; pen.strokeRect(x, y, bw, bh); pen.fillRect(X(b.x) - 1.5, Y(b.y) - 1.5, 3, 3)
      if (!out.length && b.w * b.h > .004) pen.fillText(`${b.x.toFixed(3)}  ${b.y.toFixed(3)}`, x + bw + 4, y + 9)
    }
    const L = [], R = []; for (const b of out) (b.x < .5 ? L : R).push(b)
    pen.font = '500 13px "Ubuntu Sans"'
    for (const [list, g] of [[L, -1], [R, 1]]) list.sort((a, b) => a.y - b.y).forEach((b, i) => {
      const from = X(b.x + g * b.w / 2) + g * 3.5, ex = vw / 2 + g * w / 2, lx = ex + g * 40, by = Y(b.y), to = vh / 2 + ((i + .5) / list.length - .5) * h * .7
      b.ly = b.side === g ? b.ly + (to - b.ly) * k * .5 : to; b.side = g
      const wire = () => { pen.beginPath(); pen.moveTo(from, by); pen.bezierCurveTo((from + lx) / 2, by, (from + lx) / 2, b.ly, lx, b.ly); pen.stroke() }
      pen.globalAlpha = shown * b.on
      for (const inside of [true, false]) { pen.save(); pen.beginPath(); inside ? pen.rect(ex - (g > 0 ? w : 0), 0, w, vh) : pen.rect(g > 0 ? ex : 0, 0, vw, vh); if (!inside && g < 0) { pen.beginPath(); pen.rect(0, 0, ex, vh) } pen.clip(); pen.strokeStyle = inside ? lime : '#20272a'; wire(); pen.restore() }
      pen.fillStyle = '#20272a'; pen.textAlign = g < 0 ? 'right' : 'left'; pen.fillText(`${b.x.toFixed(3)}  ${b.y.toFixed(3)}`, lx + g * 7, b.ly + 4)
    })
    pen.restore()
  }

  // ---- hands
  const front = () => ((Math.round(pos) % N) + N) % N
  function go(to) { want = to; if (calm.matches) { pos = to; vel = 0 } mark() }
  function mark() { const f = ((Math.round(want) % N) + N) % N;[...picks.children].forEach((b, i) => b.setAttribute('aria-current', i === f)) }
  function setOpen(v) {
    if (v === isOpen) return
    isOpen = v; close.hidden = !v; section.classList.toggle('open', v); awake(); if (calm.matches) open = +v
    if (v) {
      sharpen(cards[front()]); section.scrollIntoView({ behavior: 'instant' })
      const ask = section.requestFullscreen || section.webkitRequestFullscreen // an iPhone has neither: there it fills the window
      try { ask?.call(section, { navigationUI: 'hide' })?.catch?.(() => {}) } catch {}
    } else if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document)
  }
  let wasFull = false
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => {
    const full = !!(document.fullscreenElement || document.webkitFullscreenElement); if (full === wasFull) return
    wasFull = full; measure(); if (!full) { setOpen(false); requestAnimationFrame(() => section.scrollIntoView({ behavior: 'instant' })) }
  })
  // full screen, the buttons and the pointer leave when nothing moves
  let nap = 0
  function awake() { section.classList.remove('idle'); clearTimeout(nap); if (isOpen) nap = setTimeout(() => section.classList.add('idle'), 2200) }
  section.addEventListener('pointermove', awake); section.addEventListener('pointerdown', awake); addEventListener('keydown', () => { if (isOpen) awake() })
  key.onclick = () => { tracking = !tracking; key.setAttribute('aria-pressed', tracking) }
  cards.forEach((c, i) => {
    const b = document.createElement('button'); b.innerHTML = `<img src="td/${c.file}-s.webp" alt="" width="44" height="44" loading="lazy">`; b.setAttribute('aria-label', `${c.name}, ${c.when}`)
    b.onclick = () => { let t = i - ((Math.round(want) % N) + N) % N; if (t > N / 2) t -= N; if (t < -N / 2) t += N; go(Math.round(want) + t); if (isOpen) sharpen(cards[i]) }
    picks.append(b)
  })
  const step = () => { const c = vw * .42 + 60; return c + (vw + 24 - c) * size()[2] }
  // where a swipe comes to rest: the nearest card, but a small push is enough for the next one
  function settle(from, push) { const base = Math.round(from), moved = want - from; let t = Math.round(want + clamp(push, -.6, .6)); if (t === base && Math.abs(moved) > .12) t = base + Math.sign(moved); const far = Math.max(1, Math.round(Math.abs(moved))); t = clamp(t, base - far, base + far); go(t); if (isOpen) sharpen(cards[((t % N) + N) % N]) }
  let held = false, swipe = null
  fingers(section, {
    start() { swipe = { from: Math.round(want), x: 0, y: 0, top: 0, a: 0, off: false } },
    move(dx, dy) {
      const w = swipe, a = Math.abs(dx); w.x += a; w.y += Math.abs(dy)
      if (w.y > 30 && w.y > w.x * 2 && !isOpen) { if (held) { held = false; go(w.from) } w.off = true; return scrollBy({ top: dy, behavior: 'instant' }) }
      // the trackpad keeps sending after the fingers have left; a new push shows as a sudden jump
      if (w.off) { if (a > w.a * 1.8 + 8) { Object.assign(w, { off: false, from: Math.round(want), top: 0 }) } else { w.a = a; return } }
      w.top = Math.max(w.top, a); w.a = a; held = true; want += clamp(dx / step(), -.45, .45)
      if ((w.top > 14 && a < w.top * .22) || Math.abs(want - w.from) > (isOpen ? 1 : 3)) { held = false; w.off = true; settle(w.from, Math.sign(dx) * .12) }
    },
    end() { if (held) { held = false; settle(swipe.from, 0) } },
  })
  let drag = null, ptr = null, ring = false // the ring is for people who came here with the keyboard
  canvas.addEventListener('focus', () => { ring = canvas.matches(':focus-visible') }); canvas.addEventListener('blur', () => { ring = false }); canvas.addEventListener('pointerdown', () => { ring = false })
  canvas.onpointerdown = e => { if (e.button) return; drag = { x: e.clientX, t: performance.now(), from: want, far: 0, v: 0, lx: e.clientX }; if (e.pointerType !== 'touch') canvas.setPointerCapture(e.pointerId) }
  addEventListener('blur', () => { drag = null })
  canvas.onpointermove = e => {
    const r = canvas.getBoundingClientRect(); ptr = [e.clientX - r.left, e.clientY - r.top]
    if (drag) { const x = e.clientX - drag.x; drag.far = Math.max(drag.far, Math.abs(x)); drag.v = drag.v * .7 + (e.clientX - drag.lx) * .3; drag.lx = e.clientX; if (drag.far > 6) want = drag.from - x / step() }
    const [w, h] = size(), ux = (ptr[0] - vw / 2) / w + .5, uy = (ptr[1] - vh / 2) / h + .5, on = ux > 0 && ux < 1 && uy > 0 && uy < 1
    canvas.style.cursor = drag && drag.far > 6 ? 'grabbing' : on || Math.abs(ptr[0] - vw / 2) > edge * .9 ? 'pointer' : 'grab'
    if (on && !(drag && !isOpen) && (e.pointerType !== 'touch' || isOpen)) {
      const push = Math.min(.5, Math.hypot(e.movementX || 0, e.movementY || 0) / 60 + .04), rad = isOpen ? 5 : 7, asp = (w / MW) / (h / MH)
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const D = Math.hypot((x + .5 - ux * MW) * Math.max(1, asp), (y + .5 - uy * MH) * Math.max(1, 1 / asp)) / rad; if (D < 1) mask[y * MW + x] = Math.min(1, mask[y * MW + x] + push * (1 - D)) }
      hurt = true
    }
  }
  const drop = e => {
    if (!drag) return; const g = drag; drag = null
    if (g.far > 6) return settle(g.from, -g.v / 18)
    if (e.type !== 'pointerup') return
    if (isOpen) return setOpen(false)
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left - vw / 2, y = e.clientY - r.top - vh / 2
    if (Math.abs(x) < W / 2 && Math.abs(y) < H / 2) setOpen(true); else if (Math.abs(x) > edge * .85) go(Math.round(want) + Math.sign(x))
  }
  canvas.onpointerup = drop; canvas.onpointercancel = drop; canvas.onpointerleave = () => { ptr = null }
  close.onclick = () => setOpen(false)
  addEventListener('keydown', e => {
    if (!inView || e.target.closest?.('input,.knob')) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(want) + (e.key === 'ArrowRight' ? 1 : -1)); if (isOpen) sharpen(cards[((want % N) + N) % N]) }
    else if (e.key === 'Escape' && isOpen) setOpen(false)
    else if (e.key === 'Enter' && (e.target === canvas)) setOpen(!isOpen)
  })
  new IntersectionObserver(([e]) => { near = e.isIntersecting }, { rootMargin: '80% 0px' }).observe(section)
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (!inView) { for (const c of cards) { c.video.pause(); c.big?.pause() } if (isOpen && !wasFull) setOpen(false) } }, { threshold: .3 }).observe(section)

  let was = 0
  function frame(now) {
    const dt = Math.min(.04, (now - was) / 1000); was = now
    if (!near || document.hidden) return
    // a spring that hardly swings
    if (held || (drag && drag.far > 6)) { const old = pos; pos += (want - pos) * (1 - Math.exp(-dt * 34)); if (dt) vel = clamp((pos - old) / dt, -9, 9); mark() }
    else { vel += ((want - pos) * 110 - vel * 19.5) * dt; pos += vel * dt; if (Math.abs(want - pos) + Math.abs(vel) < .0004) { pos = want; vel = 0 } }
    open = calm.matches ? +isOpen : clamp(open + (isOpen ? 1 : -1) * dt * 2.1)
    const seen = []
    for (let k = Math.round(pos) - 2; k <= Math.round(pos) + 2; k++) { const p = k - pos; if (Math.abs(p) < 1.7) seen.push([p, cards[((k % N) + N) % N], k]) }
    seen.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))
    const mid = cards[front()], live = new Set(seen.filter(q => !(open > .98 && Math.abs(q[0]) > .97)).map(q => q[1]))
    if (!isOpen && open === 0 && !wasFull) for (const c of cards) blunt(c); else for (const c of cards) if (c.big && !seen.some(q => q[1] === c)) blunt(c)
    gl.activeTexture(gl.TEXTURE0); let sent = false
    for (const c of [mid, ...cards.filter(c => c !== mid)]) {
      const v = c.sharp ? c.big : c.video
      if (!live.has(c)) { if (!v.paused) v.pause(); if (seen.some(q => q[1] === c)) poster(c); continue }
      poster(c)
      if (inView && (!calm.matches || (isOpen && c === mid))) { if (!c.video.src) c.video.src = `td/${c.file}.mp4`; if (v.paused) v.play().catch(() => {}) }
      if (!sent && v.readyState >= 2 && !v.seeking && v.currentTime !== c.seen && now - (c.at || 0) > (c === mid ? 14 : 40)) { sent = true; c.at = now; c.on = true; c.seen = v.currentTime; gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v) }
    }
    if (hurt) {
      let any = false; const fade = Math.exp(-dt * (isOpen ? 1.1 : 2.2))
      for (let i = 0; i < mask.length; i++) { mask[i] *= fade; if (mask[i] < .02) mask[i] = 0; else any = true; bytes[i] = mask[i] * 255 } hurt = any
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, maskTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MW, MH, gl.RED, gl.UNSIGNED_BYTE, bytes)
    }
    const [w, h, e] = size(), bg = BG.map(v => v * (1 - e)); gl.colorMask(true, true, true, true); gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(u('uView'), vw, vh); gl.uniform1f(u('uSide'), side); gl.uniform1f(u('uEdge'), edge); gl.uniform1f(u('uOpen'), e); gl.uniform1f(u('uT'), now / 1000 % 1000)
    for (const [p, c] of seen) {
      const near_ = Math.abs(p) < .5, flat = near_ || e > .98
      gl.uniform2f(u('uSize'), w, h); gl.uniform1f(u('uP'), p); gl.uniform2f(u('uCrop'), ...crop(c, w, h, e)); gl.uniform1f(u('uR'), W * .055 * (1 - e)); gl.uniform1f(u('uInk'), 1 - Math.min(1, e * 4)); gl.uniform1f(u('uSoft'), c.fit === 'whole' ? e : 0); gl.uniform1f(u('uMir'), +(c.fit === 'mirror')); gl.uniform1f(u('uBig'), +(e > .5))
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c.text); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, near_ ? maskTex : none)
      if (flat) { gl.uniform1f(u('uCh'), 0); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0) }
      else for (let k = 0; k < 3; k++) { gl.colorMask(k === 0, k === 1, k === 2, true); gl.uniform1f(u('uCh'), k - 1); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0) }
      gl.colorMask(true, true, true, true)
    }
    pen.setTransform(d, 0, 0, d, 0, 0); pen.clearRect(0, 0, vw, vh)
    const c = mid, view = c.sharp ? c.big : c.video, still = Math.abs(want - pos) < .02 && Math.abs(vel) < .1 && !held && !(drag && drag.far > 6) && view.readyState >= 2 && !view.paused
    shown = clamp(shown + (still && tracking ? 3 : -9) * dt)
    if (still && tracking && c.file !== 'plant') { track(c, crop(c, w, h, e), now) }
    if (shown > 0) drawBlobs(c, dt); else { blobs = []; before = null }
    if (c.file === 'plant') blobs = []
    if (!isOpen && !drag && Math.abs(want - pos) < .02 && ring) { pen.strokeStyle = '#17191a'; pen.lineWidth = 3; pen.beginPath(); pen.roundRect(vw / 2 - W / 2 - 6, vh / 2 - H / 2 - 6, W + 12, H + 12, W * .055 + 6); pen.stroke() }
  }
  gl.activeTexture(gl.TEXTURE2); const none = tex(null, [0, 0, 0, 0]); gl.bindTexture(gl.TEXTURE_2D, maskTex)
  mark(); measure()
  // the first three are there before anybody arrives
  setTimeout(() => [0, 1, N - 1].forEach(i => poster(cards[i])), 900)
  return { measure, frame }
}
