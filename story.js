// Scenery from @efekaksa, shown the way Instagram shows a story highlight.
const shots = [
  {"f": "sunset", "post": "Dc-VzQECMIK", "when": "6 September 2026", "alt": "The sun going down over the sea", "fill": 1, "top": "#51565b", "foot": "#252426"},
  {"f": "window", "post": "Dc-VzQECMIK", "when": "6 September 2026", "alt": "Open doors onto the sea, colored glass above them", "fill": 1, "top": "#1f2026", "foot": "#10111a"},
  {"f": "house", "post": "Cv7bClCtyR4", "when": "14 August 2023", "alt": "A green wooden house by the water", "fill": 0, "top": "#4c5d70", "foot": "#1d2819"},
  {"f": "sheep", "post": "Cv7bClCtyR4", "when": "14 August 2023", "alt": "Sheep grazing by the water", "fill": 0, "top": "#4f7395", "foot": "#4d5726"},
  {"f": "canal", "post": "Cv7bClCtyR4", "when": "14 August 2023", "alt": "A stone bridge over a canal", "fill": 0, "top": "#262e23", "foot": "#3a3c35"},
  {"f": "street", "post": "DfNN2aXCLtC", "when": "1 November 2026", "alt": "A street in Prague in the evening light", "fill": 0, "top": "#6b6b6a", "foot": "#1e1b1a"},
  {"f": "clock", "post": "DfNN2aXCLtC", "when": "1 November 2026", "alt": "The astronomical clock in Prague", "fill": 0, "top": "#423630", "foot": "#403327"},
  {"f": "church", "post": "DfNN2aXCLtC", "when": "1 November 2026", "alt": "Church towers in Prague at dusk", "fill": 0, "top": "#737a82", "foot": "#111620"}
]
const $ = id => document.getElementById(id)
const TURN = 5000, svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`

export function startStory({ button, onopen, onclose }) {
  const box = document.createElement('dialog'); box.id = 'story'; box.setAttribute('aria-label', 'Photos by efekaksa')
  box.innerHTML = `<div class="reel">
    <div class="pics" aria-live="polite"></div>
    <div class="top"><div class="bars">${shots.map(() => '<i><b></b></i>').join('')}</div>
      <img class="ava" src="img/story/cover.webp" alt="" width="32" height="32"><strong>efekaksa</strong><time></time>
      <button class="hold" aria-label="Pause">${svg('<path class="p" d="M7 4.500h3.200v15H7zM13.800 4.500H17v15h-3.200z"/><path class="s" d="M7 4.200v15.600L19.500 12z"/>')}</button>
      <button class="shut" aria-label="Close">${svg('<path class="line" d="M5.500 5.500l13 13M18.500 5.500l-13 13"/>')}</button></div>
    <a class="insta" target="_blank" rel="noopener">${svg('<rect class="line" x="3.500" y="3.500" width="17" height="17" rx="5"/><circle class="line" cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1.300"/>')}Open in Instagram</a>
  </div><button class="step back" aria-label="Previous photo">${svg('<path class="line" d="M14.500 6l-6 6 6 6"/>')}</button><button class="step next" aria-label="Next photo">${svg('<path class="line" d="M9.500 6l6 6-6 6"/>')}</button>`
  document.body.append(box)
  const q = s => box.querySelector(s), reel = q('.reel'), pics = q('.pics'), bars = [...box.querySelectorAll('.bars b')], calm = matchMedia('(prefers-reduced-motion:reduce)')
  const imgs = []
  let at = 0, still = false, held = false, run = null, closing = false

  function load(i) {
    if (!shots[i] || imgs[i]) return imgs[i]
    const s = shots[i], im = new Image(); im.alt = s.alt; im.decoding = 'async'; im.draggable = false; im.className = s.fill ? 'fill' : ''; im.src = `img/story/${s.f}.webp`; im.hidden = true
    pics.append(im); return imgs[i] = im
  }
  const pace = () => { if (run) still || held || document.hidden ? run.pause() : run.play() }
  async function show(i) {
    if (i < 0) i = 0
    if (i >= shots.length) return shut()
    at = i; const s = shots[i], im = load(i)
    imgs.forEach((e, n) => { e.hidden = n !== i })
    reel.style.background = `linear-gradient(${s.top},${s.foot})`; q('time').textContent = s.when; q('.insta').href = `https://www.instagram.com/p/${s.post}/`
    q('.back').disabled = !i
    run?.cancel(); run = null
    bars.forEach((b, n) => { b.style.transform = `scaleX(${n < i || (n === i && calm.matches) ? 1 : 0})` })
    await im.decode().catch(() => {}); load(i + 1); load(i + 2)
    if (at !== i || run || !box.open || calm.matches) return // with less motion it waits for you
    run = bars[i].animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: TURN, fill: 'forwards' }); run.onfinish = () => show(at + 1); pace()
  }
  // it grows out of the button and goes back into it
  function fly(back) {
    if (calm.matches) return null
    const a = button.querySelector('.ring').getBoundingClientRect(), b = reel.getBoundingClientRect(), k = a.width / b.width
    const small = { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${k})`, clipPath: `inset(${(b.height - b.width) / 2}px 0 round ${b.width / 2}px)`, opacity: .4 }
    const big = { transform: 'none', clipPath: `inset(0 round ${getComputedStyle(reel).borderRadius})`, opacity: 1 }
    return reel.animate(back ? [big, small] : [small, big], { duration: back ? 240 : 380, easing: 'cubic-bezier(.2,.9,.25,1)' })
  }
  function open() {
    if (box.open) return
    still = held = closing = false; q('.hold').classList.remove('off'); q('.hold').setAttribute('aria-label', 'Pause'); reel.style.transform = ''
    box.showModal(); box.classList.add('in'); document.documentElement.style.overflow = 'hidden'; onopen?.(); show(0); fly()
  }
  async function shut() {
    if (closing || !box.open) return
    closing = true; run?.cancel(); run = null; box.classList.remove('in'); const f = fly(true); reel.style.transform = ''
    if (f) await f.finished.catch(() => {})
    box.close(); document.documentElement.style.overflow = ''; button.classList.add('seen'); button.focus({ preventScroll: true, focusVisible: false }); onclose?.()
  }
  button.onclick = open; q('.shut').onclick = shut; q('.back').onclick = () => show(at - 1); q('.next').onclick = () => show(at + 1)
  box.addEventListener('cancel', e => { e.preventDefault(); shut() })
  q('.hold').onclick = () => { still = !still; q('.hold').classList.toggle('off', still); q('.hold').setAttribute('aria-label', still ? 'Play' : 'Pause'); pace() }
  q('.insta').addEventListener('click', () => { if (!still) q('.hold').click() })
  document.addEventListener('visibilitychange', pace)
  box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'ArrowLeft') show(at - 1); else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); q('.hold').click() } })

  // tap the sides to go on or back, hold to stop, pull down to close
  let from = null
  box.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button,a')) return
    from = { x: e.clientX, y: e.clientY, t: performance.now(), out: !e.target.closest('.reel'), id: e.pointerId }; if (!from.out) { held = true; pace(); box.setPointerCapture(e.pointerId) }
  })
  box.addEventListener('pointermove', e => { if (from && !from.out && e.pointerId === from.id) { const d = Math.max(0, e.clientY - from.y); if (e.pointerType === 'touch' && d > 8) reel.style.transform = `translateY(${d}px) scale(${1 - Math.min(.12, d / 2400)})` } })
  const let_go = e => {
    if (!from) return
    const f = from, dx = e.clientX - f.x, dy = e.clientY - f.y, quick = performance.now() - f.t < 280; from = null; held = false
    if (f.out) return e.type === 'pointerup' && shut()
    if (e.type === 'pointerup' && e.pointerType === 'touch' && dy > 110) return shut()
    reel.style.transform = ''; pace()
    if (e.type !== 'pointerup') return
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) return show(at + (dx < 0 ? 1 : -1))
    if (quick && Math.hypot(dx, dy) < 12) { const r = reel.getBoundingClientRect(); show(at + (e.clientX < r.left + r.width * .33 ? -1 : 1)) }
  }
  box.addEventListener('pointerup', let_go); box.addEventListener('pointercancel', let_go)
  return { get open() { return box.open } }
}
