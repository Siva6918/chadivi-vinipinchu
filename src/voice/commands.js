import { languages } from '../config/languages'
import { isGreeting } from './greetings.js'
const variants = {
  delete: ['delete my data', 'erase my data', 'నా వివరాలు తొలగించు', 'నా డేటా తొలగించు', 'मेरा डेटा मिटाओ', 'मेरा डाटा हटाओ'],
  photo: ['take a photo', 'take photo', 'camera', 'capture', 'take', 'ఫోటో', 'ఫోటో తీయి', 'ఫోటో తీయండి', 'फोटो', 'तस्वीर', 'படம்', 'ಚಿತ್ರ', 'ছবি'],
  whole: ['whole page', 'full page', 'read page', 'మొత్తం', 'మొత్తము', 'పేజీ చదువు', 'पूरा', 'संपूर्ण', 'முழு', 'ಇಡೀ', 'পুরো'],
  underline: ['underlined', 'underline', 'గీత', 'గీత కింద', 'रेखांकित', 'அடிக்கோடு', 'ಅಡಿಗೆರೆ', 'দাগ'],
  highlight: ['highlight', 'highlighted', 'రంగు', 'హైలైట్', 'हाइलाइट', 'வண்ணம்', 'ಬಣ್ಣ', 'রঙ'],
  explain: ['what does this mean', 'explain', 'meaning', 'అర్థం', 'వివరించు', 'मतलब', 'समझा', 'விளக்கு', 'ಅರ್ಥ', 'অর্থ'],
  practice: ['i will read', 'practice', 'నేను చదువు', 'నేను చదువుతాను', 'मैं पढ़', 'सराव', 'நான் படி', 'ನಾನು ಓದು', 'আমি পড়'],
  reminder: ['remind', 'reminder', 'గుర్తు', 'యాద', 'याद', 'आठवण', 'நினை', 'ನೆನಪ', 'মনে'],
  stop: ['stop', 'pause', 'ఆపు', 'ఆపండి', 'रुको', 'बंद', 'நிறுத்து', 'ನಿಲ್ಲಿಸು', 'থাম'],
  repeat: ['repeat', 'again', 'మళ్ళీ', 'మళ్లీ', 'दोबारा', 'फिर से', 'மீண்டும்', 'ಮತ್ತೆ', 'আবার'],
  slower: ['slower', 'slow', 'నెమ్మది', 'धीरे', 'மெதுவாக', 'ನಿಧಾನ', 'ধীরে'],
  next: ['next line', 'next', 'తరువాత', 'తర్వాత', 'अगली', 'அடுத்த', 'ಮುಂದಿನ', 'পরের'],
  previous: ['previous', 'వెనుక', 'ముందు లైన్', 'पिछली', 'முந்தைய', 'ಹಿಂದಿನ', 'আগের'],
  yes: ['yes', 'i agree', 'agree', 'okay', 'correct', 'అంగీకరిస్తున్నాను', 'అంగీకారం', 'అవును', 'సరే', 'सहमत', 'हाँ', 'हां', 'होय', 'ஆம்', 'ಹೌದು', 'হ্যাঁ'],
  no: ['no', 'cancel', 'కాదు', 'వద్దు', 'नहीं', 'नको', 'இல்லை', 'ಇಲ್ಲ', 'না'],
  progress: ['progress', 'summary', 'పురోగతి', 'प्रगति', 'முன்னேற்றம்', 'ಪ್ರಗತಿ', 'অগ্রগতি'],
  home: ['home', 'హోమ్', 'మొదలు', 'घर', 'முகப்பு', 'ಮನೆ', 'বাড়ি'],
}
export function command(text) {
  const value = text.toLowerCase().trim()
  if (isGreeting(value)) return { intent: 'greeting' }
  // Reminder sentences often contain "take", which must not open the camera.
  if (variants.reminder.some(word => value.includes(word))) return { intent: 'reminder' }
  for (const item of languages) {
    for (const [intent, aliases] of Object.entries(item.commands || {})) {
      if (aliases.some(alias => value.includes(alias))) return { intent }
    }
  }
  const selected = languages.find(item => item.aliases.some(alias => value.includes(alias)))
  if (selected) return { intent: 'language', language: selected.id, target: /expla|అర్థ|समझ/.test(value) ? 'explanation' : /page|పేజీ|पन्न/.test(value) ? 'page' : 'speaking' }
  for (const [intent, words] of Object.entries(variants)) {
    if (words.some(word => /^[a-z ]+$/.test(word) ? new RegExp(`\\b${word}\\b`).test(value) : value.includes(word))) return { intent }
  }
  const numbers = { one: 1, two: 2, three: 3, four: 4, five: 5, ఒకటి: 1, రెండు: 2, మూడు: 3, एक: 1, दो: 2, तीन: 3 }
  const number = value.match(/\d+/)?.[0] || numbers[value]
  if (number) return { intent: 'line', line: Number(number) }
  return { intent: 'unknown' }
}
