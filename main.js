import { player, layLanes, tick } from './player.js'
import { startRoll } from './roll.js'
import { startCarousel } from './carousel.js'
import { startStory } from './story.js'
import { calm } from './gl.js'
const $ = id => document.getElementById(id)

await Promise.race([Promise.all(['700 20px', '600 20px', '500 20px'].map(w => document.fonts.load(w + ' "Ubuntu Sans"'))), new Promise(r => setTimeout(r, 1500))])
const roll = startRoll({ canvas: $('roll'), trace: $('trace'), hello: $('hello'), player })
const cards = startCarousel({ section: $('visuals'), canvas: $('cards'), over: $('blobs'), picks: $('picks'), close: $('close'), key: $('track') })

let width = 0
function fit() {
  // phones change the height while you scroll; only a new width moves things
  if (innerWidth === width && matchMedia('(pointer:coarse)').matches) return
  if (document.fullscreenElement) return cards?.measure()
  width = innerWidth; roll?.measure(); layLanes(); cards?.measure()
}
fit(); addEventListener('resize', fit)

if (roll) {
  $('playname').onclick = () => { player.pause(); roll.toggle() }
  roll.onplay = on => { $('playname').setAttribute('aria-pressed', on); $('playname').setAttribute('aria-label', on ? 'Stop' : 'Play the notes') }
  roll.onedit = () => { $('fixname').hidden = false }
  $('fixname').onclick = () => { roll.restore(); $('fixname').hidden = true }
  player.onstart = () => roll.stop()
}

const story = startStory({ button: $('photos'), onopen: () => roll?.rest(true), onclose: () => roll?.rest(false) })

// brow's section wears the color of brow's sidebar in the film
const film = $('browfilm'), dab = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); dab.canvas.width = dab.canvas.height = 1
new IntersectionObserver(([e]) => { e.isIntersecting && !calm.matches ? film.play().catch(() => {}) : film.pause() }, { threshold: .15 }).observe(film)
setInterval(() => {
  if (film.paused || film.readyState < 2) return
  const w = film.videoWidth, h = film.videoHeight
  dab.drawImage(film, w * .12, h * .91, w * .05, h * .02, 0, 0, 1, 1)
  const [r, g, b] = dab.getImageData(0, 0, 1, 1).data, dark = r * .3 + g * .59 + b * .11 < 135
  $('brow').style.setProperty('--wear', `rgb(${r},${g},${b})`); $('brow').style.setProperty('--ink', dark ? '#f8f7f4' : '#17191c')
}, 90)

function loop(t) { tick(); roll?.frame(t); if (!story.open) cards?.frame(t); requestAnimationFrame(loop) }
requestAnimationFrame(loop)
