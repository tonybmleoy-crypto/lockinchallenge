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
} from 'lucide-react'
import {
  Data,
  change,
  db,
  initialize,
  key,
  dateText,
  shift,
  titleCase,
} from './model'
import { Week, Goals, JournalPage, ReviewPage, Smoking } from './pages'
import { SettingsPage } from './settings'
import './style.css'
import { Today } from './today'
const nav = [
  { id: 'today', name: 'Сегодня', icon: Sun },
  { id: 'week', name: 'Неделя', icon: CalendarDays },
  { id: 'goals', name: 'Цели', icon: Flag },
  { id: 'journal', name: 'Дневник', icon: BookOpen },
  { id: 'review', name: 'Обзор недели', icon: ClipboardList },
  { id: 'smoking', name: 'Курение', icon: Cigarette },
  { id: 'settings', name: 'Настройки', icon: Settings2 },
]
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
    const refreshTime = () => setNow(new Date())
    const timer = setInterval(refreshTime, 15000)
    document.addEventListener('visibilitychange', refreshTime)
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
      document.removeEventListener('visibilitychange', refreshTime)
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
    const theme = document.querySelector('meta[name="theme-color"]')
    theme?.setAttribute('content', page === 'today' ? '#101012' : '#183c32')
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
  const home = page === 'today'
  const movable = ['week', 'journal', 'review'].includes(page)
  const sub =
    page === 'journal'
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
    <div className={home ? 'shell home' : 'shell'}>
      {!home && (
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
      )}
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
      <main id="main" inert={menu}>
        {!home && (
          <header className="pagehead">
            <div>
              <h1>{nav.find((n) => n.id === page)?.name}</h1>
              <p>{sub}</p>
            </div>
            {movable && (
              <div className="datectrl">
                <button
                  aria-label="Назад по календарю"
                  onClick={() =>
                    pick(
                      shift(
                        day,
                        page === 'week' || page === 'review' ? -7 : -1,
                      ),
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
                    pick(
                      shift(day, page === 'week' || page === 'review' ? 7 : 1),
                    )
                  }
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </header>
        )}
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
            {home && (
              <Today
                {...{ s, day, today, now, update, pick }}
                showMenu={() => setMenu(true)}
              />
            )}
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
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  window.addEventListener('load', () =>
    navigator.serviceWorker
      .register('./sw.js')
      .catch(() => console.warn('Офлайн-режим недоступен')),
  )
