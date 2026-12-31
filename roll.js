// The opening: a clean piano roll with the name written in notes. They can be played, drawn and taken out
// anywhere on it, and whatever the line is passing gets tracked.
import { setup, texture, calm, clamp } from './gl.js'

const LETTERS = {
  e: ['.###.', '#...#', '#####', '#....', '.####'],
  f: ['..##', '.#..', '####', '.#..', '.#..', '.#..', '.#..'],
  k: ['#...', '#...', '#..#', '#.#.', '##..', '#.#.', '#..#'],
  a: ['.###.', '....#', '.####', '#...#', '.####'],
  s: ['.####', '#....', '.###.', '....#', '####.'],
}
function write(lines) {
  const notes = []
  let W = 0
  lines.forEach((line, n) => {
    let x = 0
    for (const ch of line) {
      if (ch === ' ') { x += 2; continue }
      const g = LETTERS[ch], top = n * 9 + 7 - g.length
      g.forEach((row, r) => { for (const m of row.matchAll(/#+/g)) notes.push({ r: top + r, c: x + m.index, len: m[0].length }) })
      x += g[0].length + 1
    }
    W = Math.max(W, x - 1)
  })
  return { notes, W, H: lines.length * 9 - 2 }
}

const FRAG = `#version 300 es
precision highp float;precision highp int;
uniform vec2 uRes,uCell,uOrg,uSize,uAim;uniform mat3 uR;uniform float uD,uPx,uPh,uBorn;
uniform vec2 uHover,uPtr;uniform sampler2D uNotes;out vec4 o;
const vec3 GO=vec3(.655,.89,.14);
float line(float x,float every,float w,float s){float d=abs(fract(x/every-.5)-.5)*every;return 1.-smoothstep(w,w+s,d);}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 view=uRes/uPx,p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uPx-view*.5;
  // the sheet leans a little towards the pointer
  vec3 dir=uR*vec3(p,uD),e=uR*vec3(0.,0.,-uD);float t=-e.z/dir.z,s=t/uPx;
  vec2 q=e.xy+dir.xy*t+view*.5,c=(q-uOrg)/uCell,n=floor(c);
  vec3 col=vec3(.902,.91,.914);
  // the grid is quiet and wakes up around the pointer
  float d2=dot(q-uPtr,q-uPtr),wake=exp(-d2/(uCell.x*uCell.x*46.)),g=.42+.95*wake;
  float black=mod(n.y*5.,12.)<5.?1.:0.;
  col-=.011*black*g;
  col-=.052*g*line(c.x*uCell.x,uCell.x,.0,s*1.2)+.05*g*line(c.x*uCell.x,uCell.x*4.,.0,s*1.4)+.04*g*line(c.y*uCell.y,uCell.y,.0,s*1.2);
  if(n==uHover)col=mix(col,vec3(.09,.1,.1),.16);
  // shadows first, then the notes, so no note lies in the shade of its neighbour
  float shade=0.,glow=0.;vec4 top=vec4(0.);
  for(int j=-2;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 m=n+vec2(i,j);if(m.x<0.||m.y<0.||m.x>=uSize.x||m.y>=uSize.y)continue;
    vec4 d=texelFetch(uNotes,ivec2(m),0);if(d.b<.5)continue;
    float st=floor(d.r*255.+.5),len=floor(d.g*255.+.5);
    if(m.x!=clamp(n.x,st,st+len-1.))continue;
    float in_=clamp((uBorn-st)*.4,0.,1.);if(in_<=0.)continue;in_=1.-pow(1.-in_,3.);
    vec2 l=c*uCell-vec2(st+len*.5,m.y+.5)*uCell,h=vec2(len,1.)*uCell*.5-vec2(1.,1.2);h*=vec2(mix(.4,1.,in_),mix(.5,1.,in_));
    float r=min(min(6.,uCell.y*.24),h.y),b=box(l,h,r);
    float since=uPh-st,lit=since>0.?exp(-max(0.,since-len)*.42)*step(since,len+12.):0.;
    float a=clamp(.5-b/s,0.,1.)*in_;
    float sh=box(l-vec2(-uAim.x*5.,uCell.y*.2-uAim.y*3.),h,r);
    float soft=1.-smoothstep(-uCell.y*.12,uCell.y*.62,sh);shade=max(shade,soft*soft*in_);glow=max(glow,soft*lit);
    float y=clamp(l.y/h.y*.5+.5,0.,1.),rim=(1.-smoothstep(.0,1.3,abs(b+1.1)))*(1.-smoothstep(.0,.55,y));
    vec3 dark=mix(vec3(.215,.23,.238),vec3(.088,.097,.1),y)+rim*.13,lime=mix(vec3(.75,.965,.31),vec3(.565,.795,.09),y)+rim*.2;
    if(a>top.a)top=vec4(mix(dark,lime,smoothstep(0.,.55,lit)),a);
  }
  col=mix(col,mix(vec3(.08,.095,.1),vec3(.42,.62,.02),glow),shade*mix(.27,.42,glow));
  float dx=abs(q.x-uOrg.x-uPh*uCell.x);
  col=mix(col,vec3(.5,.73,.03),1.-smoothstep(.55,.55+s*1.4,dx));
  col=mix(col,top.rgb,top.a);
  o=vec4(col+(hash(gl_FragCoord.xy)-.5)*.004,1.);
}`

const mul = (a, b) => a.map((_, i) => { const r = i / 3 | 0, c = i % 3; return a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6] })
function rot(x, y, z) {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]
  return mul(mul([e, -f, 0, f, e, 0, 0, 0, 1], [1, 0, 0, 0, a, -b, 0, b, a]), [c, 0, d, 0, 1, 0, -d, 0, c])
}

export function startRoll({ canvas, trace, hello, player }) {
  const kit = setup(canvas, FRAG)
  if (!kit) { document.documentElement.classList.add('no-gl'); return null }
  const { gl, u, draw } = kit
  const word = write(['efe', 'kaksa']), home = word.notes.map(n => ({ ...n }))
  // notes are kept in steps from the word's top left corner, so they stay put when the window changes
  let notes = word.notes, vw, vh, px, cw, ch, cols, rows, org, off, data = null
  let hover = [-99, -99], ptr = [-9999, -9999], cam = null, aim = [0, 0], lean = [0, 0]
  let clean = true, drawn = false, ph = 0, born = calm.matches ? 999 : -3, sound = null, playing = false, lastCol = -9

  function measure() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; px = Math.min(devicePixelRatio || 1, 2)
    for (const c of [canvas, trace]) { c.width = Math.round(vw * px); c.height = Math.round(vh * px) }
    const phone = vw < 760
    cw = vw * (phone ? .9 : .7) / word.W; ch = cw * (phone ? 1.1 : .74)
    const fit = Math.min(1, vh * (phone ? .5 : .6) / (word.H * ch)); cw *= fit; ch *= fit
    const x = (vw - word.W * cw) / 2, y = Math.max(ch, (vh - word.H * ch) / 2 - vh * .035)
    off = [Math.ceil(x / cw) + 1, Math.ceil(y / ch) + 1]; org = [x - off[0] * cw, y - off[1] * ch]
    cols = Math.min(250, off[0] * 2 + word.W); rows = Math.ceil((vh - org[1]) / ch) + 1
    gl.viewport(0, 0, canvas.width, canvas.height); drawn = false; upload()
  }
  function upload() {
    const d = new Uint8Array(cols * rows * 4)
    for (const n of notes) { const c = n.c + off[0], r = n.r + off[1]; if (r < 0 || r >= rows || c < 0 || c + n.len > cols) continue; for (let i = 0; i < n.len; i++) d.set([c, n.len, 255, 255], (r * cols + c + i) * 4) }
    if (data) gl.deleteTexture(data)
    data = texture(gl, 0, d, { near: true, w: cols, h: rows })
  }

  // ---- sound: one soft pluck per note, minor pentatonic from the bottom row up
  // phones only let sound start from a finger that has just come up, so every such moment wakes it
  function wake() {
    if (!sound) {
      try { navigator.audioSession.type = 'playback' } catch {} // iPhone: also with the silent switch on, like any player
      const a = new (window.AudioContext || window.webkitAudioContext)()
      const out = a.createGain(), low = a.createBiquadFilter(), echo = a.createDelay(1), back = a.createGain(), press = a.createDynamicsCompressor()
      out.gain.value = .5; low.type = 'lowpass'; low.frequency.value = 2100; echo.delayTime.value = .321; back.gain.value = .38
      out.connect(low); low.connect(press); low.connect(echo); echo.connect(back); back.connect(echo); back.connect(press); press.connect(a.destination)
      sound = { a, out, soon: 0 }
    }
    if (sound.a.state !== 'running') { sound.soon = performance.now() + 250; sound.a.resume().catch(() => {}) }
  }
  function pluck(r, len, when = 0) {
    if (!sound || (sound.a.state !== 'running' && performance.now() > sound.soon)) return
    const { a, out } = sound
    const up = clamp(word.H - 1 - r, -6, 24), f = 110 * 2 ** ((Math.floor(up / 5) * 12 + [0, 3, 5, 7, 10][((up % 5) + 5) % 5]) / 12)
    const t = a.currentTime + when + .005, end = t + .25 + len * .16
    for (const [type, det, v] of [['triangle', 0, .16], ['sawtooth', 7, .035], ['sine', -1200, .1]]) {
      const o = a.createOscillator(), g = a.createGain()
      o.type = type; o.frequency.value = f; o.detune.value = det
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0004, end)
      o.connect(g); g.connect(out); o.start(t); o.stop(end + .02)
    }
  }
  const span = () => { const l = notes.filter(n => n.c + off[0] >= 0 && n.c + off[0] < cols); return l.length ? [Math.min(...l.map(n => n.c)) + off[0], Math.max(...l.map(n => n.c + n.len)) + off[0]] : [off[0], off[0] + word.W] }
  function setPlaying(on) {
    playing = on; if (on) { born = 999; ph = span()[0] - .6; lastCol = Math.floor(ph); wake() } else sound?.a.suspend()
    api.onplay?.(on)
  }

  // ---- where the pointer is on the sheet
  function toCell(ex, ey) {
    if (!cam) return null
    const b = canvas.getBoundingClientRect(), p = [ex - b.left - vw / 2, ey - b.top - vh / 2, cam.D], R = cam.R
    const d = [0, 1, 2].map(i => R[i * 3] * p[0] + R[i * 3 + 1] * p[1] + R[i * 3 + 2] * p[2]), e = [-R[2] * cam.D, -R[5] * cam.D, -R[8] * cam.D], t = -e[2] / d[2]
    const x = e[0] + d[0] * t + vw / 2, y = e[1] + d[1] * t + vh / 2; ptr = [x, y]
    const c = Math.floor((x - org[0]) / cw), r = Math.floor((y - org[1]) / ch)
    return c >= 0 && r >= 0 && c < cols && r < rows ? [c - off[0], r - off[1]] : null
  }
  const noteAt = ([c, r]) => notes.findIndex(n => n.r === r && c >= n.c && c < n.c + n.len)
  let tool = null
  function touch(cell) {
    if (!cell) return
    const i = noteAt(cell)
    tool ??= i < 0 ? 'draw' : 'take'
    if (tool === 'draw' && i < 0) { notes.push({ r: cell[1], c: cell[0], len: 1 }); pluck(cell[1], 1) }
    else if (tool === 'take' && i >= 0) { pluck(cell[1], .4); notes.splice(i, 1) }
    else return
    if (player.playing) player.pause()
    born = 999; upload(); api.onedit?.()
  }
  // a quick drag skips cells between two moves: fill them in
  function drag(cell) {
    if (!cell) return
    const a = last ?? cell, n = Math.max(1, Math.abs(cell[0] - a[0]), Math.abs(cell[1] - a[1]))
    for (let i = last ? 1 : n; i <= n; i++) touch([Math.round(a[0] + (cell[0] - a[0]) * i / n), Math.round(a[1] + (cell[1] - a[1]) * i / n)])
    last = cell
  }
  let last = null, finger = null, drew = false
  const free = e => !e.target.closest('a,button,.dock')
  const over = () => { tool = last = finger = null }
  hello.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') {
      if (!finger || e.pointerId !== finger.id) return
      const dx = e.clientX - finger.x, dy = e.clientY - finger.y
      // up and down scrolls the page; the browser takes that over by itself
      if (!finger.on && (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy))) return
      if (!finger.on) { finger.on = true; drag(toCell(finger.x, finger.y)) }
      drag(toCell(e.clientX, e.clientY)); return
    }
    aim = [e.clientX / vw - .5, e.clientY / vh - .5]
    const cell = toCell(e.clientX, e.clientY), on = free(e) ? cell : null
    hover = on ? [on[0] + off[0], on[1] + off[1]] : [-99, -99]; hello.style.cursor = on && noteAt(on) >= 0 ? 'pointer' : 'crosshair'
    if (tool && e.buttons) drag(on)
  })
  hello.addEventListener('pointerdown', e => {
    if (e.button || !free(e) || !e.isPrimary) return
    over()
    if (e.pointerType === 'touch') finger = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false }
    else { wake(); drag(toCell(e.clientX, e.clientY)) }
  })
  hello.addEventListener('pointerup', e => {
    if (!finger || e.pointerId !== finger.id) return
    const tap = !finger.on && Math.hypot(e.clientX - finger.x, e.clientY - finger.y) < 12
    if (tap || finger.on) { drew = true; wake() } // never for a mere scroll: that would stop somebody's music
    if (tap) drag(toCell(finger.x, finger.y))
    over(); ptr = [-9999, -9999]
  })
  hello.addEventListener('touchend', () => { if (drew) wake(); drew = false }, { passive: true })
  hello.addEventListener('pointerleave', () => { hover = [-99, -99]; ptr = [-9999, -9999]; aim = [0, 0] })
  addEventListener('pointerup', over); addEventListener('pointercancel', () => { over(); ptr = [-9999, -9999] })

  let was = performance.now(), resting = false
  function frame(now) {
    const dt = Math.min(.05, (now - was) / 1000); was = now
    if (resting && !playing) return
    if ((document.hidden && drawn) || scrollY >= vh - 1) { if (playing) setPlaying(false); return }
    drawn = true
    const quiet = calm.matches
    lean = lean.map((v, i) => v + ((quiet ? 0 : aim[i]) - v) * Math.min(1, dt * 5))
    cam = { R: rot(-lean[1] * .09, lean[0] * .1, 0), D: 1150 * Math.max(.6, vw / 1440) }

    // the first time, the line writes the name; after that it goes round and round
    if (born < cols + 3) { born += dt * (cols + 6) / 1.5; ph = born }
    else {
      if (playing || !quiet) ph += dt * (playing ? 8.4 : 5)
      const [from, to] = playing ? span() : [-2, cols + 1]
      if (playing) { const col = Math.floor(ph); for (let i = lastCol + 1; i <= col; i++) for (const n of notes) if (n.c + off[0] === i) pluck(n.r, n.len); lastCol = col }
      if (ph > to + (playing ? 1.4 : 0)) { ph = from - (playing ? .6 : 0); lastCol = Math.floor(ph) }
    }
    const line = quiet && !playing ? off[0] + word.W * .62 : ph
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, data); gl.uniform1i(u('uNotes'), 0)
    gl.uniform2f(u('uRes'), canvas.width, canvas.height); gl.uniform1f(u('uPx'), px); gl.uniform2f(u('uCell'), cw, ch); gl.uniform2f(u('uOrg'), ...org); gl.uniform2f(u('uSize'), cols, rows)
    gl.uniformMatrix3fv(u('uR'), true, cam.R); gl.uniform1f(u('uD'), cam.D); gl.uniform1f(u('uPh'), line); gl.uniform1f(u('uBorn'), born); gl.uniform2f(u('uAim'), ...lean); gl.uniform2f(u('uHover'), ...hover); gl.uniform2f(u('uPtr'), ...ptr)
    draw(); follow(line)
  }

  // the notes under the line are tracked: a box, where it is, one thread through all of them
  const pen = trace.getContext('2d')
  function onScreen(c, r) {
    const q = [org[0] + c * cw - vw / 2, org[1] + r * ch - vh / 2], R = cam.R
    const p = [0, 1, 2].map(i => R[i] * q[0] + R[i + 3] * q[1]), k = cam.D / (p[2] + cam.D)
    return [p[0] * k + vw / 2, p[1] * k + vh / 2]
  }
  function follow(ph) {
    pen.setTransform(px, 0, 0, px, 0, 0); if (!clean) pen.clearRect(0, 0, vw, vh); clean = true
    if (calm.matches && !playing) return
    const blobs = [] // lit notes that touch are one blob
    for (const n of notes) {
      const c = n.c + off[0], r = n.r + off[1]; if (ph <= c || ph >= c + n.len + 4) continue
      const me = { c0: c, c1: c + n.len, r0: r, r1: r + 1, a: Math.min(clamp((c + n.len + 4 - ph) / 3), clamp((ph - c) * 3)) }
      for (let i = blobs.length; i--;) { const b = blobs[i]; if (b.c0 < me.c1 && b.c1 > me.c0 && b.r0 <= me.r1 && b.r1 >= me.r0) { Object.assign(me, { c0: Math.min(b.c0, me.c0), c1: Math.max(b.c1, me.c1), r0: Math.min(b.r0, me.r0), r1: Math.max(b.r1, me.r1), a: Math.max(b.a, me.a) }); blobs.splice(i, 1) } }
      blobs.push(me)
    }
    if (!blobs.length) return
    clean = false; pen.lineWidth = 1; pen.strokeStyle = pen.fillStyle = '#20272a'; pen.font = '500 12px "Ubuntu Sans"'; pen.fontStretch = 'condensed'
    let last = null; const drawn_ = []
    for (const b of blobs.sort((a, b) => a.c0 - b.c0 || a.r0 - b.r0)) {
      const P = [[b.c0, b.r0], [b.c1, b.r0], [b.c1, b.r1], [b.c0, b.r1]].map(p => onScreen(...p)), X = P.map(p => p[0]), Y = P.map(p => p[1])
      const x0 = Math.round(Math.min(...X)) - 7.5, x1 = Math.round(Math.max(...X)) + 7.5, y0 = Math.round(Math.min(...Y)) - 7.5, y1 = Math.round(Math.max(...Y)) + 7.5, m = [(x0 + x1) / 2, (y0 + y1) / 2]
      pen.globalAlpha = b.a; pen.strokeRect(x0, y0, x1 - x0, y1 - y0); pen.fillRect(m[0] - 1.5, m[1] - 1.5, 3, 3)
      // no reading on top of another box
      if (!drawn_.some(q => x0 < q[2] && x0 + 76 > q[0] && y0 - 17 < q[3] && y0 > q[1] - 17)) pen.fillText(`${(m[0] / vw).toFixed(3)}  ${(m[1] / vh).toFixed(3)}`, x0, y0 - 5)
      drawn_.push([x0, y0, x1, y1])
      if (last) { pen.beginPath(); pen.moveTo(...last); pen.lineTo(...m); pen.stroke() } last = m
    }
  }

  const api = {
    measure, frame, toggle() { setPlaying(!playing) }, stop() { if (playing) setPlaying(false) },
    rest(on) { resting = on },
    restore() { notes = home.map(n => ({ ...n })); upload() },
  }
  return api
}
