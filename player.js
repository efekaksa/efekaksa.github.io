// The beats as clips, and the player. The sound comes from SoundCloud's own embed;
// nothing is asked of SoundCloud until somebody presses play.
import tracks from './tracks.js'
import { clamp, calm } from './gl.js'
import { fingers } from './hands.js'
const $ = id => document.getElementById(id)
const HOME = 'https://soundcloud.com/efekaksa/'
const loud = (w, f) => { const i = clamp(f) * (w.length - 1), a = i | 0, v = q => (w.charCodeAt(Math.min(q, w.length - 1)) - 48) / 63; return v(a) + (v(a + 1) - v(a)) * (i - a) }
const clock = ms => { const s = Math.max(0, Math.round(ms / 1000)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') }

export const player = { playing: false, now: -1, onstart: null, pause: () => widget?.pause() }
let widget = null, pos = 0, posAt = 0, volume = 80, holding = false, waiting = 0, clips = []

function wave(canvas, w, played = -1, tint) {
  const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = canvas.width = r.width * d, H = canvas.height = r.height * d
  const x = canvas.getContext('2d'), step = 2 * d, n = W / step | 0
  for (let i = 0; i < n; i++) {
    const v = loud(w, i / n), h = Math.max(d, v * v * (H - 8 * d) * (.5 + .5 * Math.abs(Math.sin(i * 12.9898 + w.charCodeAt(i % w.length)))))
    x.fillStyle = tint || (i / n < played ? '#a5e024' : '#59666b'); x.fillRect(i * step, (H - h) / 2, step - d * .5, h)
  }
}

// The beats lie on a desk that is wider than the window, as in an arrangement: five lanes, every clip as
// long as its beat, none starting at the same bar. Two fingers, a drag or a swipe move around on it.
const desk = $('desk'), LANES = 5
export function layLanes() {
  const box = $('lanes'), per = Math.ceil(tracks.length / LANES), vw = desk.clientWidth
  if (!clips.length) clips = tracks.map((t, i) => {
    const el = document.createElement('button'); el.className = 'clip'
    el.innerHTML = '<b></b><canvas></canvas>'; el.firstChild.textContent = t[0]; el.setAttribute('aria-label', `Play ${t[0]}, ${clock(t[1])}`)
    el.onclick = e => {
      if (panned) return
      if (player.now !== i) return play(i)
      const r = el.getBoundingClientRect()
      if (e.detail && e.clientY > r.top + 28) seek((e.clientX - r.left) / r.width); else widget?.toggle()
    }
    box.append(el); return el
  })
  const rows = Array.from({ length: LANES }, (_, k) => tracks.slice(k * per, k * per + per).map((t, n) => k * per + n))
  const slack = [0, .62, .2, .9, .4], sum = r => r.reduce((s, i) => s + tracks[i][1], 0), full = Math.max(...rows.map(sum))
  const wide = Math.max(vw * 1.9, full / 1000 * (vw < 760 ? 2.1 : 3)), edge = Math.max(18, Math.min(64, vw * .042)), free = Math.max(vw * .16, 60), lane = box.clientHeight / LANES
  rows.forEach((r, k) => {
    let x = Math.min(edge + free * slack[k] + (wide - wide * sum(r) / full) * slack[k], edge + vw * .46 * slack[k])
    for (const i of r) { const w = tracks[i][1] / full * wide; Object.assign(clips[i].style, { left: x + 'px', width: w - 6 + 'px', top: k * lane + 3 + 'px', height: lane - 6 + 'px' }); x += w }
  })
  box.style.width = wide + free + edge * 2 + 'px'
  clips.forEach((el, i) => wave(el.children[1], tracks[i][3], -1, i === player.now ? '#1b2210' : '#dfe3e2'))
}
fingers(desk, { move(dx, dy) { desk.scrollLeft += dx; if (Math.abs(dy) > Math.abs(dx) * .4) scrollBy({ top: dy, behavior: 'instant' }) } })
// with a mouse the desk is dragged, and glides on a little
let panned = false, glide = 0
desk.addEventListener('pointerdown', e => {
  panned = false; glide = 0; if (e.pointerType !== 'mouse' || e.button) return
  const x0 = e.clientX, from = desk.scrollLeft; let x = x0, v = 0
  const move = m => { v = v * .6 + (x - m.clientX) * .4; x = m.clientX; if (Math.abs(x - x0) > 5) { panned = true; desk.classList.add('held') } if (panned) desk.scrollLeft = from + x0 - x }
  const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); desk.classList.remove('held'); if (panned && !calm.matches) glide = v }
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
})
desk.addEventListener('dragstart', e => e.preventDefault())
function dye(i, on) { const el = clips[i]; if (!el) return; el.classList.toggle('on', on); wave(el.children[1], tracks[i][3], -1, on ? '#1b2210' : '#dfe3e2') }
function show(el) { const a = el.offsetLeft, b = a + el.offsetWidth, l = desk.scrollLeft, w = desk.clientWidth; if (a < l + 20 || b > l + w - 20) desk.scrollTo({ left: b - a > w - 40 ? a - 20 : a - (w - (b - a)) / 2, behavior: calm.matches ? 'auto' : 'smooth' }) }

const load = () => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://w.soundcloud.com/player/api.js'; s.onload = ok; s.onerror = no; document.head.append(s) })
const say = t => { $('oops').hidden = !t; $('oops').textContent = t || '' }

async function play(i) {
  dye(player.now, false)
  player.now = i; pos = 0; posAt = 0
  const [title, , slug] = tracks[i], url = HOME + slug
  dye(i, true); show(clips[i]); $('head').hidden = false; $('title').textContent = title; $('onsc').href = url; $('player').hidden = false; $('player').classList.remove('stuck')
  document.body.classList.add('has-player'); say(''); player.onstart?.(); paint()
  clearTimeout(waiting)
  waiting = setTimeout(() => { if (!player.playing) { $('player').classList.add('stuck'); say('Your browser wants you to press play in here yourself.') } }, 6000)
  const o = { auto_play: true, show_artwork: false, show_comments: false, hide_related: true, visual: false }
  if (widget) return widget.load(url, { ...o, callback: () => widget.setVolume(volume) })
  const f = document.createElement('iframe'); f.allow = 'autoplay; encrypted-media'; f.title = 'SoundCloud player'
  f.src = 'https://w.soundcloud.com/player/?' + new URLSearchParams({ url, ...o }); $('widget').append(f)
  try { await load() } catch { clearTimeout(waiting); $('player').classList.add('stuck'); return say('SoundCloud can’t be reached from here right now.') }
  widget = SC.Widget(f); const E = SC.Widget.Events
  widget.bind(E.READY, () => widget.setVolume(volume))
  widget.bind(E.PLAY, () => { player.playing = true; posAt = performance.now(); clearTimeout(waiting); $('player').classList.remove('stuck'); say(''); look(); player.onstart?.() })
  widget.bind(E.PAUSE, () => { pos = at(); player.playing = false; look() })
  widget.bind(E.PLAY_PROGRESS, e => { pos = e.currentPosition; posAt = performance.now() })
  widget.bind(E.FINISH, () => { player.playing = false; play((player.now + 1) % tracks.length) })
  widget.bind(E.ERROR, () => { clearTimeout(waiting); player.playing = false; look(); say('SoundCloud won’t play this one here. The link on the right opens it there.') })
}
const at = () => pos + (player.playing && posAt ? Math.min(1500, performance.now() - posAt) : 0)
function seek(f) { pos = f * tracks[player.now][1]; posAt = performance.now(); widget?.seekTo(pos); if (!player.playing) widget?.play(); paint() }
function look() { $('player').classList.toggle('playing', player.playing); $('toggle').setAttribute('aria-label', player.playing ? 'Pause' : 'Play') }
let painted = -1
function paint() { const t = tracks[player.now], f = at() / t[1]; painted = f; wave($('scope'), t[3], f); $('time').textContent = `${clock(at())} / ${clock(t[1])}`; if (!holding) $('seek').value = f * 1000 }

export function tick() {
  if (Math.abs(glide) > .3) { desk.scrollLeft += glide; glide *= .94 }
  if (player.now < 0) return
  const t = tracks[player.now], f = clamp(at() / t[1]), el = clips[player.now]
  if (Math.abs(f - painted) > .0012) paint()
  $('head').style.transform = `translateX(${el.offsetLeft + f * el.clientWidth}px)`
}

$('toggle').onclick = () => widget?.toggle()
$('prev').onclick = () => play((player.now + tracks.length - 1) % tracks.length)
$('next').onclick = () => play((player.now + 1) % tracks.length)
$('seek').oninput = e => { holding = true; $('time').textContent = clock(e.target.value / 1000 * tracks[player.now][1]) }
$('seek').onchange = e => { holding = false; seek(e.target.value / 1000) }
const knob = $('knob')
function turn(v) { volume = clamp(Math.round(v), 0, 100); knob.style.setProperty('--turn', volume * 2.7 - 135 + 'deg'); knob.style.setProperty('--full', volume * .75 + '%'); knob.setAttribute('aria-valuenow', volume); widget?.setVolume(volume) }
turn(80)
knob.onpointerdown = e => { knob.setPointerCapture(e.pointerId); const y = e.clientY, x = e.clientX, v = volume; knob.onpointermove = m => turn(v + (y - m.clientY + m.clientX - x) * .7) }
knob.onpointerup = knob.onpointercancel = () => { knob.onpointermove = null }
knob.onkeydown = e => { const d = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, Home: -100, End: 100 }[e.key]; if (d) { e.preventDefault(); turn(volume + d) } }
knob.addEventListener('wheel', e => { e.preventDefault(); turn(volume - e.deltaY * .15) }, { passive: false })
