import { useState } from 'react'
import {
  CalendarRange,
  Check,
  Minus,
  Plus,
  Grid2X2,
  BookOpen,
  Flag,
  ClipboardList,
  History,
  Flame,
  Cigarette,
  Mountain,
  Save,
  ChevronDown,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  Data,
  Change,
  Journal,
  Review,
  key,
  local,
  shift,
  diff,
  dateText,
  monday,
  weekdayNames,
  due,
  success,
  streak,
  quota,
  monthDates,
  emptyJournal,
  situationNames,
} from './model'
export type PageProps = { s: Data; day: string; update: Change }
export function Heading({
  icon: Icon,
  title,
  aside,
}: {
  icon: LucideIcon
  title: string
  aside?: string
}) {
  return (
    <div className="panelhead">
      <div className="headicon">
        <Icon />
      </div>
      <h2>{title}</h2>
      {aside && <span className="tag">{aside}</span>}
    </div>
  )
}
const range = (w: string) => dateText(w) + ' – ' + dateText(shift(w, 6))
export function Week({ s, day, update }: PageProps) {
  const w = monday(day),
    dates = Array.from({ length: 7 }, (_, i) => shift(w, i))
  return (
    <div className="stack">
      <section className="panel">
        <Heading
          icon={CalendarRange}
          title="Недельные нормы"
          aside={range(w)}
        />
        <div className="norms">
          {s.norms.map((n) => {
            const v = quota(s, w, n)
            const adjust = (delta: number) =>
              void update((d) => {
                const value = quota(d, w, n)
                d.adjustments[w] ??= {}
                d.adjustments[w][n.id] =
                  (d.adjustments[w][n.id] || 0) + Math.max(-value, delta)
              })
            return (
              <div className="norm" key={n.id}>
                <div>
                  <strong>{n.name}</strong>
                  <span>
                    {v} из {n.target}
                  </span>
                </div>
                <progress value={Math.min(v, n.target)} max={n.target} />
                <div className="stepper">
                  <button
                    disabled={v === 0}
                    aria-label={'Уменьшить: ' + n.name}
                    onClick={() => adjust(-1)}
                  >
                    <Minus size={15} />
                  </button>
                  <button
                    aria-label={'Увеличить: ' + n.name}
                    onClick={() => adjust(1)}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>
      <section className="panel">
        <Heading icon={Grid2X2} title="Привычки за неделю" />
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Привычка</th>
                {dates.map((d) => (
                  <th key={d}>
                    {weekdayNames[local(d).getDay()]}
                    <small>{local(d).getDate()}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.habits.map((h) => (
                <tr key={h.id}>
                  <th>{h.name}</th>
                  {dates.map((d) => (
                    <td
                      key={d}
                      aria-label={
                        s.checks[d]?.includes(h.id)
                          ? 'Выполнено'
                          : h.days.includes(local(d).getDay())
                            ? 'Нет отметки'
                            : 'Выходной'
                      }
                    >
                      {s.checks[d]?.includes(h.id) ? (
                        <Check size={16} />
                      ) : h.days.includes(local(d).getDay()) ? (
                        '○'
                      ) : (
                        '–'
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th>День засчитан</th>
                {dates.map((d) => (
                  <td key={d}>{success(s, d) ? <Check size={16} /> : '–'}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
export function Goals({ s, day, update }: PageProps) {
  const current = monthDates.findIndex(([a, b]) => day >= a && day <= b) + 1,
    order = [1, 2, 3].sort(
      (a, b) => Number(b === current) - Number(a === current),
    )
  return (
    <div className="stack">
      {order.map((m) => {
        const list = s.goals.filter((g) => g.month === m)
        return (
          <section className="panel" key={m}>
            <Heading
              icon={Flag}
              title={'Месяц ' + m}
              aside={current === m ? 'Текущий месяц' : undefined}
            />
            <p className="subline">
              {dateText(monthDates[m - 1][0])} –{' '}
              {dateText(monthDates[m - 1][1])} /{' '}
              {list.filter((g) => g.done).length} из {list.length}
            </p>
            {list.map((g) => (
              <label
                key={g.id}
                className={'checkrow goal ' + (g.done ? 'done' : '')}
              >
                <input
                  type="checkbox"
                  checked={g.done}
                  onChange={() =>
                    void update((d) => {
                      const goal = d.goals.find((x) => x.id === g.id)
                      if (goal) goal.done = !goal.done
                    })
                  }
                />
                {g.name}
              </label>
            ))}
          </section>
        )
      })}
    </div>
  )
}
function journalFor(s: Data, day: string): Journal {
  const events = s.smokes.filter((e) => e.date === day)
  return (
    s.journal[day] || {
      ...emptyJournal(),
      smoked: events.length > 0,
      count: events.length,
      situation: [...new Set(events.map((e) => e.situation))].join(', '),
    }
  )
}
export function JournalPage({
  s,
  day,
  update,
  pick,
}: PageProps & { pick: (d: string) => void }) {
  const [j, set] = useState(() => journalFor(s, day)),
    [status, saved] = useState('')
  const edit = (v: Partial<Journal>) => {
    set({ ...j, ...v })
    saved('')
  }
  return (
    <div className="stack">
      <section className="panel">
        <Heading icon={BookOpen} title="Запись за день" />
        <form
          key={day}
          onSubmit={async (e) => {
            e.preventDefault()
            await update((d) => {
              d.journal[day] = {
                ...j,
                count: j.smoked ? j.count : 0,
                situation: j.smoked ? j.situation : '',
              }
            })
            saved('Запись сохранена')
          }}
        >
          <label>
            Как прошёл день
            <textarea
              rows={6}
              value={j.text}
              onChange={(e) => edit({ text: e.target.value })}
              placeholder="Что хочется запомнить?"
            />
          </label>
          <label className="checkrow">
            <input
              type="checkbox"
              checked={j.smoked}
              onChange={(e) =>
                edit({
                  smoked: e.target.checked,
                  count: e.target.checked ? Math.max(1, j.count) : 0,
                })
              }
            />
            Курил сегодня
          </label>
          {j.smoked && (
            <div className="fieldpair">
              <label>
                Сколько сигарет
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={j.count || ''}
                  onChange={(e) => edit({ count: Number(e.target.value) })}
                />
              </label>
              <label>
                В какой ситуации
                <input
                  value={j.situation}
                  onChange={(e) => edit({ situation: e.target.value })}
                  placeholder="Например, за кофе"
                />
              </label>
            </div>
          )}
          <div className="actions">
            <button className="primary">
              <Save size={16} />
              Сохранить запись
            </button>
            <span role="status">{status}</span>
          </div>
        </form>
      </section>
      <section className="panel">
        <Heading icon={History} title="Прошлые записи" />
        {Object.keys(s.journal).length ? (
          Object.entries(s.journal)
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([d, v]) => (
              <button className="history" key={d} onClick={() => pick(d)}>
                <strong>
                  {dateText(d, {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </strong>
                <span>
                  {v.text || (v.smoked ? 'Сигарет: ' + v.count : 'Без сигарет')}
                </span>
              </button>
            ))
        ) : (
          <p className="empty">Здесь появятся сохранённые записи.</p>
        )}
      </section>
    </div>
  )
}
function summary(s: Data, w: string) {
  const days = Array.from({ length: 7 }, (_, i) => shift(w, i))
  return [
    'Нормы',
    ...s.norms.map((n) => n.name + ': ' + quota(s, w, n) + ' из ' + n.target),
    '',
    'Привычки',
    ...s.habits.map((h) => {
      const planned = days.filter((d) => due(s, d).some((x) => x.id === h.id))
      return (
        h.name +
        ': ' +
        planned.filter((d) => s.checks[d]?.includes(h.id)).length +
        ' из ' +
        planned.length +
        ', серия ' +
        streak(s, h, days[6])
      )
    }),
    '',
    'Засчитано дней: ' + days.filter((d) => success(s, d)).length + ' из 7',
  ].join('\n')
}
export function ReviewPage({
  s,
  day,
  today,
  update,
}: PageProps & { today: string }) {
  const w = monday(day),
    sunday = shift(w, 6),
    available = today >= sunday,
    old = s.reviews[w]
  const [r, set] = useState<Review>(
      old || { win: '', obstacle: '', next: '', summary: '' },
    ),
    [status, saved] = useState('')
  return (
    <div className="stack">
      {(!s.lastBackup || diff(today, s.lastBackup) >= 7) && (
        <div className="notice">
          <div>
            <strong>Пора сделать резервную копию</strong>
            <p>Сохраните данные трекера в файл.</p>
          </div>
          <a className="secondary" href="#settings">
            В настройки
          </a>
        </div>
      )}
      <section className="panel">
        <Heading icon={ClipboardList} title="Обзор недели" aside={range(w)} />
        {available ? (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              await update((d) => {
                d.reviews[w] = { ...r, summary: '' }
                d.reviews[w].summary = summary(d, w)
              })
              saved('Обзор сохранён')
            }}
          >
            {(
              [
                ['win', 'Что получилось?'],
                ['obstacle', 'Что мешало?'],
                ['next', 'Что делаю на следующей неделе?'],
              ] as const
            ).map(([id, title]) => (
              <label key={id}>
                {title}
                <textarea
                  rows={3}
                  required
                  value={r[id]}
                  onChange={(e) => {
                    set({ ...r, [id]: e.target.value })
                    saved('')
                  }}
                />
              </label>
            ))}
            <div className="actions">
              <button className="primary">Сохранить обзор</button>
              <span role="status">{status}</span>
            </div>
          </form>
        ) : (
          <p className="empty">
            Обзор откроется в воскресенье, {dateText(sunday)}.
          </p>
        )}
        <details className="fold">
          <summary>
            Сводка недели
            <ChevronDown size={16} />
          </summary>
          <p className="pre">{old?.summary || summary(s, w)}</p>
        </details>
      </section>
      <section className="panel">
        <Heading icon={History} title="История обзоров" />
        {Object.keys(s.reviews).length ? (
          Object.entries(s.reviews)
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([d, v]) => (
              <details className="fold" key={d}>
                <summary>
                  {range(d)}
                  <ChevronDown size={16} />
                </summary>
                {[v.win, v.obstacle, v.next, v.summary].map((text, i) => (
                  <p className="pre" key={i}>
                    <b>
                      {
                        [
                          'Что получилось',
                          'Что мешало',
                          'План на неделю',
                          'Сводка',
                        ][i]
                      }
                    </b>
                    <br />
                    {text}
                  </p>
                ))}
              </details>
            ))
        ) : (
          <p className="empty">Пока нет сохранённых обзоров.</p>
        )}
      </section>
    </div>
  )
}
export function Smoking({ s, day, update }: PageProps) {
  const [reason, set] = useState('Кофе'),
    [custom, other] = useState(''),
    [status, mark] = useState('')
  const quitting = !!s.quit && day >= s.quit,
    events = [...s.smokes].sort((a, b) => b.time.localeCompare(a.time)),
    last =
      [
        s.quit,
        ...events.map((e) => e.date),
        ...Object.entries(s.journal)
          .filter(([, j]) => j.smoked)
          .map(([d]) => d),
      ]
        .filter((d) => d >= s.quit && d <= day)
        .sort()
        .at(-1) || s.quit
  const stats = new Map<string, number>()
  s.smokes.forEach((e) =>
    stats.set(e.situation, (stats.get(e.situation) || 0) + 1),
  )
  return (
    <div className="stack">
      <section className="panel">
        <Heading icon={Mountain} title="Отказ от курения" />
        {quitting && (
          <p className="bigstat">
            {diff(day, last)} <small>дней без сигарет</small>
          </p>
        )}
        <label className="field">
          Дата отказа
          <input
            type="date"
            value={s.quit}
            onChange={(e) => {
              const value = e.target.value
              void update((d) => {
                d.quit = value
              })
            }}
          />
        </label>
      </section>
      <section className="panel">
        <Heading icon={Cigarette} title="Новая отметка" />
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            const situation =
              reason === 'Другое' ? custom.trim() || 'Другое' : reason
            await update((d) => {
              d.smokes.push({
                id: crypto.randomUUID(),
                date: key(),
                time: new Date().toISOString(),
                situation,
              })
            })
            mark('Отметка сохранена')
          }}
        >
          <label>
            Ситуация
            <select value={reason} onChange={(e) => set(e.target.value)}>
              {situationNames.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          {reason === 'Другое' && (
            <label>
              Своя ситуация
              <input value={custom} onChange={(e) => other(e.target.value)} />
            </label>
          )}
          <div className="actions">
            <button className="primary">
              {quitting ? 'Отметить срыв' : 'Закурил'}
            </button>
            <span role="status">{status}</span>
          </div>
        </form>
      </section>
      <div className="dashboard">
        <section className="panel">
          <Heading icon={Flame} title="По ситуациям" />
          {stats.size ? (
            [...stats]
              .sort((a, b) => b[1] - a[1])
              .map(([n, v]) => (
                <div className="statrow" key={n}>
                  {n}
                  <b>{v}</b>
                </div>
              ))
          ) : (
            <p className="empty">Статистика появится после первой отметки.</p>
          )}
        </section>
        <section className="panel">
          <Heading icon={History} title="История" />
          {events.length ? (
            events.map((e) => (
              <div className="statrow" key={e.id}>
                <span>{e.situation}</span>
                <small>
                  {dateText(e.date)} в{' '}
                  {new Date(e.time).toLocaleTimeString('ru-RU', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </small>
              </div>
            ))
          ) : (
            <p className="empty">Отметок пока нет.</p>
          )}
        </section>
      </div>
    </div>
  )
}
