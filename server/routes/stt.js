export async function transcribe(form) {
  if (!process.env.SARVAM_API_KEY) throw new Error('disabled')
  const response = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST', headers: { 'api-subscription-key': process.env.SARVAM_API_KEY },
    body: form, signal: AbortSignal.timeout(7000),
  })
  if (!response.ok) throw new Error('provider')
  const data = await response.json()
  return { transcript: data.transcript || '', confidence: typeof data.confidence === 'number' ? data.confidence : null, locale: data.language_code }
}
