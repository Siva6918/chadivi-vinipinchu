import test from 'node:test'
import assert from 'node:assert/strict'
import { isGreeting } from '../src/voice/greetings.js'
import { needsConfirmation } from '../src/utils/confidence.js'
test('hi hello receives a greeting intent, including repeated punctuated words', () => {
  for (const value of ['hi', 'hello', 'Hi hello!', 'hey, hello.']) assert.equal(isGreeting(value), true)
})
test('Telugu and Hindi greetings are recognized', () => {
  for (const value of ['హాయ్ హలో', 'నమస్తే', 'नमस्ते', 'हेलो']) assert.equal(isGreeting(value), true)
})
test('greetings never swallow real page commands or unrelated words', () => {
  for (const value of ['', 'this', 'take a photo', 'hello take a photo', 'hello remind me Friday']) assert.equal(isGreeting(value), false)
})
test('missing confidence needs confirmation rather than an invented percentage', () => {
  assert.equal(needsConfirmation(null), true)
  assert.equal(needsConfirmation(undefined), true)
  assert.equal(needsConfirmation(NaN), true)
})
