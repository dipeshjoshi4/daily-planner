// Every page of the planner. The wheel, the top bar and the phone bar all read this.

import {
  BookOpen,
  ChartBar,
  Briefcase,
  CalendarDays,
  Flag,
  Gauge,
  GraduationCap,
  Hammer,
  ListChecks,
  NotebookPen,
  ScrollText,
  Send,
  ShoppingBasket,
  Sparkle,
  Wallet,
} from 'lucide-react'

export const INNER_PAGES = [
  { path: '/today', name: 'Today', icon: ListChecks },
  { path: '/habits', name: 'Habits', icon: Sparkle },
  { path: '/goals', name: 'Goals', icon: Flag },
  { path: '/studies', name: 'Studies', icon: GraduationCap },
  { path: '/money', name: 'Money', icon: Wallet },
  { path: '/year', name: 'Year', icon: Gauge },
]

export const OUTER_PAGES = [
  { path: '/calendar', name: 'Calendar', icon: CalendarDays },
  { path: '/projects', name: 'Projects', icon: Hammer },
  { path: '/jobs', name: 'Jobs', icon: Briefcase },
  { path: '/posts', name: 'X Posts', icon: Send },
  { path: '/notebook', name: 'Notebook', icon: NotebookPen },
  { path: '/groceries', name: 'Groceries', icon: ShoppingBasket },
  { path: '/care', name: 'Skin & Hair', icon: BookOpen },
  { path: '/rules', name: 'Rules', icon: ScrollText },
]

export const ALL_PAGES = [...INNER_PAGES, ...OUTER_PAGES]
/** Opened from its own button next to the light and dark switch, so it is not on the wheel. */
export const REPORT_PAGE = { path: '/report', name: 'Report', icon: ChartBar }
const pick = (...paths) => paths.map((path) => ALL_PAGES.find((page) => page.path === path))

export const TOP_BAR = pick('/today', '/year', '/calendar', '/habits', '/goals', '/studies', '/projects', '/money')
export const PHONE_BAR = pick('/today', '/calendar', '/goals', '/habits')
