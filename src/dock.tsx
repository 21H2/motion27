import { useEffect, useRef, type HTMLAttributes, type RefObject } from 'react'

export type GlassDockProps = HTMLAttributes<HTMLDivElement> & {
  /** A same-origin wallpaper using object-fit: cover and centered positioning. */
  wallpaper: RefObject<HTMLImageElement | null>
  radius?: number
}

/** Sample the wallpaper once, outside the animation loop. The normal of a
 * rounded rectangle bends the backdrop most strongly at the curved rim. */
function refract(canvas: HTMLCanvasElement, image: HTMLImageElement, radius: number) {
  const box = canvas.getBoundingClientRect()
  const source = image.getBoundingClientRect()
  if (!image.naturalWidth || !box.width || !source.width) return
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.round(canvas.clientWidth * ratio)
  const h = Math.round(canvas.clientHeight * ratio)
  if (!w || !h) return
  const r = Math.min(radius * ratio, w / 2, h / 2)
  const band = Math.min(9 * ratio, r)
  const pad = Math.ceil(32 * ratio)
  const buffer = document.createElement('canvas')
  buffer.width = w + pad * 2
  buffer.height = h + pad * 2
  const ctx = buffer.getContext('2d', { willReadFrequently: true })
  const out = canvas.getContext('2d')
  if (!ctx || !out) return
  const fit = Math.max(source.width / image.naturalWidth, source.height / image.naturalHeight)
  const iw = image.naturalWidth * fit,
    ih = image.naturalHeight * fit
  const sx = w / box.width,
    sy = h / box.height
  // A low-resolution frost pass also works on Safari without a canvas filter.
  const down = document.createElement('canvas')
  const step = Math.max(1, 7 * ratio)
  down.width = Math.ceil(buffer.width / step)
  down.height = Math.ceil(buffer.height / step)
  const frost = down.getContext('2d')
  if (!frost) return
  frost.scale(down.width / buffer.width, down.height / buffer.height)
  frost.imageSmoothingQuality = 'high'
  frost.drawImage(
    image,
    pad + (source.left - box.left + (source.width - iw) / 2) * sx,
    pad + (source.top - box.top + (source.height - ih) / 2) * sy,
    iw * sx,
    ih * sy,
  )
  ctx.filter = `blur(${9 * ratio}px)`
  ctx.drawImage(down, 0, 0, buffer.width, buffer.height)
  let pixels: Uint8ClampedArray
  try {
    pixels = ctx.getImageData(0, 0, buffer.width, buffer.height).data
  } catch {
    // Cross-origin images may disallow readback. Keep the CSS glass.
    return
  }
  const frame = out.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - w / 2,
        dy = y + 0.5 - h / 2
      const ax = Math.max(0, Math.abs(dx) - w / 2 + r)
      const ay = Math.max(0, Math.abs(dy) - h / 2 + r)
      const length = Math.sqrt(ax * ax + ay * ay)
      const depth = r - length
      if (depth < 0) continue
      const edge = Math.max(0, 1 - depth / Math.max(1, band))
      const nx = (Math.sign(dx) * ax) / (length || 1),
        ny = (Math.sign(dy) * ay) / (length || 1)
      const bend = band * (1 - Math.sqrt(1 - edge * edge))
      const u = pad + Math.round(x + nx * bend - 0.018 * dx)
      const v = pad + Math.round(y + ny * bend - 0.018 * dy)
      const src = (v * buffer.width + u) * 4,
        dest = (y * w + x) * 4
      // The face lifts dark wallpaper and slightly dims bright areas.
      // At the rim only a narrow reflection catches the overhead light.
      const luminance = (pixels[src] + 2 * pixels[src + 1] + pixels[src + 2]) / 1020
      const shine = (0.24 + 0.76 * (nx * 0.53 + ny * 0.85) ** 2) * edge ** 10
      const light = 46 + shine * (84 - 66 * luminance) - edge ** 2 * 8
      for (let i = 0; i < 3; i++) frame.data[dest + i] = pixels[src + i] * 0.72 + light
      frame.data[dest + 3] = 255
    }
  }
  canvas.width = w
  canvas.height = h
  out.putImageData(frame, 0, 0)
}

export function GlassDock({
  wallpaper,
  radius = 38,
  className = '',
  style,
  children,
  ...props
}: GlassDockProps) {
  const lens = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = lens.current,
      image = wallpaper.current
    if (!canvas || !image) return
    let frame = 0
    const refresh = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => refract(canvas, image, radius))
    }
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(refresh)
    observer?.observe(canvas)
    observer?.observe(image)
    image.addEventListener('load', refresh)
    refresh()
    return () => {
      observer?.disconnect()
      image.removeEventListener('load', refresh)
      cancelAnimationFrame(frame)
    }
  }, [wallpaper, radius])
  return (
    <div {...props} className={'m27-glass-dock ' + className} style={{ borderRadius: radius, ...style }}>
      <canvas aria-hidden ref={lens} className="m27-dock-lens" />
      {children}
    </div>
  )
}
