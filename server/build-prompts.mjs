// Build-time only. Reads a server environment variable, never writes the key.
import { readFile, mkdir, writeFile, access } from 'node:fs/promises'
if (!process.env.SARVAM_API_KEY) throw new Error('SARVAM_API_KEY must be configured in the build environment.')
let generated = 0
for (const id of ['te', 'hi', 'en']) {
  const prompts = JSON.parse(await readFile(`src/i18n/${id}.json`, 'utf8'))
  await mkdir(`public/audio/${id}`, { recursive: true })
  for (const [key, text] of Object.entries(prompts)) {
    if (text.includes('{')) continue
    const path = `public/audio/${id}/${key}.wav`
    try { await access(path); continue } catch {}
    const response = await fetch('https://api.sarvam.ai/text-to-speech', {
      method: 'POST', headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs: [text], target_language_code: `${id}-IN`, speaker: 'anushka', model: 'bulbul:v2', pace: 0.8, enable_preprocessing: false }),
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw new Error(`Prompt generation failed (${response.status}); no provider response logged.`)
    const data = await response.json()
    if (!data.audios?.[0]) throw new Error('Provider returned no prompt audio.')
    await writeFile(path, Buffer.from(data.audios[0], 'base64'))
    generated++
  }
}
console.log(JSON.stringify({ generated, languages: 3 }))
