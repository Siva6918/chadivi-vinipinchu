import { preference } from '../utils/storage'
export const initialState = {
  screen: 'home', phase: 'idle', page: null, current: -1,
  settings: preference('settings', { speaking: 'te', page: 'auto', explanation: 'te' }),
  transcript: '', confidence: null, noisy: false, records: [], reminders: [],
}
export function reducer(state, action) {
  switch (action.type) {
    case 'patch': return { ...state, ...action.value }
    case 'navigate': return { ...state, screen: action.screen, phase: 'idle' }
    case 'page': return { ...state, page: action.page, screen: 'reader', current: -1, phase: 'idle' }
    case 'clear': return { ...state, page: null, current: -1, screen: 'home', phase: 'idle' }
    default: return state
  }
}
