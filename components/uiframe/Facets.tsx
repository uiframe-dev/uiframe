/* UIFrame. MIT licence. */
'use client'

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Add01Icon, ArrowLeft01Icon, ArrowRight01Icon, Cancel01Icon, Tick02Icon } from '@hugeicons/core-free-icons'
import { cx, Portal, springs, useAnchored, useDismiss, useReducedMotion, VisuallyHidden, type Side } from './core'
import styles from './Facets.module.css'

export type Chip = { id: string; label: string; value?: string }
type Choice = { value: string; label?: string; icon?: ReactNode; hint?: string | number }
export type FacetField = { id: string; label: string; options: readonly (string | Choice)[]; icon?: ReactNode }
type Picker = {
  fields: readonly FacetField[]
  onAdd: (chip: Chip, field: FacetField) => void
  label?: string
  align?: 'start' | 'end'
}
export type FacetsProps = {
  filters: readonly Chip[]
  onRemove: (id: string) => void
  onClearAll?: () => void
  addFilter?: Picker
  children?: ReactNode
  /** Sits before the chips, e.g. a search field. */
  leading?: ReactNode
  label?: string
  /** No border, radius, padding or background, for use inside another surface. */
  flush?: boolean
}

function choices(field: FacetField) {
  return field.options.map(item => typeof item === 'string' ? { value: item } as Choice : item)
}

type View = { row: number; field?: FacetField }

function ChooseFilter({ config, filters, trigger }: {
  config: Picker
  filters: readonly Chip[]
  trigger: React.RefObject<HTMLButtonElement | null>
}) {
  const { label = 'Add filter' } = config
  const [view, setView] = useState<View>()
  const menuId = useId()
  return (
    <>
      <button ref={trigger} className={styles.add} type="button" aria-haspopup="dialog"
        aria-expanded={!!view} aria-controls={view ? menuId : undefined} tabIndex={view ? -1 : 0}
        onClick={() => setView({ row: 0 })} onKeyDown={e => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            setView({ row: e.key === 'ArrowUp' ? -1 : 0 })
            e.preventDefault()
          }
        }}>
        <HugeiconsIcon icon={Add01Icon} strokeWidth={1.6} size={16} aria-hidden />{label}
      </button>
      {view && <Portal><FilterMenu {...{ config, filters, trigger, view, setView }} id={menuId} /></Portal>}
    </>
  )
}

function FilterMenu({ config, filters, trigger, view, setView, id }: {
  config: Picker
  filters: readonly Chip[]
  trigger: React.RefObject<HTMLButtonElement | null>
  view: View
  setView: (view?: View) => void
  id: string
}) {
  const { fields, onAdd, label = 'Add filter', align = 'end' } = config
  const { field } = view
  const pop = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const search = useRef({ time: 0, term: '' })
  const active = (key: string) => filters.find(item => item.id === key)?.value
  const options = field ? choices(field) : []
  const rows = field ? options.map(o => o.label ?? o.value) : fields.map(f => f.label)

  // The menu grows out of the button and covers it, so the gap takes the button's own height back.
  const [origin] = useState(() => {
    const rect = trigger.current!.getBoundingClientRect()
    const width = Math.min(256, window.innerWidth - 32)
    // Line up with the edge that has room: on phones the button can sit at the edge the menu would grow past.
    const fits = align === 'end' ? rect.right >= width + 8 : rect.left + width <= window.innerWidth - 8
    return { gap: -rect.height, align: fits ? align : align === 'end' ? 'start' as const : 'end' as const }
  })
  // Once it has flipped it stays there, so stepping between fields and values does not make it jump.
  const [side, setSide] = useState<Side>('bottom')
  const place = useAnchored(trigger, pop, true, { side, ...origin })
  if (place.side !== side) setSide(place.side)
  const placed = place.style.visibility !== 'hidden'

  function focus(index: number) {
    const buttons = list.current?.querySelectorAll('button')
    if (!buttons?.length) return list.current?.focus({ preventScroll: true })
    const next = buttons[(index + buttons.length) % buttons.length]
    next.focus({ preventScroll: true })
    next.scrollIntoView({ block: 'nearest' })
  }

  // The menu cannot take focus until it has been placed and is visible.
  useLayoutEffect(() => {
    if (!placed) return
    search.current.term = ''
    focus(view.row)
  }, [view, placed])

  function dismiss() {
    setView(undefined)
    trigger.current?.focus({ preventScroll: true })
  }
  useDismiss(true, reason => reason === 'escape' ? dismiss() : setView(undefined), [pop, trigger])

  function back() {
    if (field) setView({ row: fields.indexOf(field) })
  }

  function select(index: number) {
    if (!field) {
      const next = fields[index]
      const picked = choices(next).findIndex(o => (o.label ?? o.value) === active(next.id))
      setView({ row: Math.max(0, picked), field: next })
      return
    }
    dismiss()
    onAdd({ id: field.id, label: field.label, value: rows[index] }, field)
  }

  function keys(e: KeyboardEvent<HTMLDivElement>) {
    const index = Array.from(list.current?.children ?? []).indexOf(e.target as Element)
    switch (e.key) {
      case 'ArrowLeft': back(); break
      case 'ArrowRight': if (!field && index >= 0) select(index); break
      case 'Home': focus(0); break
      case 'End': focus(-1); break
      case 'ArrowDown': focus(index + 1); break
      case 'ArrowUp': focus(index < 0 ? -1 : index - 1); break
      // Focus is back on the button before the browser moves it, so Tab carries on from there.
      case 'Tab': dismiss(); return
      default: {
        if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey) return
        const timestamp = performance.now()
        const previous = timestamp - search.current.time < 600 ? search.current.term : ''
        const term = previous + e.key.toLowerCase()
        search.current = { time: timestamp, term }
        const match = rows.findIndex(row => row.toLowerCase().startsWith(term))
        if (match >= 0) focus(match)
      }
    }
    e.preventDefault()
  }

  return (
    <div id={id} ref={pop} role="dialog" aria-label={field?.label ?? label} tabIndex={-1} className={styles.pop}
      style={place.style} onKeyDown={keys} onBlur={e => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setView(undefined)
      }}>
      <div className={styles.title}>
        {field && <button type="button" aria-label="Back to fields" onClick={back}>
          <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={1.6} size={16} aria-hidden />
        </button>}
        {field?.label ?? label}
      </div>
      <div role="menu" aria-label={field?.label ?? label} ref={list} className={styles.list} tabIndex={-1}>
        {rows.map((text, index) => {
          const entry = field ?? fields[index]
          const choice = options[index]
          const current = active(entry.id)
          const checked = field ? text === current : undefined
          return (
            <button type="button" role={field ? 'menuitemradio' : 'menuitem'} aria-checked={checked}
              key={field ? choice.value : entry.id} tabIndex={-1} onClick={() => select(index)}
              onPointerMove={e => e.currentTarget.focus({ preventScroll: true })}>
              {choice?.icon ?? entry.icon}<span>{text}</span>
              <small>
                {field ? choice.hint : current}
                {!field && <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={1.6} size={16} aria-hidden />}
                {checked && <HugeiconsIcon icon={Tick02Icon} strokeWidth={1.6} size={16} aria-hidden />}
              </small>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function Facets({
  filters, onRemove, onClearAll, addFilter, children, leading, flush = false, label = 'Active filters'
}: FacetsProps) {
  const trigger = useRef<HTMLButtonElement>(null)
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const next = useRef<number | null>(null)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    if (next.current === null) return
    const neighbor = filters[Math.min(next.current, filters.length - 1)]
    const target = neighbor ? buttons.current.get(neighbor.id) : trigger.current
    target?.focus({ preventScroll: true })
    next.current = null
  }, [filters])

  return (
    <div className={styles.frame}>
      <div role="group" aria-label={label}
        className={cx(styles.bar, flush && styles.flush, !!leading && styles.lead)}>
        {leading && <div className={styles.leading}>{leading}</div>}
        <div className={styles.chips}>
          <AnimatePresence mode="popLayout" initial={false}>
            {filters.map(({ id, label: name, value }, i) => (
              <motion.div key={id} layout={reduced ? false : 'position'} className={styles.chip}
                initial={{ opacity: 0, scale: reduced ? 1 : .86 }} animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduced ? 1 : .85 }}
                transition={reduced ? { duration: 0 } : springs.snap}>
                <span>{name}{value && <> · <strong key={value}>{value}</strong></>}</span>
                <button type="button" aria-label={['Remove ' + name, value].filter(Boolean).join(': ')}
                  ref={node => { if (node) buttons.current.set(id, node); else buttons.current.delete(id) }}
                  onClick={() => { next.current = i; onRemove(id) }}>
                  <HugeiconsIcon icon={Cancel01Icon} strokeWidth={1.6} size={14} aria-hidden />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          {!filters.length && <span className={styles.empty}>No filters applied</span>}
        </div>
        <div className={styles.actions}>
          {onClearAll && filters.length > 0 && (
            <button type="button" className={styles.reset} onClick={() => { next.current = -1; onClearAll() }}>
              Clear all
            </button>
          )}
          {addFilter && <ChooseFilter config={addFilter} filters={filters} trigger={trigger} />}
          {children}
        </div>
        <VisuallyHidden role="status">{filters.length === 1 ? '1 active filter' : `${filters.length} active filters`}</VisuallyHidden>
      </div>
    </div>
  )
}

export default Facets
