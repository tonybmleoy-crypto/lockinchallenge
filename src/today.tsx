import { Component, useState } from 'react'
import { Check, ChevronDown, Timer } from 'lucide-react'
import { ShaderFill, type Shader } from '@figma/expressive-components'
import {
  setup,
  render,
  manifest,
} from './lib/custom-effects/CodeComponentId_cd43ef0afb2cac168a28e7f79135150678ccfd25_8348'
import {
  type Data,
  type Change,
  type Slot,
  START,
  END,
  diff,
  due,
  local,
  dayGroup,
  streak,
  toggle,
  success,
  fresh,
} from './model'
import './today.css'

const wave: Shader = {
  setup,
  render,
  manifest,
  params: {
    transform: {
      x: 50,
      y: 50,
      radius: 115.90409088134766,
      angle: -34.454063415527344,
    },
    amplitude: 30,
    waveColor: {
      r: 0.5528857707977295,
      g: 0.7232008576393127,
      b: 0.6550748348236084,
      a: 1,
    },
    offset: 75.20000457763672,
    zoom: 1,
    glowIntensity: 2,
  },
}

// ShaderFill observes device-pixel-content-box, which some WebKit versions
// reject even when WebGPU is available. The header already has a static wave.
const canRenderWave =
  'gpu' in navigator &&
  typeof ResizeObserverEntry !== 'undefined' &&
  'devicePixelContentBoxSize' in ResizeObserverEntry.prototype

class HeaderWave extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!canRenderWave || this.state.failed) return null
    return <ShaderFill shader={wave} className="waveCanvas" />
  }
}

// Translate only untouched defaults, so names entered in Settings always win.
const defaults = fresh()
const labels: Record<string, string> = {
  wake: 'Wake up at 7:00',
  cardio: 'Cardio',
  english: 'Learn English',
  ui: 'Learn UI',
  twitter: 'Write X',
  food: 'Cooking',
  journal: 'Diary',
  sleep: 'Bed time at 00:00',
}
const scheduleLabels: Record<string, string> = {
  wake: 'Wake up, water, no phone',
  cardio: 'Cardio',
  food: 'Shower and breakfast',
  english: 'Learn English',
  pause: 'Break',
  ui: 'Learn UI',
  twitter: 'Post on X in English',
  lunch: 'Lunch and meal prep',
  work: 'Work',
  journal: 'Diary and tomorrow’s plan',
  sleep: 'Sleep',
  morning: 'Wake up, cardio, breakfast',
  design: 'Job applications and UI practice',
  free: 'Market, cooking and rest',
  rise: 'Wake up by 8:00',
  walk: 'Walk and screen-free time',
  review: 'Weekly review',
}
const dayLabels: Record<string, string> = {
  'После обеда': 'Afternoon',
  'До 08:00': 'By 08:00',
  День: 'Daytime',
  Вечер: 'Evening',
}
const originalSlots = Object.values(defaults.schedule).flat()
function slotName(slot: Slot) {
  const original = originalSlots.find((b) => b.id === slot.id)
  return original?.name === slot.name
    ? (scheduleLabels[slot.id] ?? slot.name)
    : slot.name
}
function slotTime(slot: Slot) {
  return Object.hasOwn(dayLabels, slot.time)
    ? dayLabels[slot.time]
    : slot.time.replace('–', '-')
}
type DayProps = { s: Data; day: string; update: Change }
type TodayProps = DayProps & {
  today: string
  now: Date
  pick: (d: string) => void
  showMenu: () => void
}

export function Today({
  s,
  day,
  today,
  now,
  update,
  pick,
  showMenu,
}: TodayProps) {
  const duration = diff(END, START)
  const number = Math.min(duration, Math.max(0, diff(day, START) + 1))
  const current = day === today
  const slots = s.schedule[dayGroup(day)]
  const minutes = now.getHours() * 60 + now.getMinutes()
  const active = current
    ? slots.find((b) => minutes >= b.start && minutes < b.end)
    : undefined
  const [expanded, setExpanded] = useState(false)
  const habits = due(s, day)
  const sunday = local(day).getDay() === 0
  const mini = s.minimal[day]
  const done = success(s, day)
  return (
    <div className="todayView" lang="en">
      <header className="dayHeader">
        <div className="dayWave" aria-hidden="true">
          <HeaderWave />
        </div>
        <div className="dayControls">
          <button
            className="dayMenu"
            aria-label="Открыть меню"
            onClick={showMenu}
          >
            <img src="./today/menu.svg" alt="" />
          </button>
          <label className="dayDate">
            <span>{day.split('-').reverse().join('.')}</span>
            <img src="./today/calendar.svg" alt="" />
            <input
              aria-label="Выбрать дату"
              type="date"
              value={day}
              onChange={(e) => {
                const date = e.target.value
                if (date) pick(date === today ? '' : date)
              }}
            />
          </label>
        </div>
        <div className="dayHeading">
          {current ? (
            <p>Today</p>
          ) : (
            <button
              onClick={() => pick('')}
              aria-label="Вернуться к сегодняшнему дню"
            >
              Back to today
            </button>
          )}
          <h1>
            Day {number} of {duration}
          </h1>
        </div>
      </header>
      <section className="dayCard daySchedule" aria-label="Распорядок дня">
        <button
          className="scheduleToggle"
          aria-controls="fullSchedule"
          aria-expanded={expanded}
          aria-label={
            (expanded ? 'Свернуть' : 'Открыть') +
            ' полный распорядок дня' +
            (active ? ', ' + slotTime(active) + ', ' + slotName(active) : '')
          }
          onClick={() => setExpanded(!expanded)}
        >
          <span className="slotPreview">
            <span>
              {active
                ? slotTime(active)
                : local(day).toLocaleDateString('en', { weekday: 'long' })}
            </span>
            <strong>{active ? slotName(active) : 'Daily schedule'}</strong>
          </span>
          <img src="./today/chevrondown.svg" alt="" />
        </button>
        <div id="fullSchedule" hidden={!expanded}>
          <Schedule key={day} slots={slots} day={day} active={active} />
          {!mini && <Minimal {...{ s, day, update }} />}
        </div>
        {mini && <Minimal {...{ s, day, update }} />}
      </section>
      <section className="dayCard dayHabits">
        <h2>Habits</h2>
        {habits.map((h) => {
          const checked = !!s.checks[day]?.includes(h.id)
          const original = defaults.habits.find((item) => item.id === h.id)
          let title = h.name
          if (original?.name === h.name) {
            title = labels[h.id] ?? h.name
            if (sunday && h.id === 'wake') title = 'Wake up by 8:00'
            if (sunday && h.id === 'cardio') title = 'Walk'
          }
          const run = streak(s, h, day)
          return (
            <label className="dayHabit" key={h.id}>
              <input
                type="checkbox"
                checked={checked}
                aria-label={title}
                onChange={() =>
                  void update((d) => {
                    d.checks[day] = toggle(d.checks[day] || [], h.id)
                  })
                }
              />
              <span className="dayCheck">
                {checked && <img alt="" src="./today/checkbox.svg" />}
              </span>
              <span className="habitTitle">{title}</span>
              <span className="habitRun" aria-label={'Серия, дней: ' + run}>
                {run}
                <img src="./today/fire.svg" alt="" />
              </span>
            </label>
          )
        })}
        {!habits.length && <p className="empty">No habits scheduled.</p>}
        <span role="status" className="dayStatus">
          {done ? 'День засчитан' : ''}
        </span>
      </section>
    </div>
  )
}

function Schedule({
  slots,
  day,
  active,
}: {
  slots: Slot[]
  day: string
  active?: Slot
}) {
  const [details, open] = useState('')
  const weekday = local(day).getDay()
  return (
    <div className="timeline">
      {slots.map((b) => {
        const english = b.id === 'english'
        const alternate = b.id === 'ui' && [2, 4].includes(weekday)
        return (
          <div
            className={'slot ' + (b === active ? 'active' : '')}
            key={b.id}
            aria-current={b === active ? 'time' : undefined}
          >
            <span className="lineDot" />
            <div className="slotinside">
              <div className="slotmeta">
                <time>{slotTime(b)}</time>
                {b === active && <span className="nowtag">Now</span>}
              </div>
              {english || alternate ? (
                <button
                  className="disclose"
                  aria-expanded={details === b.id}
                  onClick={() => open(details === b.id ? '' : b.id)}
                >
                  {slotName(b)}
                  <ChevronDown size={14} />
                </button>
              ) : (
                <strong>{slotName(b)}</strong>
              )}
              {details === b.id && (
                <div className="details" lang="ru">
                  {english ? (
                    <>
                      {weekday === 2
                        ? 'Пробное собеседование с Claude. '
                        : weekday === 4
                          ? 'Ролевая игра по рабочим ситуациям. '
                          : ''}
                      Слушать дизайнеров 20 минут, говорить вслух 40 минут,
                      разбирать запись 20 минут, повторять словарь 10 минут. Раз
                      в неделю провести живой разговор.
                    </>
                  ) : (
                    'Можно заменить этот блок откликами на вакансии.'
                  )}
                </div>
              )}
            </div>
          </div>
        )
      })}
      {!slots.length && <p className="empty">No activities scheduled.</p>}
    </div>
  )
}
function Minimal({ s, day, update }: DayProps) {
  const mini = !!s.minimal[day]
  return (
    <div className="minimal" lang="ru">
      <div className="minhead">
        <Timer size={17} />
        <strong>Минимальная версия</strong>
        <button
          className={'switch ' + (mini ? 'on' : '')}
          role="switch"
          aria-label="Минимальная версия"
          aria-checked={mini}
          onClick={() =>
            void update((d) => {
              d.minimal[day] = !d.minimal[day]
            })
          }
        >
          <i />
        </button>
      </div>
      <p>20 минут английского и 10 минут UI</p>
      {mini &&
        ['english', 'ui'].map((id, i) => (
          <label className="checkrow" key={id}>
            <input
              type="checkbox"
              checked={s.miniChecks[day]?.includes(id) || false}
              onChange={() =>
                void update((d) => {
                  d.miniChecks[day] = toggle(d.miniChecks[day] || [], id)
                })
              }
            />
            {['Английский, 20 минут', 'UI-практика, 10 минут'][i]}
          </label>
        ))}
      {success(s, day) && (
        <p className="success">
          <Check size={17} />
          День засчитан
        </p>
      )}
    </div>
  )
}
