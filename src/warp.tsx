import { useId, useMemo, type ReactNode } from 'react'
import { clamp } from './spring.js'

// Inverse UV lookup. The taper eases at both ends of the pull,
// leaving the lip and the toe round. Displace the whole painted subtree,
// including text, masks and the icon. No DOM screenshot or copied layers.
export function warpField(u: number, v: number, anchor: number, up: boolean) {
  const t = up ? 1 - v : v
  // The recording holds the far quarter almost full width. Accumulate
  // the offset below the shoulder and round off again at the narrow end.
  const neck = clamp((t - 0.18) / 0.82)
  const f = neck * neck * (3 - 2 * neck) * (0.69 + 0.21 * neck) + t * 0.1
  // A quantized vertical gradient can duplicate or skip a row of text.
  // Height is integrated by the springs, so use one uniform Y lookup.
  return [(u - anchor) * f, 0]
}
const textures = new Map<string, string>()
function mapFor(anchor: number, up: boolean) {
  const key = anchor.toFixed(4) + (up ? 'u' : 'd')
  const ready = textures.get(key)
  if (ready) return ready
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  const w = 128,
    h = 192
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const map = ctx.createImageData(w, h)
  for (let j = 0; j < h; j++) {
    // The horizontal displacement is linear within a row.
    const slope = warpField(1, (j + 0.5) / h, 0, up)[0]
    for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) / w - anchor) * slope
      const k = (j * w + i) * 4
      map.data[k] = 127.5 + x * 127
      map.data[k + 1] = 128
      map.data[k + 3] = 255
    }
  }
  ctx.putImageData(map, 0, 0)
  const texture = canvas.toDataURL()
  if (textures.size >= 32) textures.delete(textures.keys().next().value!)
  textures.set(key, texture)
  return texture
}

// Evaluate the inverse of the horizontal texture lookup at the clip edge.
// Clipping after displacement preserves subpixel coverage on the sides.
export function warpOutline(
  w: number,
  h: number,
  radius: number,
  anchor: number,
  lean: number,
  scaleX = 1,
  scaleY = 1,
  offsetX = 0,
  offsetY = 0,
) {
  const r = Math.min(radius, w / 2, h / 2)
  const k = Math.abs(lean) / (1 - Math.abs(lean))
  const path: string[] = []
  const point = (x: number, y: number) => {
    const bend = warpField(1, y / h, 0, lean > 0)[0]
    const dx = anchor * w + (x - anchor * w) / (1 + k * bend)
    path.push(
      (path.length ? 'L' : 'M') +
        (offsetX + dx * scaleX).toFixed(2) +
        ' ' +
        (offsetY + y * scaleY).toFixed(2),
    )
  }
  // Superelliptical corners, with samples spaced by angle to avoid
  // discontinuous slopes at the junction with the long edges.
  const corner = (cx: number, cy: number, q: number) => {
    for (let i = 0; i <= 14; i++) {
      const a = ((q + i / 14) * Math.PI) / 2
      const power = (u: number) => Math.sign(u) * Math.abs(u) ** 0.82
      point(cx + r * power(Math.cos(a)), cy + r * power(Math.sin(a)))
    }
  }
  corner(w - r, r, -1)
  for (let i = 1; i < 16; i++) point(w, r + ((h - 2 * r) * i) / 16)
  corner(w - r, h - r, 0)
  corner(r, h - r, 1)
  for (let i = 1; i < 16; i++) point(0, h - r - ((h - 2 * r) * i) / 16)
  corner(r, r, 2)
  return path.join('') + 'Z'
}

type WarpProps = {
  radius: number
  anchor: number
  lean: number
  x: number
  y: number
  w: number
  h: number
  blurX: number
  blurY: number
  children: ReactNode
  /** The unanimated layout size. The visual box is transformed from this size. */
  layout?: { width: number; height: number }
  interactive?: boolean
}
export function Warp({
  radius,
  anchor,
  lean,
  x,
  y,
  w,
  h,
  blurX,
  blurY,
  children,
  layout,
  interactive,
}: WarpProps) {
  const id = 'bend' + useId().replace(/[^a-z0-9]/gi, '')
  const up = lean > 0
  const map = useMemo(() => mapFor(anchor, up), [anchor, up])
  const layoutWidth = layout?.width ?? w
  const layoutHeight = layout?.height ?? h
  const sx = w / layoutWidth,
    sy = h / layoutHeight
  const bend = Math.abs(lean)
  const scale = (2 * layoutWidth * bend) / (1 - bend)
  const blurActive = Math.max(blurX, blurY) > 0.15
  const bendActive = !!map && bend * w > (layout ? 0.75 : 0.2)
  const active = bendActive || blurActive
  // When only blur is active, skip the texture pass. The whole fixed-size
  // panel would otherwise be displaced by a nearly neutral map every frame.
  const useDisplacement = !!map && (bendActive || (!layout && active))
  const clipActive = layout ? bendActive : active
  // A normal CSS Gaussian can be composited directly when the geometry is
  // almost rectangular. The transform converts it to the visual axes.
  const cssBlur = layout && !bendActive && blurActive
  const localBlur = Math.sqrt((blurX / sx) ** 2 + (blurY / sy) ** 2) / Math.SQRT2
  return (
    <>
      <svg width="0" height="0" aria-hidden style={{ position: 'absolute' }}>
        <filter id={id} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
          {useDisplacement && (
            <>
              <feImage
                x="0"
                y="0"
                width={layoutWidth}
                height={layoutHeight}
                href={map}
                result="field"
                preserveAspectRatio="none"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="field"
                xChannelSelector="R"
                yChannelSelector="G"
                scale={scale}
              />
            </>
          )}
          {blurActive && !cssBlur && <feGaussianBlur stdDeviation={blurX / sx + ' ' + blurY / sy} />}
        </filter>
      </svg>
      <div
        className="m27-warp"
        style={{
          position: 'absolute',
          left: layout ? 0 : x,
          top: layout ? 0 : y,
          width: layoutWidth,
          height: layoutHeight,
          transformOrigin: '0 0',
          transform: layout ? `translate3d(${x}px,${y}px,0) scale(${sx},${sy})` : undefined,
          pointerEvents: interactive ? 'auto' : undefined,
          borderRadius: layout && !clipActive ? `${radius / sx}px / ${radius / sy}px` : undefined,
          overflow: layout ? 'hidden' : undefined,
          clipPath: clipActive
            ? 'path("' + warpOutline(w, h, radius, anchor, lean, 1 / sx, 1 / sy) + '")'
            : 'none',
          filter: cssBlur ? `blur(${localBlur}px)` : active ? 'url(#' + id + ')' : undefined,
          willChange: layout ? 'transform' : undefined,
        }}
      >
        {children}
      </div>
    </>
  )
}
