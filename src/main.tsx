import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { liveQuery } from 'dexie'
import {
  Sun,
  CalendarDays,
  Flag,
  BookOpen,
  ClipboardList,
  Cigarette,
  Settings2,
  HardDrive,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Map,
  Clock3,
  ListChecks,
  Check,
  Flame,
  Sunrise,
  Footprints,
  Languages,
  PenTool,
  MessageCircle,
  Utensils,
  Moon,
  Feather,
  Timer,
  ChevronDown,
  Hash,
} from 'lucide-react'
import {
  Data,
  change,
  db,
  initialize,
  key,
  dateText,
  local,
  shift,
  START,
  END,
  diff,
  due,
  streak,
  success,
  habitName,
  dayGroup,
  toggle,
  titleCase,
} from './model'
import { Week, Goals, JournalPage, ReviewPage, Smoking } from './pages'
import { SettingsPage } from './settings'
import './style.css'
const nav = [
  { id: 'today', name: 'Сегодня', icon: Sun },
  { id: 'week', name: 'Неделя', icon: CalendarDays },
  { id: 'goals', name: 'Цели', icon: Flag },
  { id: 'journal', name: 'Дневник', icon: BookOpen },
  { id: 'review', name: 'Обзор недели', icon: ClipboardList },
  { id: 'smoking', name: 'Курение', icon: Cigarette },
  { id: 'settings', name: 'Настройки', icon: Settings2 },
]
const icons: Record<string, typeof Sun> = {
  wake: Sunrise,
  cardio: Footprints,
  english: Languages,
  ui: PenTool,
  twitter: MessageCircle,
  food: Utensils,
  journal: Feather,
  sleep: Moon,
}
function route() {
  return nav.find((n) => n.id === location.hash.slice(1))?.id || 'today'
}
function App() {
  const [s, setData] = useState<Data>(),
    [error, setError] = useState(''),
    [page, setPage] = useState(route),
    [menu, setMenu] = useState(false)
  const [now, setNow] = useState(new Date()),
    [picked, pick] = useState(''),
    [msg, setMsg] = useState('')
  const today = key(now),
    day = picked || today
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000)
    const navChange = () => {
      setPage(route())
      setMenu(false)
      window.scrollTo(0, 0)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
    }
    window.addEventListener('hashchange', navChange)
    window.addEventListener('keydown', escape)
    return () => {
      clearInterval(timer)
      window.removeEventListener('hashchange', navChange)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  useEffect(() => {
    let active = true
    const sub = liveQuery(() => db.state.get('tracker')).subscribe({
      next: (data) => {
        if (active && data) setData(data)
      },
      error: () =>
        setError(
          'Хранилище недоступно. Разрешите браузеру сохранять данные и обновите страницу.',
        ),
    })
    initialize().catch(() =>
      setError('Не удалось открыть хранилище. Проверьте настройки браузера.'),
    )
    return () => {
      active = false
      sub.unsubscribe()
    }
  }, [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(''), 4500)
    return () => clearTimeout(t)
  }, [msg])
  useEffect(() => {
    document.title =
      (nav.find((n) => n.id === page)?.name || 'Сегодня') + ' | Lock In'
  }, [page])
  const update: typeof change = async (fn) => {
    try {
      await change(fn)
    } catch (e) {
      setMsg('Не удалось сохранить изменения. Проверьте свободное место.')
      throw e
    }
  }
  const movable = ['today', 'week', 'journal', 'review'].includes(page)
  const sub =
    page === 'today' || page === 'journal'
      ? titleCase(
          dateText(day, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }).replace(' г.', ''),
        )
      : (
          {
            week: 'Привычки и недельные нормы',
            goals: 'Первые три месяца программы',
            review: 'Итоги и планы на следующую неделю',
            smoking: 'Ситуации, записи и дата отказа',
            settings: 'План и данные на этом устройстве',
          } as Record<string, string>
        )[page]
  return (
    <div className="shell">
      <header className="mobilebar">
        <Brand />
        <button
          className="iconBtn"
          aria-label="Открыть меню"
          onClick={() => setMenu(true)}
        >
          <Menu />
        </button>
      </header>
      {menu && (
        <button
          className="shade"
          aria-label="Закрыть меню"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={'sidebar ' + (menu ? 'shown' : '')}>
        <div className="brandrow">
          <Brand />
          <button
            className="mobileClose iconBtn"
            onClick={() => setMenu(false)}
            aria-label="Закрыть меню"
          >
            <X />
          </button>
        </div>
        <nav aria-label="Разделы">
          {nav.map(({ id, name, icon: Icon }, i) => (
            <div key={id} className={i === 3 || i === 6 ? 'navgroup' : ''}>
              <a
                href={'#' + id}
                onClick={() => setMenu(false)}
                aria-current={page === id ? 'page' : undefined}
                className={'navlink ' + (page === id ? 'selected' : '')}
              >
                <Icon size={19} />
                {name}
              </a>
            </div>
          ))}
        </nav>
        <div className="storeinfo">
          <HardDrive size={20} />
          <div>
            <strong>Личное пространство</strong>
            <small>Данные на устройстве</small>
          </div>
        </div>
      </aside>
      <main id="main">
        <header className="pagehead">
          <div>
            <h1>
              {page === 'today' && day !== today
                ? 'Мой день'
                : nav.find((n) => n.id === page)?.name}
            </h1>
            <p>{sub}</p>
          </div>
          {movable && (
            <div className="datectrl">
              <button
                aria-label="Назад по календарю"
                onClick={() =>
                  pick(
                    shift(day, page === 'week' || page === 'review' ? -7 : -1),
                  )
                }
              >
                <ChevronLeft size={16} />
              </button>
              <label className="dateLabel">
                <CalendarDays size={16} />
                <span>
                  {dateText(day, { day: 'numeric', month: 'short' }).replace(
                    '.',
                    '',
                  )}
                </span>
                <input
                  aria-label="Выбрать дату"
                  type="date"
                  value={day}
                  onChange={(e) => e.target.value && pick(e.target.value)}
                />
              </label>
              <button
                aria-label="Вперёд по календарю"
                onClick={() =>
                  pick(shift(day, page === 'week' || page === 'review' ? 7 : 1))
                }
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </header>
        {picked && movable && day !== today && (
          <button className="backtoday" onClick={() => pick('')}>
            Вернуться к сегодняшнему дню
          </button>
        )}
        {error ? (
          <p role="alert">{error}</p>
        ) : !s ? (
          <p>Открываю трекер…</p>
        ) : (
          <>
            {page === 'today' && <Today {...{ s, day, today, now, update }} />}
            {page === 'week' && <Week {...{ s, day, update }} />}
            {page === 'goals' && <Goals {...{ s, day: today, update }} />}
            {page === 'journal' && (
              <JournalPage key={day} {...{ s, day, update, pick }} />
            )}
            {page === 'review' && (
              <ReviewPage key={day} {...{ s, day, today, update }} />
            )}
            {page === 'smoking' && <Smoking {...{ s, day: today, update }} />}
            {page === 'settings' && (
              <SettingsPage {...{ s, day: today, update, notify: setMsg }} />
            )}
          </>
        )}
      </main>
      {msg && (
        <div role="status" className="toast">
          {msg}
        </div>
      )}
    </div>
  )
}
function Brand() {
  return (
    <div className="brand">
      <img src="./favicon.svg" alt="" />
      <div>
        <b>Lock In</b>
        <small>Личный трекер</small>
      </div>
    </div>
  )
}
function Today({
  s,
  day,
  today,
  now,
  update,
}: {
  s: Data
  day: string
  today: string
  now: Date
  update: typeof change
}) {
  const habits = due(s, day),
    count = habits.filter((h) => s.checks[day]?.includes(h.id)).length,
    group = dayGroup(day),
    slots = s.schedule[group]
  const programDays = diff(END, START),
    number = Math.min(programDays, Math.max(0, diff(day, START) + 1))
  const minutes = now.getHours() * 60 + now.getMinutes()
  const [details, open] = useState('')
  const mini = s.minimal[day]
  return (
    <>
      <section className="program">
        <div className="mapArt" />
        <div className="programInner">
          <div className="programLabel">
            <Map size={15} /> Программа на полгода
          </div>
          <h2>
            День {number} <span>из {programDays}</span>
          </h2>
          <p>14 декабря 2026 – 13 июня 2027</p>
          <div
            className="sixmonths"
            aria-label={'День ' + number + ' из ' + programDays}
          >
            {[0, 1, 2, 3, 4, 5].map((m) => (
              <i
                key={m}
                className={
                  number > 0 &&
                  m <= Math.floor(((number - 1) * 6) / programDays)
                    ? 'lit'
                    : ''
                }
              />
            ))}
          </div>
        </div>
      </section>
      <div className="dashboard">
        <section className="panel timetable">
          <div className="panelhead">
            <div className="headicon">
              <Clock3 />
            </div>
            <h2>Распорядок дня</h2>
            <span className="tag">
              {group === 'weekday'
                ? 'Будни'
                : group === 'sat'
                  ? 'Суббота'
                  : 'Воскресенье'}
            </span>
          </div>
          <div className="timeline">
            {slots.map((b) => {
              const active =
                  day === today && minutes >= b.start && minutes < b.end,
                eng = b.id === 'english',
                ui = b.id === 'ui' && [2, 4].includes(local(day).getDay())
              return (
                <div className={'slot ' + (active ? 'active' : '')} key={b.id}>
                  <span className="lineDot" />
                  <div className="slotinside">
                    <div className="slotmeta">
                      <time>{b.time}</time>
                      {active && <span className="nowtag">Сейчас</span>}
                    </div>
                    {eng || ui ? (
                      <button
                        className="disclose"
                        aria-expanded={details === b.id}
                        onClick={() => open(details === b.id ? '' : b.id)}
                      >
                        {b.name}
                        <ChevronDown size={14} />
                      </button>
                    ) : (
                      <strong>{b.name}</strong>
                    )}
                    {details === b.id && (eng || ui) && (
                      <div className="details">
                        {eng ? (
                          <>
                            {local(day).getDay() === 2
                              ? 'Пробное собеседование с Claude. '
                              : local(day).getDay() === 4
                                ? 'Ролевая игра по рабочим ситуациям. '
                                : ''}
                            Слушать дизайнеров 20 минут, говорить вслух 40
                            минут, разбирать запись 20 минут, повторять словарь
                            10 минут. Раз в неделю провести живой разговор.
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
          </div>
        </section>
        <section className="panel habitpanel">
          <div className="panelhead">
            <div className="headicon">
              <ListChecks />
            </div>
            <h2>Привычки</h2>
            <span className="tag accent">
              {count} из {habits.length}
            </span>
          </div>
          <div className="habitprogress" aria-label="Выполненные привычки">
            <progress max={Math.max(1, habits.length)} value={count} />
          </div>
          <div className="habits">
            {habits.map((h) => {
              const Icon = icons[h.id] || Hash,
                checked = s.checks[day]?.includes(h.id),
                n = streak(s, h, day)
              return (
                <label
                  className={'habit ' + (checked ? 'done' : '')}
                  key={h.id}
                >
                  <input
                    type="checkbox"
                    checked={!!checked}
                    onChange={() =>
                      void update((d) => {
                        d.checks[day] = toggle(d.checks[day] || [], h.id)
                      })
                    }
                  />
                  <span className="checkbox">
                    {checked && <Check size={14} />}
                  </span>
                  <Icon className="habitIcon" size={17} />
                  <span>{habitName(h, day)}</span>
                  <small
                    title="Серия по запланированным дням"
                    aria-label={'Серия, дней: ' + n}
                  >
                    <Flame size={13} />
                    {n}
                  </small>
                </label>
              )
            })}
            {!habits.length && <p>На этот день привычек нет.</p>}
          </div>
          <div className="minimal">
            <div className="minhead">
              <Timer size={17} />
              <strong>Минимальная версия</strong>
              <button
                className={'switch ' + (mini ? 'on' : '')}
                role="switch"
                aria-label="Минимальная версия"
                aria-checked={!!mini}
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
          </div>
          {success(s, day) && (
            <p className="success">
              <Check size={17} />
              День засчитан
            </p>
          )}
        </section>
      </div>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  window.addEventListener('load', () =>
    navigator.serviceWorker
      .register('./sw.js')
      .catch(() => console.warn('Офлайн-режим недоступен')),
  )
