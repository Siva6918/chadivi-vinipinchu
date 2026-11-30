export const pages = [
  {
    id: 'telugu-textbook', title: 'A little story', subtitle: 'Class 3 · Telugu textbook',
    language: 'te', kind: 'textbook', tag: 'తెలుగు', color: 'sage',
    lines: ['మన ఊరు', 'మా ఊరు చాలా అందంగా ఉంటుంది.', 'మా ఊరిలో పెద్ద చెట్టు ఉంది.', 'చెట్టు మీద పక్షులు పాటలు పాడుతాయి.'],
    underlined: 2, highlighted: 3,
  },
  {
    id: 'hindi-bank-letter', title: 'A letter from the bank', subtitle: 'Hindi · Everyday reading',
    language: 'hi', kind: 'bank', tag: 'हिन्दी', color: 'peach',
    lines: ['बैंक का पत्र', 'कृपया अपना केवाईसी फॉर्म जमा करें।', 'अंतिम तिथि: 20 दिसंबर 2026।', 'अपना पहचान पत्र बैंक में साथ लाएं।'],
    underlined: 2, highlighted: 2,
  },
  {
    id: 'english-medicine-label', title: 'A medicine label', subtitle: 'English · Read with care',
    language: 'en', kind: 'medicine', tag: 'English', color: 'blue',
    lines: ['DEMO MEDICINE LABEL', 'Sample only — not medical advice.', 'Take 1 tablet twice daily after food.', 'Keep out of reach of children.'],
    dose: 'Take 1 tablet twice daily after food.', underlined: 2, highlighted: 3,
  },
]
export async function renderPage(page) {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1000; canvas.height = 1250
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fffdf7'; ctx.fillRect(0, 0, 1000, 1250)
  ctx.fillStyle = '#c65a33'; ctx.font = '20px "DM Sans", sans-serif'
  ctx.fillText(page.kind === 'textbook' ? '3వ తరగతి  /  తెలుగు వాచకం' : page.subtitle, 80, 85)
  const words = []
  page.lines.forEach((text, line) => {
    const y = 180 + line * 120
    ctx.font = `${line === 0 ? '600 46' : '34'}px ${page.language === 'te' ? '"Noto Sans Telugu",' : ''} sans-serif`
    let x = 80
    text.split(/\s+/).forEach(text => {
      const width = ctx.measureText(text).width
      const bbox = { x0: x, y0: y - 46, x1: x + width, y1: y + 14 }
      if (line === page.highlighted) { ctx.fillStyle = '#f9e9a5'; ctx.fillRect(x - 4, y - 44, width + 12, 61) }
      ctx.fillStyle = '#34483b'; ctx.fillText(text, x, y)
      if (line === page.underlined) { ctx.fillRect(x, y + 16, width, 2) }
      words.push({ index: words.length, text, bbox, line, confidence: 100 })
      x += width + 15
    })
  })
  // Simple printed illustration, never learner data.
  if (page.kind === 'textbook') {
    ctx.fillStyle = '#eee9db'; ctx.beginPath(); ctx.ellipse(520, 1050, 340, 45, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#a87851'; ctx.fillRect(490, 775, 40, 270)
    for (const [x, y, r, color] of [[420, 770, 110, '#b7c6a1'], [570, 730, 135, '#a0b98a'], [470, 660, 115, '#bccda4']]) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
    }
    ctx.strokeStyle = '#566e4c'; ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(680, 680); ctx.quadraticCurveTo(700, 660, 720, 680); ctx.quadraticCurveTo(740, 660, 760, 680); ctx.stroke()
  }
  return { ...page, text: page.lines.join('\n'), lines: page.lines.map((text, index) => ({ text, index, language: page.language })), words, width: 1000, height: 1250, image: canvas.toDataURL(), confidence: 100, canvas }
}
