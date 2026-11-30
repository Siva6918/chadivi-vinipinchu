import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreBaseline } from '../src/features/baseline.js'

test('spaced English letters complete the first stage', () => {
  assert.deepEqual(scoreBaseline('a b c d', 'a b c d', true), { total: 4, correct: 4, complete: true })
})
test('compact Android ABCD transcription completes the first stage', () => {
  assert.equal(scoreBaseline('ABCD', 'a b c d', true).complete, true)
})
test('spoken English letter names and punctuation are accepted', () => {
  assert.equal(scoreBaseline('ay bee see dee', 'a b c d', true).complete, true)
  assert.equal(scoreBaseline('A. B. C. D.', 'a b c d', true).complete, true)
})
test('partial or wrong letters never trigger complete interim advancement', () => {
  assert.deepEqual(scoreBaseline('ABC', 'a b c d', true), { total: 4, correct: 3, complete: false })
  assert.equal(scoreBaseline('a b x d', 'a b c d', true).complete, false)
  assert.equal(scoreBaseline('', 'a b c d', true).complete, false)
})
test('letter aliases do not alter word-stage scoring', () => {
  assert.equal(scoreBaseline('bee', 'b').correct, 0)
  assert.equal(scoreBaseline('home tree bird water', 'home tree bird water').complete, true)
})
test('Telugu and Hindi letter sequences still complete normally', () => {
  assert.equal(scoreBaseline('అ ఆ ఇ ఈ', 'అ ఆ ఇ ఈ').complete, true)
  assert.equal(scoreBaseline('अ आ इ ई', 'अ आ इ ई').complete, true)
})
