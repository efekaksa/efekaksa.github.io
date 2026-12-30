// Two fingers on a trackpad. A swipe that starts sideways belongs to `el` until it ends (the browser would
// otherwise go back a page); one that starts up or down is left to the page.
export function fingers(el, { start, move, end }) {
  let last = 0, mode = null, timer = 0
  el.addEventListener('wheel', e => {
    if (e.ctrlKey) return
    const now = performance.now(), k = e.deltaMode === 1 ? 16 : 1, dx = e.deltaX * k, dy = e.deltaY * k
    if (now - last > 140) mode = null
    last = now
    if (!dx && !dy) return
    if (!mode) { mode = Math.abs(dx) >= Math.abs(dy) * .7 ? 'ours' : 'page'; if (mode === 'ours') start?.() }
    else if (mode === 'page' && e.cancelable && Math.abs(dx) > 3 && Math.abs(dx) > Math.abs(dy) * 2) { mode = 'ours'; start?.() }
    if (mode === 'page') return
    e.preventDefault(); move(dx, dy)
    clearTimeout(timer); timer = setTimeout(() => end?.(), 90)
  }, { passive: false })
}
