import Dexie, { type Table } from 'dexie'

export const START = '2026-12-14'
export const END = '2027-06-14'
export const weekdayNames = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб']
export const weekdays = [1, 2, 3, 4, 5]
export const allDays = [...weekdays, 6, 0]
export const situationNames = [
  'Кофе',
  'Перерыв',
  'Стресс',
  'Компания',
  'Другое',
]
export type Group = 'weekday' | 'sat' | 'sun'
export type Slot = {
  id: string
  time: string
  name: string
  start: number
  end: number
}
export type Habit = { id: string; name: string; days: number[] }
export type Norm = { id: string; name: string; target: number; habit: string }
export type Goal = { id: string; name: string; month: number; done: boolean }
export type Journal = {
  text: string
  smoked: boolean
  count: number
  situation: string
}
export type Review = {
  win: string
  obstacle: string
  next: string
  summary: string
}
export type Data = {
  version: 1
  habits: Habit[]
  norms: Norm[]
  goals: Goal[]
  schedule: Record<Group, Slot[]>
  checks: Record<string, string[]>
  minimal: Record<string, boolean>
  miniChecks: Record<string, string[]>
  adjustments: Record<string, Record<string, number>>
  journal: Record<string, Journal>
  reviews: Record<string, Review>
  smokes: { id: string; date: string; time: string; situation: string }[]
  quit: string
  lastBackup: string
}
export function key(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function local(k: string) {
  return new Date(k + 'T12:00:00')
}
export function shift(k: string, n: number) {
  const d = local(k)
  d.setDate(d.getDate() + n)
  return key(d)
}
export function diff(a: string, b: string) {
  return Math.round((local(a).getTime() - local(b).getTime()) / 86400000)
}
export function monday(k: string) {
  return shift(k, -((local(k).getDay() + 6) % 7))
}
export function dateText(
  k: string,
  opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' },
) {
  return local(k).toLocaleDateString('ru-RU', opts)
}
export function titleCase(s: string) {
  return s.slice(0, 1).toUpperCase() + s.slice(1)
}
export function dayGroup(k: string): Group {
  return (
    [
      'sun',
      'weekday',
      'weekday',
      'weekday',
      'weekday',
      'weekday',
      'sat',
    ] as Group[]
  )[local(k).getDay()]
}
export function habitName(h: Habit, k: string) {
  if (local(k).getDay() === 0) {
    if (h.id === 'cardio' && h.name === 'Кардио') return 'Прогулка'
    if (h.id === 'wake' && h.name === 'Подъём в 7:00') return 'Подъём до 8:00'
  }
  return h.name
}
export function due(s: Data, k: string) {
  return s.habits.filter((h) => h.days.includes(local(k).getDay()))
}
export function success(s: Data, k: string) {
  const list = due(s, k)
  return s.minimal[k]
    ? ['english', 'ui'].every((id) => s.miniChecks[k]?.includes(id))
    : list.length > 0 && list.every((h) => s.checks[k]?.includes(h.id))
}
export function streak(s: Data, h: Habit, k: string) {
  if (!h.days.length) return 0
  let n = 0,
    d = k
  if (!s.checks[d]?.includes(h.id)) d = shift(d, -1)
  while (d >= START) {
    if (h.days.includes(local(d).getDay())) {
      if (!s.checks[d]?.includes(h.id)) break
      n++
    }
    d = shift(d, -1)
  }
  return n
}
export function quota(s: Data, w: string, n: Norm) {
  let count = n.id === 'review' && s.reviews[w] ? 1 : 0
  for (let i = 0; i < 7; i++) {
    const d = shift(w, i)
    if (
      n.habit &&
      s.checks[d]?.includes(n.habit) &&
      !(n.habit === 'cardio' && local(d).getDay() === 0)
    )
      count++
  }
  return Math.max(0, count + (s.adjustments[w]?.[n.id] || 0))
}
const slot = (
  id: string,
  time: string,
  name: string,
  start: number,
  end: number,
): Slot => ({ id, time, name, start, end })
const goalNames = [
  [
    'Режим дня держится 4 недели',
    '100 профессиональных фраз в словаре',
    'Рассказываю 3 кейса по-английски по заметкам',
    'Первые отклики на зарубежные вакансии',
    '8 работ на Dribbble',
    'Записываю в дневнике, когда и почему курю',
  ],
  [
    '10 откликов в неделю',
    '4 пробных собеседования с Claude',
    'Выбрать дату отказа от курения',
    'Первые ответы от компаний',
    'Решить, подключать ли Telegram-канал',
  ],
  [
    'Первые настоящие собеседования',
    'Рассказываю кейс по-английски 20 минут без подготовки',
    'Месяц без сигарет',
  ],
]
export const fresh = (): Data => ({
  version: 1,
  habits: [
    { id: 'wake', name: 'Подъём в 7:00', days: allDays },
    { id: 'cardio', name: 'Кардио', days: allDays },
    { id: 'english', name: 'Английский', days: weekdays },
    { id: 'ui', name: 'UI-практика', days: weekdays },
    { id: 'twitter', name: 'Пост в Twitter', days: weekdays },
    { id: 'food', name: 'Домашняя еда', days: weekdays },
    { id: 'journal', name: 'Дневник', days: allDays },
    { id: 'sleep', name: 'Отбой в 24:00', days: allDays },
  ],
  norms: [
    ['english', 'Английский', 5, 'english'],
    ['mock', 'Пробное собеседование', 1, ''],
    ['talk', 'Живой разговор на английском', 1, ''],
    ['cardio', 'Кардио', 6, 'cardio'],
    ['dribbble', 'Работы на Dribbble', 2, ''],
    ['twitter', 'Посты в Twitter', 5, 'twitter'],
    ['jobs', 'Отклики на вакансии', 10, ''],
    ['review', 'Обзор недели', 1, ''],
  ].map(([id, name, target, habit]) => ({
    id: String(id),
    name: String(name),
    target: Number(target),
    habit: String(habit),
  })),
  goals: goalNames.flatMap((names, i) =>
    names.map((name, j) => ({
      id: 'g' + i + '-' + j,
      name,
      month: i + 1,
      done: false,
    })),
  ),
  schedule: {
    weekday: [
      slot('wake', '07:00–07:30', 'Подъём, вода, без телефона', 420, 450),
      slot('cardio', '07:30–08:15', 'Кардио', 450, 495),
      slot('food', '08:15–09:00', 'Душ и завтрак', 495, 540),
      slot('english', '09:00–10:15', 'Английский', 540, 615),
      slot('pause', '10:15–10:30', 'Перерыв', 615, 630),
      slot('ui', '10:30–12:00', 'UI-практика', 630, 720),
      slot('twitter', '12:00–12:20', 'Пост в Twitter на английском', 720, 740),
      slot('lunch', '12:20–13:00', 'Обед и еда на работу', 740, 780),
      slot('work', '13:00–23:00', 'Работа', 780, 1380),
      slot('journal', '23:00–24:00', 'Дневник и план на завтра', 1380, 1440),
      slot('sleep', '24:00', 'Сон', 0, 420),
    ],
    sat: [
      slot('morning', '07:00–09:00', 'Подъём, кардио, завтрак', 420, 540),
      slot('design', '09:00–13:00', 'Отклики и большая UI-работа', 540, 780),
      slot('free', 'После обеда', 'Рынок, готовка и отдых', 780, 1440),
    ],
    sun: [
      slot('rise', 'До 08:00', 'Подъём до восьми', 0, 480),
      slot(
        'walk',
        'День',
        'Прогулка, отдых без экрана, новые места',
        480,
        1080,
      ),
      slot('review', 'Вечер', 'Обзор недели, 30 минут', 1080, 1440),
    ],
  },
  checks: {},
  minimal: {},
  miniChecks: {},
  adjustments: {},
  journal: {},
  reviews: {},
  smokes: [],
  quit: '',
  lastBackup: '',
})
class TrackerDB extends Dexie {
  state!: Table<Data, string>
  constructor() {
    super('lock-in-personal-v1')
    this.version(1).stores({ state: '' })
  }
}
export const db = new TrackerDB()
export async function initialize() {
  await db.transaction('rw', db.state, async () => {
    if (!(await db.state.get('tracker'))) await db.state.put(fresh(), 'tracker')
  })
}
export type Change = (fn: (s: Data) => void) => Promise<void>
export const change: Change = async (fn) => {
  await db.transaction('rw', db.state, async () => {
    const s = await db.state.get('tracker')
    if (!s) throw Error()
    fn(s)
    await db.state.put(s, 'tracker')
  })
}
export function toggle(list: string[], id: string) {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
}
export const emptyJournal = (): Journal => ({
  text: '',
  smoked: false,
  count: 0,
  situation: '',
})
export const monthDates = [
  ['2026-12-14', '2027-01-13'],
  ['2027-01-14', '2027-02-13'],
  ['2027-02-14', '2027-03-13'],
]
