import { useEffect, useId, useState, type ReactNode } from 'react'

const displacementMaps = new Map<boolean, string>()
export function RefractionLens({ children, diameter }: { children?: ReactNode; diameter?: number }) {
  const id = 'lens' + useId().replace(/[^a-z0-9]/gi, '')
  const tablet = diameter != null
  const [map, set] = useState('')
  useEffect(() => {
    const displacementMap = displacementMaps.get(tablet)
    if (displacementMap) {
      set(displacementMap)
      return
    }
    const canvas = document.createElement('canvas')
    const size = tablet ? 256 : 128
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = ctx.createImageData(size, size)
    for (let i = 0; i < size * size; i++) {
      const x = (((i % size) + 0.5) * 2) / size - 1,
        y = ((Math.floor(i / size) + 0.5) * 2) / size - 1
      const r = Math.min(1, Math.hypot(x, y)),
        bend = tablet ? -0.025 + 1.53 * r ** 12 : -0.04 + 1.16 * r ** 9
      img.data.set(
        [128 - x * bend * 127, 128 - y * bend * 127 - (tablet ? 23 : 25) * r ** 3, 128, 255],
        i * 4,
      )
    }
    ctx.putImageData(img, 0, 0)
    const url = canvas.toDataURL()
    displacementMaps.set(tablet, url)
    set(url)
  }, [tablet])
  if (!map)
    return <div className="m27-lens" aria-hidden style={{ backdropFilter: 'blur(8px) saturate(1.4)' }} />
  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
        <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feImage href={map} preserveAspectRatio="none" result="map" width="100%" height="100%" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="map"
            scale={diameter ? diameter * 0.5 : 46}
            xChannelSelector="R"
            yChannelSelector="G"
          />
          {tablet && <feGaussianBlur stdDeviation=".29" />}
        </filter>
      </svg>
      <div
        className="m27-lens"
        aria-hidden
        ref={(el) => {
          if (el) el.inert = true
        }}
        style={
          children
            ? { filter: 'url(#' + id + ')', overflow: 'hidden' }
            : { backdropFilter: 'url(#' + id + ') blur(.6px)' }
        }
      >
        {children}
      </div>
    </>
  )
}
