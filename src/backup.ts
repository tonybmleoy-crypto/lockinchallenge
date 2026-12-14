import type { Data } from './model'
type Obj = Record<string, unknown>
const obj = (v: unknown): v is Obj =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown): v is string => typeof v === 'string'
const bool = (v: unknown) => typeof v === 'boolean'
const num = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v)
const date = (v: unknown): v is string =>
  str(v) &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  new Date(v + 'T12:00:00Z').toISOString().slice(0, 10) === v
const list = (v: unknown, test: (x: unknown) => boolean) =>
  Array.isArray(v) && v.every(test)
const dict = (
  v: unknown,
  test: (x: unknown) => boolean,
  keys: (k: string) => boolean = date,
) => obj(v) && Object.entries(v).every(([k, x]) => keys(k) && test(x))
const id = (v: unknown): v is string =>
  str(v) &&
  /^[a-zA-Z0-9_-]+$/.test(v) &&
  !['__proto__', 'constructor', 'prototype'].includes(v)
const rows = (v: unknown, test: (x: Obj) => boolean) =>
  Array.isArray(v) &&
  v.every((x) => obj(x) && id(x.id) && test(x)) &&
  new Set(v.map((x) => x.id)).size === v.length
const named = (x: Obj) => str(x.name) && x.name.trim().length > 0
function valid(d: unknown): d is Data {
  if (!obj(d) || d.version !== 1 || !obj(d.schedule)) return false
  const schedule = d.schedule
  return (
    rows(
      d.habits,
      (x) => named(x) && list(x.days, (i) => num(i) && i >= 0 && i < 7),
    ) &&
    rows(
      d.norms,
      (x) => named(x) && num(x.target) && x.target > 0 && str(x.habit),
    ) &&
    rows(
      d.goals,
      (x) =>
        named(x) &&
        num(x.month) &&
        x.month >= 1 &&
        x.month <= 3 &&
        bool(x.done),
    ) &&
    ['weekday', 'sat', 'sun'].every((k) =>
      rows(
        schedule[k],
        (x) =>
          named(x) &&
          str(x.time) &&
          num(x.start) &&
          num(x.end) &&
          x.start >= 0 &&
          x.end <= 1440 &&
          x.start < x.end,
      ),
    ) &&
    dict(d.checks, (v) => list(v, id)) &&
    dict(d.miniChecks, (v) => list(v, id)) &&
    dict(d.minimal, bool) &&
    dict(d.adjustments, (v) => dict(v, num, id)) &&
    dict(
      d.journal,
      (v) =>
        obj(v) &&
        str(v.text) &&
        bool(v.smoked) &&
        num(v.count) &&
        v.count >= 0 &&
        str(v.situation),
    ) &&
    dict(
      d.reviews,
      (v) =>
        obj(v) &&
        ['win', 'obstacle', 'next', 'summary'].every((k) => str(v[k])),
    ) &&
    rows(
      d.smokes,
      (x) =>
        date(x.date) &&
        str(x.time) &&
        Number.isFinite(Date.parse(x.time)) &&
        str(x.situation),
    ) &&
    (d.quit === '' || date(d.quit)) &&
    (d.lastBackup === '' || date(d.lastBackup))
  )
}
export function readBackup(text: string): Data {
  const b = JSON.parse(text)
  if (!obj(b) || b.app !== 'lock-in' || !valid(b.data))
    throw Error('Этот файл не является копией Lock In.')
  return b.data
}
