// Conservative pixel heuristic; uncertain results use numbered-line selection.
export function detectScope(canvas, words, type) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  return words.filter(word => {
    const { x0, x1, y0, y1 } = word.bbox
    const x = Math.max(0, Math.floor(x0)), y = Math.max(0, Math.floor(type === 'underline' ? y1 : y0))
    const w = Math.min(canvas.width - x, Math.max(1, Math.floor(x1 - x0)))
    const h = Math.min(canvas.height - y, Math.max(1, type === 'underline' ? 7 : Math.floor(y1 - y0)))
    if (w < 1 || h < 1) return false
    const { data } = ctx.getImageData(x, y, w, h)
    let found = 0
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]]
      if (type === 'highlight' ? Math.max(r, g, b) - Math.min(r, g, b) > 65 && g > 130 : r < 100 && g < 100 && b < 100) found++
    }
    return found / (w * h) > (type === 'highlight' ? 0.2 : 0.28)
  }).map(w => w.index)
}
