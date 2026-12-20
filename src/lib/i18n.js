// Two languages: English, and Hindi written in English letters.
// The English text is the key, so anything not listed simply stays English.

import { useData } from './store'

const HI = {
  Today: 'Aaj',
  Year: 'Saal',
  Habits: 'Aadatein',
  Goals: 'Lakshya',
  Studies: 'Padhai',
  Money: 'Paisa',
  Jobs: 'Naukri',
  Groceries: 'Kirana',
  'Skin & Hair': 'Skin, Baal',
  Rules: 'Niyam',
  'All pages': 'Sab pages',
  'Good morning': 'Suprabhat',
  'Good afternoon': 'Namaste',
  'Good evening': 'Shubh sandhya',
  'Good night': 'Shubh ratri',
  Schedule: 'Din ka plan',
  Focus: 'Dhyan',
  Water: 'Paani',
  Energy: 'Urja',
  Mood: 'Mann',
  'If I only do one thing': 'Agar sirf ek kaam karun',
  "The day's three": 'Din ke teen kaam',
  'Coming up': 'Aane wala hai',
  Reminders: 'Yaad rakhna',
  'Day notes': 'Din ke notes',
  'This week': 'Is hafte',
  Areas: 'Hisse',
  'Life balance': 'Zindagi ka balance',
  'Next up': 'Ab kya',
  'Wake-up': 'Subah uthna',
  "I'm up": 'Uth gaye',
  done: 'poore',
  'not yet': 'abhi nahi',
  Heavy: 'Bhaari',
  Low: 'Kam',
  Okay: 'Theek',
  Good: 'Achha',
  Bright: 'Khush',
  Slow: 'Dheema',
  Steady: 'Barabar',
  Great: 'Zabardast',
  Light: 'Din',
  Night: 'Raat',
  Morning: 'Subah',
  Hair: 'Baal',
}

export const translate = (lang, text) => (lang === 'hi' ? (HI[text] ?? text) : text)

export function useT() {
  const lang = useData((data) => data?.profile.lang)
  return (text) => translate(lang, text)
}
