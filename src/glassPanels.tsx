'use client'
import { useEffect, useRef, useState, useId, type ReactNode, type KeyboardEvent } from 'react'
import {
  GlassButton,
  GlassSurface,
  useGlassReducedMotion,
  type GlassOption,
  type GlassSurfaceProps,
} from './glass.js'
import { MotionDialog } from './dialog.js'
import { MotionSurface } from './transitions.js'
import { useIsomorphicLayout as useLayout } from './dom.js'

export type GlassAction = {
  label: string
  icon?: ReactNode
  disabled?: boolean
  destructive?: boolean
  onSelect?: () => void
}
type PanelProps = {
  label: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: ReactNode
  disabled?: boolean
}
function usePanel(props: PanelProps) {
  const [local, set] = useState(props.defaultOpen ?? false)
  const open = props.open ?? local
  return [
    open,
    (next: boolean) => {
      if (props.open === undefined) set(next)
      if (next !== open) props.onOpenChange?.(next)
    },
  ] as const
}
export function GlassCallout({
  className,
  side = 'top',
  ...props
}: GlassSurfaceProps & { side?: 'top' | 'bottom' }) {
  return (
    <GlassSurface floating {...props} data-side={side} className={'m27g-callout ' + (className ?? '')} />
  )
}
export type GlassMenuProps = PanelProps & { items: readonly GlassAction[] }
type PopupProps = PanelProps & {
  items?: readonly GlassAction[]
  mode: 'menu' | 'context' | 'select' | 'popover'
  children?: ReactNode
  selected?: number
}
function Popup({ mode, children, items, selected, ...props }: PopupProps) {
  const [open, show] = usePanel(props)
  const id = useId(),
    root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null)
  const [anchor, place] = useState<{ x: number; y: number }>()
  const [position, move] = useState({ x: 0, y: 0, above: false })
  const type = useRef(''),
    delay = useRef(0),
    long = useRef(0),
    suppress = useRef(false)
  const reduced = useGlassReducedMotion()
  const context = mode === 'context',
    select = mode === 'select',
    popover = mode === 'popover'
  const role = select ? 'listbox' : popover ? 'dialog' : 'menu'
  const popup = useRef<HTMLDivElement>(null)
  const close = () => {
    show(false)
    trigger.current?.focus({ preventScroll: true })
  }
  useLayout(() => {
    if (!open) return
    const panel = popup.current!,
      host = root.current!
    const locate = () => {
      const area = host.closest('.m27g-scene')?.getBoundingClientRect()
      const viewport = host.getBoundingClientRect()
      const left = Math.max(0, area?.left ?? 0) - viewport.left + 12
      const right = Math.min(innerWidth, area?.right ?? innerWidth) - viewport.left - 12
      const bottom = Math.min(innerHeight, area?.bottom ?? innerHeight) - viewport.top - 12
      const top = Math.max(0, area?.top ?? 0) - viewport.top + 12
      const y = anchor?.y ?? viewport.height
      const above = y + panel.offsetHeight + 10 > bottom && y - top > bottom - y
      const x = (anchor?.x ?? viewport.width / 2) - (context ? 10 : panel.offsetWidth / 2)
      move({
        x: Math.max(left, Math.min(x, right - panel.offsetWidth)),
        y: Math.max(
          top,
          Math.min(
            above ? (anchor?.y ?? 0) - panel.offsetHeight - 10 : y + 10,
            bottom - panel.offsetHeight,
          ),
        ),
        above,
      })
    }
    locate()
    const watch = new ResizeObserver(locate)
    watch.observe(panel)
    const outside = (e: Event) => {
      if (!host.contains(e.target as Node)) show(false)
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('focusin', outside)
    window.addEventListener('resize', locate)
    const frame = requestAnimationFrame(() => {
      const focus =
        panel.querySelector<HTMLElement>('[aria-selected="true"]:not(:disabled),[autofocus]') ??
        panel.querySelector<HTMLElement>('button:not(:disabled),input:not(:disabled),[tabindex="0"]') ??
        panel
      focus.focus({ preventScroll: true })
    })
    return () => {
      watch.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('focusin', outside)
      window.removeEventListener('resize', locate)
    }
  }, [open, anchor])
  useEffect(
    () => () => {
      window.clearTimeout(long.current)
      window.clearTimeout(delay.current)
    },
    [],
  )
  function keys(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      e.stopPropagation()
      e.preventDefault()
      close()
      return
    }
    if (!open || popover) return
    const rows = Array.from(popup.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
    if (!rows.length) return
    const index = rows.indexOf(document.activeElement as HTMLButtonElement)
    let next = -1
    if (e.key === 'ArrowDown') next = (index + 1) % rows.length
    else if (e.key === 'ArrowUp') next = (index + rows.length - 1) % rows.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = rows.length - 1
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) {
      type.current += e.key.toLowerCase()
      window.clearTimeout(delay.current)
      delay.current = window.setTimeout(() => {
        type.current = ''
      }, 500)
      next = rows.findIndex((row) => row.textContent?.trim().toLowerCase().startsWith(type.current))
    }
    if (next >= 0) {
      e.preventDefault()
      rows[next].focus()
    }
  }
  function at(clientX: number, clientY: number) {
    const r = root.current!.getBoundingClientRect()
    place(clientX || clientY ? { x: clientX - r.left, y: clientY - r.top } : undefined)
    show(true)
  }
  const start = useRef([0, 0])
  return (
    <div ref={root} className="m27g-anchor" onKeyDown={keys}>
      <GlassButton
        ref={trigger}
        disabled={props.disabled}
        aria-label={props.label}
        aria-expanded={open}
        aria-haspopup={role}
        aria-controls={open ? id : undefined}
        onContextMenu={(e) => {
          if (context) {
            e.preventDefault()
            at(e.clientX, e.clientY)
          }
        }}
        onPointerDown={(e) => {
          suppress.current = false
          if (!context || e.pointerType === 'mouse') return
          const { clientX: x, clientY: y } = e
          start.current = [x, y]
          long.current = window.setTimeout(() => {
            suppress.current = true
            at(x, y)
          }, 480)
        }}
        onPointerMove={(e) => {
          if (Math.hypot(e.clientX - start.current[0], e.clientY - start.current[1]) > 9)
            window.clearTimeout(long.current)
        }}
        onPointerUp={() => window.clearTimeout(long.current)}
        onPointerCancel={() => window.clearTimeout(long.current)}
        onKeyDown={(e) => {
          if (['ArrowDown', 'ContextMenu'].includes(e.key) || (e.key === 'F10' && e.shiftKey)) {
            e.preventDefault()
            place(undefined)
            show(true)
          }
        }}
        onClick={(e) => {
          if (e.detail && suppress.current) return
          place(undefined)
          show(!open)
        }}
      >
        {props.trigger ?? props.label}
        {select && <span aria-hidden>⌄</span>}
      </GlassButton>
      <MotionSurface
        kind={popover ? 'popover' : 'menu'}
        open={open}
        reducedMotion={reduced}
        origin={position.above ? 'bottom center' : 'top center'}
        className="m27g-popup"
        style={{ left: position.x, top: position.y }}
      >
        <GlassSurface
          floating
          ref={popup}
          id={id}
          role={role}
          tabIndex={-1}
          aria-label={props.label}
          className={'m27g-list' + (popover ? ' m27g-popover' : '')}
        >
          {items?.map((item, i) => (
            <button
              key={i}
              type="button"
              role={select ? 'option' : 'menuitem'}
              aria-selected={select ? i === selected : undefined}
              disabled={item.disabled}
              data-danger={item.destructive}
              onClick={() => {
                close()
                item.onSelect?.()
              }}
            >
              {item.icon}
              {item.label}
              {select && selected === i && <span aria-hidden>✓</span>}
            </button>
          ))}
          {children}
        </GlassSurface>
      </MotionSurface>
    </div>
  )
}
export function GlassMenu(props: GlassMenuProps) {
  return <Popup mode="menu" {...props} />
}
export function GlassContextMenu(props: GlassMenuProps) {
  return <Popup mode="context" {...props} />
}
export function GlassPopover(props: PanelProps & { children: ReactNode }) {
  return <Popup mode="popover" {...props} />
}
export function GlassSelect({
  items,
  defaultValue,
  value,
  onValueChange,
  name,
  placeholder = 'Choose',
  ...props
}: Omit<PanelProps, 'trigger'> & {
  items: readonly GlassOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  name?: string
  placeholder?: string
}) {
  const [local, set] = useState(defaultValue)
  const selected = items.findIndex((item) => item.value === (value ?? local))
  return (
    <>
      <Popup
        mode="select"
        {...props}
        trigger={items[selected]?.label ?? placeholder}
        selected={selected}
        items={items.map((item) => ({
          ...item,
          onSelect: () => {
            if (value === undefined) set(item.value)
            if (item !== items[selected]) onValueChange?.(item.value)
          },
        }))}
      />
      {name && (
        <input
          type="hidden"
          disabled={props.disabled}
          name={name}
          value={items[selected]?.value ?? ''}
        />
      )}
    </>
  )
}
export type GlassDialogProps = PanelProps & { children?: ReactNode; actions: readonly GlassAction[] }
function Modal({ sheet, ...props }: GlassDialogProps & { sheet: boolean }) {
  const [open, show] = usePanel(props)
  return (
    <>
      {(props.trigger != null || props.open === undefined) && (
        <GlassButton disabled={props.disabled} onClick={() => show(true)} aria-haspopup="dialog">
          {props.trigger ?? props.label}
        </GlassButton>
      )}
      <MotionDialog
        kind={sheet ? 'sheet' : 'alert'}
        label={props.label}
        open={open}
        onDismiss={() => show(false)}
        reducedMotion={useGlassReducedMotion()}
        className={'m27g-dialog' + (sheet ? ' m27g-sheet' : '')}
      >
        <GlassSurface floating radius={30}>
          <strong>{props.label}</strong>
          {props.children && <div className="m27g-description">{props.children}</div>}
          <div className="m27g-actions">
            {props.actions.map((action, i) => (
              <button
                key={i}
                type="button"
                disabled={action.disabled}
                data-danger={action.destructive}
                onClick={() => {
                  show(false)
                  action.onSelect?.()
                }}
              >
                {action.icon}
                {action.label}
              </button>
            ))}
          </div>
        </GlassSurface>
      </MotionDialog>
    </>
  )
}
export function GlassDialog(props: GlassDialogProps) {
  return <Modal sheet={false} {...props} />
}
export function GlassActionSheet(props: GlassDialogProps) {
  return <Modal sheet {...props} />
}
