import { prompt } from '../config/languages'
import { explainWithProvider } from '../providers/llm'
export async function explain(page, id) {
  // Curated demos have exact, source-matched explanations.
  if (['bank', 'medicine', 'textbook'].includes(page.kind)) return prompt(id, page.kind, { dose: page.dose || '' })
  return explainWithProvider(page.text, id)
}
