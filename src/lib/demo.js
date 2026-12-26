// Sample data for the "Try the demo" button. Everything here is made up.

import { createEmptyData, newId, starterCare } from './defaults'
import { addDays, addMonths, lastDays, monthOf, todayKey, weekday, weekStart } from './dates'

// A tiny seeded random generator, so the demo looks the same every time.
function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

const withId = (item) => ({ id: newId(), ...item })

const DAY_TASKS = [
  ['Finish the login page', 'Work'],
  ['Revise closures', 'Study'],
  ['Cook at home', 'Health'],
  ['Write a post', 'Creative'],
  ['Check the budget', 'Money'],
]

const SPENDS = [
  ['Groceries', 'Food', 640],
  ['Bus pass', 'Travel', 300],
  ['Course book', 'Study', 550],
  ['Dinner out', 'Food', 480],
  ['Movie', 'Fun', 260],
  ['Medicine', 'Health', 210],
  ['Gift', 'Family', 700],
  ['Snacks', 'Food', 150],
  ['Auto', 'Travel', 120],
]

const MENU = [
  ['Poha', 'Dal rice', 'Paneer roti'],
  ['Oats', 'Rajma rice', 'Khichdi'],
  ['Toast', 'Roti sabzi', 'Pasta'],
  ['Idli', 'Curd rice', 'Dosa'],
  ['Upma', 'Chole rice', 'Soup'],
  ['Paratha', 'Pulao', 'Pizza'],
  ['Pancakes', 'Thali', 'Leftovers'],
]

export function createDemoData() {
  const today = todayKey()
  const month = monthOf(today)
  const random = seeded(2027)
  const start = addDays(today, -45)
  const data = createEmptyData({ name: 'Sam', today: start })
  const ago = (days) => addDays(today, -days)

  Object.assign(data.profile, { word: 'Steady', setupDone: true })

  data.habits = [
    { name: 'Write some code', area: 'Work' },
    { name: 'Study for an hour', area: 'Study' },
    { name: 'Walk 20 minutes', area: 'Health' },
    { name: 'Read 10 pages', area: 'Study' },
    { name: 'Call home', area: 'Family' },
  ].map((habit) => withId({ ...habit, createdAt: start }))

  data.trackers = [
    withId({ name: 'Vitamins', unit: 'tablet', target: 1, createdAt: start }),
    withId({ name: 'Reading', unit: 'pages', target: 20, createdAt: start }),
  ]

  data.care = starterCare()
  data.care.products.push(withId({ name: 'Argan hair oil', note: 'Hair wash day', toBuy: true }))

  const repeating = [
    { title: 'Deep work: portfolio', time: '07:30', area: 'Work', repeat: 'weekdays' },
    { title: 'React lesson', time: '10:00', area: 'Study', repeat: 'daily' },
    { title: 'Lunch and a walk', time: '13:00', area: 'Health', repeat: 'daily' },
    { title: 'Practice interview questions', time: '17:00', area: 'Work', repeat: 'daily' },
    { title: 'Plan tomorrow', time: '21:30', area: 'Creative', repeat: 'daily' },
  ].map((event) => withId({ ...event, date: start, done: {} }))
  const oneOff = [
    { title: 'Mock interview', time: '11:30', area: 'Work', date: addDays(today, 1) },
    { title: 'Family dinner', time: '20:00', area: 'Family', date: addDays(today, 2) },
    { title: 'Electricity bill', time: '', area: 'Money', date: addDays(today, 4) },
    { title: 'Weekend trip', time: '06:00', area: 'Travel', date: addDays(today, 6) },
  ].map((event) => withId({ ...event, repeat: 'none', done: {} }))
  data.events = [...repeating, ...oneOff]

  for (const key of lastDays(today, 46)) {
    const isToday = key === today
    const pace = 0.45 + 0.3 * Math.sin(weekday(key)) + random() * 0.3
    const hit = () => random() < (isToday ? 0.45 : pace + 0.2)
    const first = Math.floor(random() * DAY_TASKS.length)
    const onTime = isToday || random() < 0.8

    data.days[key] = {
      energy: Math.max(1, Math.min(5, Math.round(2 + pace * 2.4 + random()))),
      mood: Math.max(1, Math.min(5, Math.round(2 + pace * 2.4))),
      water: isToday ? 5 : Math.round(4 + random() * 4),
      oneThing: { text: 'Send one job application', done: !isToday && hit() },
      top3: [0, 1, 2].map((i) => {
        const [text, area] = DAY_TASKS[(first + i) % DAY_TASKS.length]
        return withId({ text, area, time: ['09:00', '12:00', '18:30'][i], done: isToday ? i === 0 : hit() })
      }),
      trackers: { [data.trackers[0].id]: hit() ? 1 : 0, [data.trackers[1].id]: Math.round(random() * 24) },
      habits: Object.fromEntries(data.habits.map((habit) => [habit.id, hit()])),
      care: Object.fromEntries(data.care.types.flatMap((type) => type.steps.map((step) => [step.id, hit()]))),
      wake: onTime ? `06:${Math.round(15 + random() * 29)}` : '07:40',
      screen: isToday ? null : Math.round(110 + random() * 130),
      notes: isToday ? 'Slow start, good afternoon. The login page finally works.' : '',
    }
    for (const event of repeating) {
      const happens = event.repeat === 'daily' || weekday(key) < 5
      if (happens && (isToday ? event.time < '12:00' : hit())) event.done[key] = true
    }
  }

  const step = (text, when, done) =>
    withId({ text, when, done, ...(done && { doneAt: ago(Math.ceil(random() * 25)) }) })

  data.goals = [
    {
      title: 'Get a React job',
      area: 'Work',
      why: 'I want to build things with a team.',
      steps: [
        step('Finish portfolio', 'Nov', true),
        step('Update resume', 'Nov', true),
        step('Two mock interviews', 'Weekly', false),
        step('Five applications', 'Weekly', false),
      ],
      measure: { label: 'Applications sent', current: 22, target: 60 },
    },
    {
      title: 'Learn Next.js well',
      area: 'Study',
      why: 'So I stop being afraid of the server.',
      steps: [
        step('Routing and layouts', 'Dec', true),
        step('Data fetching', 'Dec', true),
        step('Auth', 'Jan', true),
        step('Ship one app', 'Jan', false),
      ],
      measure: { label: 'Study hours', current: 64, target: 100 },
    },
    {
      title: 'Emergency fund',
      area: 'Money',
      why: 'Sleep better at night.',
      steps: [],
      measure: { label: 'Saved (₹)', current: 42000, target: 100000 },
    },
    {
      title: 'Feel strong',
      area: 'Health',
      why: 'Long work needs a body that can do it.',
      steps: [step('Walk daily', 'Daily', true), step('Learn push-ups', 'Jan', false)],
      measure: { label: 'Workouts', current: 18, target: 120 },
    },
    {
      title: 'First solo trip',
      area: 'Travel',
      why: 'To learn I can.',
      steps: [step('Pick a place', 'Feb', false), step('Book the train', 'Mar', false)],
      measure: null,
    },
  ].map(withId)

  data.reminders = [
    withId({ text: 'Renew library card', createdAt: ago(3) }),
    withId({ text: 'Reply to the recruiter', createdAt: today }),
  ]

  const shopping = ([name, qty, done]) => withId({ name, qty, done })
  data.groceries.lists = [
    withId({
      name: 'Weekly shop',
      items: [
        ['Milk', '2 L', true],
        ['Tomatoes', '1 kg', false],
        ['Paneer', '400 g', false],
        ['Oats', '1 pack', true],
        ['Bananas', '12', false],
      ].map(shopping),
    }),
    withId({
      name: 'Home',
      items: [
        ['Dish soap', '1', false],
        ['Batteries AA', '4', false],
      ].map(shopping),
    }),
  ]
  const mealWeek = () =>
    Object.fromEntries(MENU.map(([b, l, d], i) => [i, { Breakfast: b, Lunch: l, Dinner: d, Snack: '' }]))
  data.groceries.meals = { [addDays(weekStart(today), -7)]: mealWeek(), [weekStart(today)]: mealWeek() }

  const lastMonth = addMonths(month, -1)
  data.money.income = [lastMonth, month].flatMap((m) => [
    withId({ month: m, name: 'Salary', amount: 28000 }),
    withId({ month: m, name: 'Freelance', amount: 6000 }),
  ])
  for (const key of lastDays(today, 40)) {
    if (random() > 0.62) continue
    const [note, category, base] = SPENDS[Math.floor(random() * SPENDS.length)]
    data.money.expenses.push(withId({ date: key, note, category, amount: base + Math.round(random() * 12) * 7 }))
  }
  // A date in this month, but never later than today.
  const paidOn = (m, day) => [`${m}-${String(day).padStart(2, '0')}`, today].sort()[0]
  data.money.bills = [
    ['Rent share', 7000, 5],
    ['Internet', 599, 10],
    ['Phone', 299, 18],
    ['Electricity', 900, 27],
  ].map(([name, amount, day], i) =>
    withId({ name, amount, day, paid: { [lastMonth]: paidOn(lastMonth, day), ...(i < 2 && { [month]: paidOn(month, day) }) } }),
  )
  data.money.roundUps = Object.fromEntries(data.money.expenses.filter((e) => e.date < today).map((e) => [e.date, true]))
  data.money.savings = { label: 'Emergency fund', current: 42000, target: 100000 }
  data.money.investTarget = 5000
  data.money.investments = [lastMonth, month].flatMap((m) => [
    withId({ month: m, date: paidOn(m, 5), name: 'Index fund SIP', amount: 3000 }),
    withId({ month: m, date: paidOn(m, 12), name: 'Digital gold', amount: 1000 }),
  ])

  const subject = (name, topics) => withId({ name, topics: topics.map(([topic, done]) => withId({ name: topic, done })) })
  data.studies.subjects = [
    subject('React', [['State and effects', true], ['Custom hooks', true], ['Performance', false], ['Testing', false]]),
    subject('JavaScript', [['Closures', true], ['Promises', true], ['Event loop', false]]),
    subject('Data structures', [['Arrays', true], ['Hash maps', false], ['Trees', false]]),
  ]
  for (const key of lastDays(today, 30)) {
    const rounds = key === today ? 2 : Math.floor(random() * 4)
    for (let i = 0; i < rounds; i++) {
      const { id } = data.studies.subjects[Math.floor(random() * 3)]
      data.studies.sessions.push(withId({ date: key, subjectId: id, minutes: [25, 45, 50][Math.floor(random() * 3)] }))
    }
  }

  data.projects = [
    {
      name: 'Recipe finder',
      stage: 'Shipped',
      note: 'Search recipes by what is in the fridge.',
      live: 'https://example.com',
      repo: 'https://example.com/code',
      steps: [step('Design', '', true), step('API calls', '', true), step('Deploy', '', true)],
    },
    {
      name: 'Portfolio',
      stage: 'Building',
      note: 'One page, three good projects.',
      live: '',
      repo: 'https://example.com/code',
      steps: [step('Hero section', '', true), step('Project pages', '', false), step('Contact form', '', false)],
    },
    { name: 'Expense splitter', stage: 'Idea', note: 'For trips with friends.', live: '', repo: '', steps: [] },
  ].map(withId)

  const job = (company, role, stage, days, note = '') =>
    withId({ company, role, stage, date: ago(days), link: '', note })
  data.jobs = [
    job('Example Labs', 'Junior React Developer', 'Interview', 9, 'Second round on Tuesday'),
    job('Sample Studio', 'Frontend Developer', 'Applied', 5),
    job('Demo Systems', 'React Intern', 'Applied', 3),
    job('Placeholder Co', 'UI Developer', 'Saved', 1),
    job('Test Works', 'Web Developer', 'Closed', 20, 'Asked for 3 years of experience'),
  ]

  const posted = (text, days) => withId({ text, status: 'posted', postedAt: ago(days) })
  data.posts = [
    withId({ text: 'useEffect is not a lifecycle method. It keeps your component in sync with something outside React.', status: 'draft' }),
    posted('Small habit that helped me: write the empty state first.', 1),
    posted('Dark mode took 10 minutes because the colours were already variables.', 2),
    posted('Today I learned that keys should come from data, not from the index.', 3),
  ]

  data.rules = [
    'One hard thing before lunch.',
    'No phone for the first 30 minutes.',
    'Finish before you start something new.',
    'Rest is part of the plan.',
  ].map((text) => withId({ text }))

  const text = (value) => [{ type: 'text', text: value }]
  const paragraph = (value) => ({ type: 'paragraph', content: text(value) })
  const heading = (level, value) => ({ type: 'heading', attrs: { level }, content: text(value) })
  const task = (value, checked) => ({ type: 'taskItem', attrs: { checked }, content: [paragraph(value)] })
  const page = (title, content) =>
    withId({ title, strokes: [], updatedAt: Date.now(), content: { type: 'doc', content } })
  data.notebook.pages = [
    page('Ideas', [
      heading(1, 'Ideas to try'),
      paragraph('Switch to Pencil or Marker above to draw on this page.'),
      {
        type: 'taskList',
        content: [task('Dark mode', true), task('Offline support', false), task('Keyboard shortcuts', false)],
      },
    ]),
    page('Interview notes', [
      heading(2, 'Questions I was asked'),
      paragraph('What happens when you call setState twice in a row?'),
    ]),
  ]

  return data
}
