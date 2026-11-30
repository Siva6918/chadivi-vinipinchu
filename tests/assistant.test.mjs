import test from 'node:test'
import assert from 'node:assert/strict'
import { validateAssistantResponse } from '../src/utils/assistant-response.js'
test('natural reading requests can resolve only to allowed actions', () => {
  assert.deepEqual(validateAssistantResponse({ intent: 'photo', reply: 'Of course. Let us photograph your page.' }), {
    available: true, intent: 'photo', reply: 'Of course. Let us photograph your page.',
  })
})
test('assistant cannot invent arbitrary actions or claim numeric results', () => {
  assert.throws(() => validateAssistantResponse({ intent: 'delete', reply: 'Done.' }))
  assert.throws(() => validateAssistantResponse({ intent: 'unknown', reply: 'You scored 100 percent.' }))
})
test('empty, overlong and malformed AI replies are rejected', () => {
  assert.throws(() => validateAssistantResponse({ intent: 'unknown', reply: '' }))
  assert.throws(() => validateAssistantResponse({ intent: 'unknown', reply: 'one two three four five six seven eight nine ten eleven twelve.' }))
  assert.throws(() => validateAssistantResponse({ intent: 'help', reply: 'One. Two. Three.' }))
  assert.throws(() => validateAssistantResponse(null))
})
