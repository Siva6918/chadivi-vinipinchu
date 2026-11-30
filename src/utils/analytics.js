import { read, write } from './storage'
import { isPilot } from '../config/settings'
let chain = Promise.resolve(), syncing = false
const mutate = fn => { chain = chain.then(fn).catch(() => {}); return chain }
export function event(name, data = {}) {
  if (!isPilot()) return
  return enqueue('events', { event: name, id: crypto.randomUUID(), category: data.category, value: data.value })
}
export function enqueue(type, value) {
  if (!isPilot()) return Promise.resolve()
  return mutate(async () => {
    const queue = await read('sync-queue')
    if (!await write('sync-queue', [...queue, { type, value }].slice(-300))) window.dispatchEvent(new CustomEvent('pilot-notice', { detail: 'storageError' }))
  }).then(() => sync())
}
export async function sync() {
  if (syncing || !isPilot() || !navigator.onLine) return
  syncing = true
  try {
    const { api } = await import('../providers/client')
    while (navigator.onLine) {
      await chain
      const queue = await read('sync-queue')
      if (!queue.length) break
      const item = queue[0]
      try {
        await api(item.type === 'events' ? 'events' : item.type, item.type === 'events' ? { events: [item.value] } : item.value)
      } catch { break }
      await mutate(async () => {
        const latest = await read('sync-queue')
        await write('sync-queue', latest.filter(entry => !(entry.type === item.type && entry.value.id === item.value.id)))
      })
    }
    window.dispatchEvent(new CustomEvent('pilot-synced'))
  } finally { syncing = false }
}
