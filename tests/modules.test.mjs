import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { normalize, levenshtein, matches } from '../src/utils/fuzzy.js'
import { needsConfirmation, unclearPhoto } from '../src/utils/confidence.js'
import { parseReminder } from '../src/features/reminders.js'
import { weeklyProgress } from '../src/features/progress.js'
import { read, write, preference } from '../src/utils/storage.js'

test('launch languages have matching, nonempty spoken-prompt keys', async () => {
  const tables = await Promise.all(['te', 'hi', 'en'].map(async id =>
    JSON.parse(await readFile(new URL(`../src/i18n/${id}.json`, import.meta.url), 'utf8')),
  ))
  const keys = Object.keys(tables[2]).sort()
  for (const table of tables) {
    assert.deepEqual(Object.keys(table).sort(), keys)
    for (const value of Object.values(table)) assert.ok(typeof value === 'string' && value.trim())
  }
})

test('Unicode normalization preserves Telugu and Hindi marks', () => {
  assert.equal(normalize('Hello, WORLD!'), 'helloworld')
  assert.equal(normalize('తెలుగు!'), 'తెలుగు')
  assert.equal(normalize('हिन्दी।'), 'हिन्दी')
})

test('fuzzy matching tolerates small long-word differences, not wrong short words', () => {
  assert.equal(levenshtein('tablet', 'tablets'), 1)
  assert.equal(matches('tablet', 'tablets'), true)
  assert.equal(matches('cat', 'bank'), false)
  assert.equal(matches('', ''), false)
})

test('recognition and OCR confidence boundaries are explicit', () => {
  assert.equal(needsConfirmation(0.59), true)
  assert.equal(needsConfirmation(0.6), false)
  assert.equal(unclearPhoto(54), true)
  assert.equal(unclearPhoto(55), false)
})

test('Friday reminders resolve to the next Friday at 9 AM local time', () => {
  const monday = new Date(2026, 0, 5, 10)
  const result = parseReminder('remind me Friday to go to the bank', monday)
  assert.equal(result.date, '2026-01-09T09:00')
  assert.equal(monday.getDate(), 5, 'parser must not mutate its input clock')
})

test('Telugu and Hindi weekday aliases resolve consistently', () => {
  const monday = new Date(2026, 0, 5, 10)
  assert.equal(parseReminder('శుక్రవారం బ్యాంకుకు వెళ్లాలని గుర్తు చేయి', monday).date, '2026-01-09T09:00')
  assert.equal(parseReminder('शुक्रवार बैंक जाना याद दिलाना', monday).date, '2026-01-09T09:00')
})

test('unknown reminder dates require user selection rather than guessing', () => {
  assert.equal(parseReminder('sometime later').date, '')
  assert.equal(parseReminder('Friday at 2 pm', new Date(2026, 0, 5)).date, '2026-01-09T14:00')
})

test('weekly summary weights accuracy by words and excludes old sessions', () => {
  const recent = new Date(Date.now() - 86400000).toISOString()
  const old = new Date(Date.now() - 8 * 86400000).toISOString()
  assert.deepEqual(weeklyProgress([
    { date: recent, total: 10, correct: 6 },
    { date: recent, total: 5, correct: 3 },
    { date: old, total: 100, correct: 100 },
  ]), { sessions: 2, words: 15, score: 60 })
  assert.deepEqual(weeklyProgress([]), { sessions: 0, words: 0, score: 0 })
})

test('unavailable browser storage returns fallbacks without crashing', async () => {
  // Node has no IndexedDB: this tests the error path, not persistence.
  assert.deepEqual(await read('test-key', ['fallback']), ['fallback'])
  assert.equal(await write('test-key', []), false)
  assert.equal(preference('test-key', 'fallback'), 'fallback')
})
