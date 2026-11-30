export function parseReminder(text, now = new Date()) {
  const date = new Date(now)
  const days = [['sunday', 'ఆదివారం', 'रविवार'], ['monday', 'సోమవారం', 'सोमवार'], ['tuesday', 'మంగళవారం', 'मंगलवार'], ['wednesday', 'బుధవారం', 'बुधवार'], ['thursday', 'గురువారం', 'गुरुवार'], ['friday', 'శుక్రవారం', 'शुक्रवार'], ['saturday', 'శనివారం', 'शनिवार']]
  const day = days.findIndex(aliases => aliases.some(word => text.toLowerCase().includes(word)))
  if (day >= 0) date.setDate(date.getDate() + ((day - date.getDay() + 7) % 7 || 7))
  else if (/tomorrow|రేపు|कल/.test(text)) date.setDate(date.getDate() + 1)
  else return { text, date: '' }
  const time = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i)
  let hour = time ? Number(time[1]) % 12 + (time[3].toLowerCase() === 'pm' ? 12 : 0) : 9
  date.setHours(hour, time ? Number(time[2] || 0) : 0, 0, 0)
  return { text, date: localDateTime(date) }
}
export function localDateTime(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}
export async function notifyReminder(reminder) {
  if ('Notification' in window && Notification.permission === 'granted') {
    const registration = await navigator.serviceWorker?.getRegistration()
    if (registration) await registration.showNotification('Chadivi Vinipinchu', { body: reminder.text, icon: '/icons/book.svg' })
    else new Notification('Chadivi Vinipinchu', { body: reminder.text })
  }
}
