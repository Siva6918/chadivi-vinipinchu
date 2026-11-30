// Adapter contract for an Indic document-AI gateway. No photographs are saved.
// Sarvam Vision's asynchronous jobs require file staging; this MVP refuses that
// retention path. Configure an audited in-memory, synchronous gateway instead.
export async function scanPage(image, locale) {
  const endpoint = process.env.DOCUMENT_AI_URL
  if (!endpoint || !process.env.SARVAM_API_KEY) throw new Error('disabled')
  const response = await fetch(endpoint, {
    method: 'POST', headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ image, locale, retain: false, word_boxes: true }),
    signal: AbortSignal.timeout(7000),
  })
  if (!response.ok) throw new Error('provider')
  const data = await response.json()
  if (typeof data.text !== 'string' || !Array.isArray(data.words) || data.words.length > 3000 || !Number.isFinite(data.confidence)) throw new Error('provider')
  return data
}
