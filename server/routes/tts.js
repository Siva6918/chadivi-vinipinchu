export async function synthesize(text, locale) {
  if (!process.env.SARVAM_API_KEY) throw new Error('disabled')
  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ inputs: [text], target_language_code: locale, speaker: 'anushka', model: 'bulbul:v2', pace: 0.8, enable_preprocessing: false }),
    signal: AbortSignal.timeout(7000),
  })
  if (!response.ok) throw new Error('provider')
  const data = await response.json()
  if (!data.audios?.[0]) throw new Error('provider')
  return { audio: data.audios[0] }
}
