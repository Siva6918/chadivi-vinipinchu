export const assistantIntents = ['photo', 'whole', 'underline', 'highlight', 'explain', 'practice', 'repeat', 'slower', 'next', 'previous', 'stop', 'progress', 'help', 'unknown']
export function validateAssistantResponse(value) {
  if (!value || !assistantIntents.includes(value.intent) || typeof value.reply !== 'string' || value.reply.length > 350) throw new Error('provider')
  const sentences = value.reply.match(/[^.!?।]+[.!?।]?/gu) || []
  if (!sentences.length || sentences.length > 2 || sentences.some(s => s.trim().split(/\s+/u).length >= 12) || /\p{N}/u.test(value.reply)) throw new Error('provider')
  return { available: true, intent: value.intent, reply: value.reply }
}
