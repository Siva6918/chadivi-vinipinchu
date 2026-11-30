export function isGreeting(text) {
  const words = text.toLowerCase().replace(/[.,!?।]/gu, ' ').trim().split(/\s+/)
  const greetings = new Set(['hi', 'hello', 'hey', 'హాయ్', 'హలో', 'నమస్తే', 'नमस्ते', 'हेलो'])
  return words.length > 0 && words.every(word => greetings.has(word))
}
