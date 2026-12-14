import { useRef, useState } from 'react'
import {
  Database,
  SlidersHorizontal,
  Download,
  Upload,
  Plus,
  ChevronDown,
  Trash2,
} from 'lucide-react'
import { Heading, type PageProps } from './pages'
import { type Data, type Group, allDays, weekdayNames } from './model'
import { readBackup } from './backup'
const tabs = ['Распорядок', 'Привычки', 'Нормы', 'Цели'] as const
type Kind = (typeof tabs)[number]
const makeTime = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, '0') +
  ':' +
  String(n % 60).padStart(2, '0')
function numbers(t: string) {
  const m = /^(\d\d?):([0-5]\d)$/.exec(t)
  return m ? Number(m[1]) * 60 + Number(m[2]) : -1
}
function items(s: Data, type: Kind, group: Group) {
  switch (type) {
    case 'Распорядок':
      return s.schedule[group]
    case 'Привычки':
      return s.habits
    case 'Нормы':
      return s.norms
    case 'Цели':
      return s.goals
  }
}
export function SettingsPage({
  s,
  day,
  update,
  notify,
}: PageProps & { notify: (s: string) => void }) {
  const [type, setType] = useState<Kind>('Распорядок'),
    [group, setGroup] = useState<Group>('weekday'),
    [edit, select] = useState(''),
    [err, setErr] = useState(''),
    [restore, setRestore] = useState<Data | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const list = items(s, type, group),
    row = list.find((x) => x.id === edit)
  async function backup() {
    try {
      const copy = { ...s, lastBackup: day }
      const data = new File(
        [JSON.stringify({ app: 'lock-in', data: copy }, null, 2)],
        'lock-in-' + day + '.json',
        { type: 'application/json' },
      )
      if (navigator.canShare?.({ files: [data] }))
        await navigator.share({ files: [data], title: 'Копия Lock In' })
      else {
        const url = URL.createObjectURL(data)
        const a = document.createElement('a')
        a.href = url
        a.download = data.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      }
      await update((d) => {
        d.lastBackup = day
      })
      notify('Резервная копия готова')
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError'))
        notify('Не удалось экспортировать данные')
    }
  }
  async function save(f: HTMLFormElement) {
    const data = new FormData(f),
      name = String(data.get('name') || '').trim(),
      id = row?.id || crypto.randomUUID()
    if (!name) {
      setErr('Введите название.')
      return
    }
    const start = numbers(String(data.get('start'))),
      end = numbers(String(data.get('end'))),
      days = data.getAll('days').map(Number)
    if (type === 'Распорядок' && (start < 0 || end <= start || end > 1440)) {
      setErr('Укажите интервал в пределах суток. Для полуночи подойдёт 24:00.')
      return
    }
    if (type === 'Привычки' && !days.length) {
      setErr('Выберите хотя бы один день.')
      return
    }
    await update((d) => {
      switch (type) {
        case 'Распорядок': {
          const slot = {
            id,
            name,
            time:
              String(data.get('time') || '').trim() ||
              makeTime(start) + '–' + makeTime(end),
            start,
            end,
          }
          const all = d.schedule[group]
          const i = all.findIndex((x) => x.id === id)
          if (i < 0) all.push(slot)
          else all[i] = slot
          all.sort(
            (a, b) =>
              (a.id === 'sleep' ? 1440 : a.start) -
              (b.id === 'sleep' ? 1440 : b.start),
          )
          break
        }
        case 'Привычки': {
          const h = d.habits.find((x) => x.id === id)
          if (h) Object.assign(h, { name, days })
          else d.habits.push({ id, name, days })
          break
        }
        case 'Нормы': {
          const norm = {
            id,
            name,
            target: Number(data.get('target')),
            habit: String(data.get('habit') || ''),
          }
          const n = d.norms.find((x) => x.id === id)
          if (n) Object.assign(n, norm)
          else d.norms.push(norm)
          break
        }
        case 'Цели': {
          const g = d.goals.find((x) => x.id === id),
            month = Number(data.get('month'))
          if (g) Object.assign(g, { name, month })
          else d.goals.push({ name, id, month, done: false })
          break
        }
      }
    })
    select('')
    setErr('')
    notify('Изменения сохранены')
  }
  const open = (id: string) => {
    select(id)
    setErr('')
  }
  const editor = (
    <form
      key={type + edit + group}
      className="editor"
      onSubmit={(e) => {
        e.preventDefault()
        void save(e.currentTarget)
      }}
    >
      <label>
        Название
        <input name="name" required defaultValue={row?.name || ''} />
      </label>
      {type === 'Распорядок' && (
        <>
          <div className="fieldpair">
            <label>
              Начало
              <input
                name="start"
                placeholder="09:00"
                required
                defaultValue={row && 'start' in row ? makeTime(row.start) : ''}
              />
            </label>
            <label>
              Конец
              <input
                name="end"
                placeholder="10:15"
                required
                defaultValue={row && 'end' in row ? makeTime(row.end) : ''}
              />
            </label>
          </div>
          <label>
            Подпись времени
            <input
              name="time"
              placeholder="По интервалу"
              defaultValue={
                row && 'time' in row && !/^\d\d:\d\d–\d\d:\d\d$/.test(row.time)
                  ? row.time
                  : ''
              }
            />
          </label>
        </>
      )}
      {type === 'Привычки' && (
        <fieldset>
          <legend>Дни недели</legend>
          <div className="days">
            {allDays.map((d) => (
              <label className="checkrow" key={d}>
                <input
                  type="checkbox"
                  name="days"
                  value={d}
                  defaultChecked={
                    row && 'days' in row ? row.days.includes(d) : true
                  }
                />
                {weekdayNames[d]}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {type === 'Нормы' && (
        <div className="fieldpair">
          <label>
            Цель за неделю
            <input
              name="target"
              type="number"
              required
              min="1"
              step="1"
              defaultValue={row && 'target' in row ? row.target : 1}
            />
          </label>
          <label>
            Учитывать привычку
            <select
              name="habit"
              defaultValue={row && 'habit' in row ? row.habit : ''}
            >
              <option value="">Вручную</option>
              {s.habits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {type === 'Цели' && (
        <label>
          Месяц
          <select
            name="month"
            defaultValue={row && 'month' in row ? row.month : 1}
          >
            {[1, 2, 3].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
      )}
      {err && <p role="alert">{err}</p>}
      <div className="actions">
        <button className="primary">Сохранить</button>
        <button type="button" className="secondary" onClick={() => open('')}>
          Отмена
        </button>
        {row && (
          <button
            className="iconBtn"
            type="button"
            aria-label="Удалить пункт"
            onClick={async () => {
              if (!window.confirm('Удалить «' + row.name + '» из плана?'))
                return
              await update((d) => {
                const arr = items(d, type, group)
                const i = arr.findIndex((x) => x.id === row.id)
                if (i >= 0) arr.splice(i, 1)
              })
              open('')
            }}
          >
            <Trash2 size={17} />
          </button>
        )}
      </div>
    </form>
  )
  return (
    <div className="stack">
      <section className="panel">
        <Heading icon={Database} title="Резервная копия" />
        <p className="subline">
          Сохраните все данные в JSON-файл или восстановите их из копии.
        </p>
        <div className="actions">
          <button className="primary" onClick={() => void backup()}>
            <Download size={16} />
            Экспорт
          </button>
          <button className="secondary" onClick={() => file.current?.click()}>
            <Upload size={16} />
            Импорт
          </button>
          <input
            hidden
            ref={file}
            type="file"
            accept="application/json,.json"
            aria-label="Файл резервной копии"
            onChange={async (e) => {
              const f = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              if (!f) return
              try {
                setRestore(readBackup(await f.text()))
              } catch {
                setRestore(null)
                notify(
                  'Не удалось прочитать копию. Выберите JSON-файл Lock In.',
                )
              }
            }}
          />
        </div>
        {restore && (
          <div className="notice">
            <div>
              <b>Заменить текущие данные?</b>
              <p>
                В копии {restore.habits.length} привычек и{' '}
                {Object.keys(restore.journal).length} записей дневника.
              </p>
            </div>
            <div className="actions">
              <button
                className="primary"
                onClick={async () => {
                  await update((d) => Object.assign(d, restore))
                  setRestore(null)
                  open('')
                  notify('Данные восстановлены')
                }}
              >
                Восстановить
              </button>
              <button className="secondary" onClick={() => setRestore(null)}>
                Отмена
              </button>
            </div>
          </div>
        )}
      </section>
      <section className="panel">
        <Heading icon={SlidersHorizontal} title="Мой план" />
        <div className="tabs">
          {tabs.map((t) => (
            <button
              className={type === t ? 'chosen' : ''}
              key={t}
              onClick={() => {
                setType(t)
                open('')
              }}
            >
              {t}
            </button>
          ))}
        </div>
        {type === 'Распорядок' && (
          <label className="field">
            Распорядок на
            <select
              value={group}
              onChange={(e) => {
                setGroup(e.target.value as Group)
                open('')
              }}
            >
              <option value="weekday">Будни</option>
              <option value="sat">Субботу</option>
              <option value="sun">Воскресенье</option>
            </select>
          </label>
        )}
        {list.map((r) => (
          <div key={r.id}>
            <button
              className="editrow"
              aria-expanded={edit === r.id}
              onClick={() => open(edit === r.id ? '' : r.id)}
            >
              <span>
                {'time' in r && <small>{r.time}</small>}
                {r.name}
              </span>
              <ChevronDown size={15} />
            </button>
            {edit === r.id && editor}
          </div>
        ))}
        {edit === 'new' ? (
          editor
        ) : (
          <button className="secondary add" onClick={() => open('new')}>
            <Plus size={16} />
            Добавить
          </button>
        )}
      </section>
    </div>
  )
}
