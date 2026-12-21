import { useRef } from 'react'
import { cover } from '../demo/landscape'
import { Layers } from 'lucide-react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { AppTransition, sampleSpring, presets, swipeSample, releaseSwipe } from '../src'
import '../src/styles.css'

function Replay({ ms, visual }: { ms: number; visual: boolean }) {
  const source = useRef<HTMLDivElement>(null)
  const caught = sampleSpring(106, presets.launch).position
  const hand = swipeSample(0.04, 0.025, 0.1, 1.8, caught)
  const { velocity, gesture } = releaseSwipe(hand)
  const grab = Math.min(1, Math.max(0, (ms + 26) / 26))
  const motion =
    ms >= 0
      ? gesture
      : grab
        ? swipeSample(0.04 * grab, 0.025 * grab, 0.1 * grab, 1.8 * grab, caught)
        : undefined
  const state =
    ms < 0 && motion
      ? { position: motion.progress, velocity: 0 }
      : ms < 0
        ? sampleSpring(Math.min(106, ms + 132), presets.launch)
        : sampleSpring(ms, presets.close, { position: hand.progress, velocity }, 0)
  const icon = (
    <div
      style={{
        display: 'grid',
        width: '100%',
        height: '100%',
        placeItems: 'center',
        color: 'white',
        background: 'linear-gradient(160deg,#ab8fff,#6343de)',
      }}
    >
      <Layers size={36} />
    </div>
  )
  return (
    <div
      style={{
        position: 'relative',
        width: 390,
        height: 845,
        overflow: 'hidden',
        background: visual ? 'url(' + cover(0) + ') 60% 50%/cover' : 'white',
      }}
    >
      {visual && (
        <div
          style={{
            position: 'absolute',
            bottom: 25,
            left: 23,
            right: 23,
            height: 85,
            background: '#fff3',
            borderRadius: 25,
          }}
        />
      )}
      <div
        ref={source}
        style={{ position: 'absolute', left: 292, top: 747, width: 63, height: 63, borderRadius: 16 }}
      />
      <AppTransition
        open={ms < 0}
        source={source}
        returning={ms >= 0}
        backdrop={visual}
        radius={55}
        progress={state.position}
        velocity={state.velocity}
        gesture={motion}
        icon={visual ? icon : undefined}
        style={{ background: 'black' }}
      >
        {visual ? (
          <div
            style={{
              height: '100%',
              background: '#101017',
              color: 'white',
              padding: '64px 21px',
              font: '16px system-ui',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ fontSize: 30, fontWeight: 600, letterSpacing: -1, marginBottom: 18 }}>
              Field notes
            </div>
            <img
              style={{ width: '100%', height: 230, objectFit: 'cover', borderRadius: 18 }}
              src={cover(0)}
            />
            {['Afterglow', 'Blue hour', 'Solstice', 'Lookbook', 'Visual index'].map((title, i) => (
              <div
                key={title}
                style={{
                  display: 'flex',
                  gap: 16,
                  padding: '13px 0',
                  alignItems: 'center',
                  borderBottom: '1px solid #fff2',
                }}
              >
                <img
                  style={{ width: 66, height: 54, borderRadius: 9, objectFit: 'cover' }}
                  src={cover(i % 3)}
                />
                <span>{title}</span>
                <span style={{ marginLeft: 'auto', color: '#fff9' }}>0{i + 1}</span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ height: '100%', background: 'black' }} />
        )}
      </AppTransition>
    </div>
  )
}
const root = createRoot(document.getElementById('root')!)
Object.assign(window, {
  renderAt: (ms: number, visual = false) =>
    flushSync(() => root.render(<Replay ms={ms} visual={visual} />)),
})
