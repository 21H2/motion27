import { useEffect, useRef, type ReactNode, type CSSProperties } from 'react'
import { clamp, useMotionState, springFor, type MotionProps } from './spring.js'
import { MotionSurface } from './transitions.js'

export type MotionDialogProps = MotionProps & {
  children: ReactNode
  onDismiss: () => void
  label: string
  kind?: 'alert' | 'sheet'
  className?: string
  style?: CSSProperties
  dismissOnBackdrop?: boolean
}

/** Uses the native modal focus trap and keeps it active until the exit settles. */
export function MotionDialog({
  children,
  onDismiss,
  label,
  kind = 'alert',
  className = '',
  style,
  dismissOnBackdrop = true,
  ...props
}: MotionDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const state = useMotionState(
    +props.open,
    { ...springFor(kind, props.device, props.open), ...props },
    props.progress,
  )
  const p = state.position
  const visible = props.open || p !== 0 || state.velocity !== 0
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (visible && !dialog.open) dialog.showModal()
    else if (!visible && dialog.open) dialog.close()
  }, [visible])
  return (
    <dialog
      ref={ref}
      className={'m27-dialog ' + className}
      aria-label={label}
      style={{ '--m27-dialog-dim': clamp(p) * 0.32, ...style } as CSSProperties}
      onCancel={(event) => {
        event.preventDefault()
        onDismiss()
      }}
      onClick={(event) => {
        if (dismissOnBackdrop && event.target === event.currentTarget) onDismiss()
      }}
    >
      <MotionSurface kind={kind} {...props} progress={p} persistent className="m27-dialog-surface">
        {children}
      </MotionSurface>
    </dialog>
  )
}
