const DB = 'chadivi-private'
export function setStorageProfile(id) { savePreference('storage-profile', id) }
const scopedKey = key => `${preference('storage-profile', 'demo')}:${key}`
export async function read(key, fallback = []) {
  key = scopedKey(key)
  try {
    const db = await open()
    return await new Promise(resolve => {
      const request = db.transaction('local').objectStore('local').get(key)
      request.onsuccess = () => resolve(request.result ?? fallback)
      request.onerror = () => resolve(fallback)
    })
  } catch { return fallback }
}
function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('local')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
export async function write(key, data) {
  key = scopedKey(key)
  try {
    const db = await open()
    await new Promise((resolve, reject) => {
      const tx = db.transaction('local', 'readwrite')
      tx.objectStore('local').put(data, key)
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
    return true
  } catch { return false }
}
export function preference(key, fallback) {
  try { return JSON.parse(localStorage.getItem(`cv-${key}`)) ?? fallback } catch { return fallback }
}
export function savePreference(key, value) {
  try { localStorage.setItem(`cv-${key}`, JSON.stringify(value)); return true } catch { return false }
}
