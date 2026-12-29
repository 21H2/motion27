import { memo, useId, type CSSProperties } from 'react'
import { CloudSun, Sun, User, Navigation, Map, Bell, ChevronRight, Cloud } from 'lucide-react'
import { mix, range, type AppMorphFrame } from '../src'
import './phoneWidget.css'

const small: AppMorphFrame = {
  width: 166,
  height: 166,
  layoutWidth: 166,
  layoutHeight: 166,
  progress: 0,
}

const Forecast = memo(function Forecast() {
  return (
    <>
      <section>
        <b>Partly cloudy skies until 11 AM.</b>
        <div className="gw-hourly">
          {['Now', '10AM', '11AM', '12PM', '1PM', '2PM'].map((time, i) => (
            <div key={time}>
              {time}
              {i < 2 ? <CloudSun size={26} /> : <Sun size={24} color="#ffdf4d" fill="#ffdf4d" />}
              <strong>{[54, 55, 56, 56, 57, 57][i]}°</strong>
            </div>
          ))}
        </div>
      </section>
      <section>
        <small>10-DAY FORECAST</small>
        {['Today', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'].map((day, i) => (
          <div className="gw-day" key={i}>
            <span>{day}</span>
            {i % 3 ? <Sun size={23} color="#ffdf4d" fill="#ffdf4d" /> : <Cloud size={23} fill="white" />}
            <span>{49 + (i % 4)}°</span>
            <i style={{ '--start': (i % 4) * 8 + '%' } as CSSProperties} />
            {57 + (i % 5)}°
          </div>
        ))}
      </section>
    </>
  )
})

const StreetMap = memo(function StreetMap() {
  const streets = useId()
  return (
    <svg aria-hidden className="gw-map" viewBox="0 0 402 874" width={402} height={874}>
      <defs>
        <pattern
          id={streets}
          width="53"
          height="34"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-10)"
        >
          <rect width="53" height="34" fill="#efeae3" />
          <path d="M0 34V0H53" stroke="white" strokeWidth="7" fill="none" />
          <path d="M27 4V29" stroke="#fff8" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="402" height="874" fill={`url(#${streets})`} />
      <path
        fill="#a7d99d"
        d="M0 105L82 91L95 170L0 188ZM22 396L128 378L143 465L36 482Z M280 336L335 326L349 392L292 401Z"
      />
      <path
        d="M350 0L339 149L360 183L343 222L356 278L250 298Q185 308 109 300L40 286L35 299L102 317Q173 328 250 321L362 300L377 368L337 388L370 536L317 560L342 680L402 686V0Z"
        fill="#95cdf8"
      />
      <path
        d="M-12 552Q65 484 73 387L56 172Q48 92 156 11M144 0L251 609M0 268L357 204M0 368L362 305"
        fill="none"
        stroke="white"
        strokeWidth="10"
      />
      <path
        d="M-12 552Q65 484 73 387L56 172Q48 92 156 11"
        fill="none"
        stroke="#ffd58b"
        strokeWidth="7"
      />
      <g className="gw-map-labels" fill="#70716d" fontFamily="system-ui" fontSize="11" fontWeight="500">
        <text x="132" y="134">
          South Beach
        </text>
        <text x="114" y="350">
          Channel St
        </text>
        <text x="146" y="453" fontSize="15">
          Mission Bay
        </text>
        <text x="275" y="179">
          Oracle Park
        </text>
      </g>
    </svg>
  )
})

export const PhoneWidget = memo(function PhoneWidget({
  name,
  frame = small,
}: {
  name: string
  frame?: AppMorphFrame
}) {
  const { width: w, height: h, layoutWidth, layoutHeight, progress: p } = frame
  // Cancel the outer window's non-uniform scaling for text and map details.
  // Each landmark moves in visible pixels, with a constant layout throughout.
  const layer = (x: number, y: number, scale = 1, opacity = 1): CSSProperties => ({
    position: 'absolute',
    left: 0,
    top: 0,
    transformOrigin: '0 0',
    transform: `translate3d(${(x * layoutWidth) / w}px,${(y * layoutHeight) / h}px,0) scale(${(scale * layoutWidth) / w},${(scale * layoutHeight) / h})`,
    opacity,
  })
  const details = range(p, 0.085, 0.48)
  const fit = w / 402
  const view = range(p, 0, 0.95)
  const label = (x: number, y: number, endY: number, scale: number): CSSProperties => ({
    ...layer(mix(x, w / 2, view), mix(y, endY, view), scale),
    whiteSpace: 'nowrap',
  })
  if (name === 'Find My') {
    const pinX = mix(w - 41, w / 2, p),
      pinY = mix(45, h * 0.32, p)
    const zoom = Math.max(w / 402, h / 874, mix(0.87, 1, p))
    const panelY = h - mix(82, 351, p)
    const panelScale = Math.max(fit, (h - panelY) / 351, 0.7)
    const titleY = panelY + mix(26, 25, p)
    return (
      <div
        className="gw-widget gw-location"
        style={{ '--labels': range(p, 0.28, 0.72) } as CSSProperties}
      >
        <div style={layer((w - 402 * zoom) * 0.5, (h - 874 * zoom) * 0.35, zoom)}>
          <StreetMap />
        </div>
        <div className="gw-map-shade" style={{ opacity: 1 - details }} />
        <div style={layer(pinX, pinY, mix(1, 1.52, p))}>
          <div className="gw-marker">
            <User fill="currentColor" size={25} />
          </div>
        </div>
        <div
          style={layer((w - 378 * panelScale) / 2, panelY, panelScale, details)}
          className="gw-location-panel"
        >
          <div>
            <Navigation size={19} fill="#007aff" /> Directions <ChevronRight size={18} />
          </div>
          <div>
            <Bell size={19} /> Notifications <ChevronRight size={18} />
          </div>
          <div>
            <Map size={19} /> Map <ChevronRight size={18} />
          </div>
        </div>
        <span style={layer(mix(13, 32, p), titleY, mix(1, 1.5, p))}>Now</span>
        <strong style={layer(mix(13, 32, p), titleY + mix(14, 23, p), mix(1, 2.15, p))}>
          Channel St
        </strong>
        <span style={layer(mix(13, 32, p), titleY + mix(32, 62, p), mix(1, 1.55, p))}>
          San Francisco, CA
        </span>
      </div>
    )
  }
  return (
    <div className="gw-widget gw-sky">
      <div style={label(14, 14, 86, mix(1, 2.04, view))}>
        <b style={{ translate: -50 * view + '% 0' }}>San Francisco</b>
      </div>
      <div style={label(12, 32, 125, mix(1, 2.25, view))}>
        <strong style={{ translate: -46 * view + '% 0' }}>54°</strong>
      </div>
      <CloudSun
        style={layer(mix(12, w / 2 - 30, view), mix(91, 184, view), 1, 1 - range(p, 0, 0.19))}
        color="white"
        size={27}
        fill="#ffe680"
      />
      <div style={label(14, 120, 233, mix(1, 1.65, view))}>
        <span style={{ translate: -50 * view + '% 0' }}>Partly Cloudy</span>
      </div>
      <div style={label(14, 136, 262, mix(1, 1.53, view))}>
        <span style={{ translate: -50 * view + '% 0' }}>H:57° L:49°</span>
      </div>
      {frame !== small && (
        <div style={layer(17 * fit, mix(169, 308, view), fit, details)} className="gw-forecast">
          <Forecast />
        </div>
      )}
    </div>
  )
})
