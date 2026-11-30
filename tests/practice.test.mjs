import test from 'node:test'
import assert from 'node:assert/strict'
import { alignReading, practiceResult } from '../src/features/practice.js'
const page = text => ({ title: 'Test page', words: text.split(' ').map(text => ({ text })) })

test('fast phrase evaluates every word, including words after one error', () => {
  const source = page('the small cat sat near home')
  const result = alignReading('the big cat sat near home', source.words)
  assert.equal(result.length, 6)
  assert.deepEqual(result.filter(word => !word.correct).map(word => word.index), [1])
  assert.equal(result.filter(word => word.correct).length, 5)
})
test('repeating a word does not shift the rest of the reading', () => {
  const source = page('the cat sat near home')
  const result = alignReading('the the cat sat near home', source.words)
  assert.equal(result.length, 5)
  assert.ok(result.every(word => word.correct))
})
test('omitting a word flags that word, not every following word', () => {
  const source = page('one two three four')
  const result = alignReading('one three four', source.words)
  assert.deepEqual(result, [
    { index: 0, correct: true }, { index: 1, correct: false },
    { index: 2, correct: true }, { index: 3, correct: true },
  ])
})
test('phrase alignment supports continued reading from a word offset', () => {
  assert.deepEqual(alignReading('three four', page('one two three four').words, 2), [
    { index: 2, correct: true }, { index: 3, correct: true },
  ])
})
test('silence is not a wrong word and unspoken trailing words are not consumed', () => {
  const source = page('one two three four')
  assert.deepEqual(alignReading('', source.words), [])
  assert.equal(alignReading('one two', source.words).length, 2)
})
test('score preserves the first-attempt missed word', () => {
  const result = practiceResult(page('one two three four'), { 0: 'correct', 1: 'missed', 2: 'correct', 3: 'correct' })
  assert.equal(result.score, 75)
  assert.equal(result.correct, 3)
})
