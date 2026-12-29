import { createContext, useContext, type ReactNode, useEffect, useRef, useState } from 'react'
import { GlassScene, GlassSurface, GlassVolume } from '../src'
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import ridge from './media/ridge.jpg'
import valley from './media/valley.jpg'
import dawn from './media/dawn.jpg'

// Short original loops. All sound is local and starts after a user gesture.
const tracks = [
  {
    title: 'First Light',
    artist: 'Morning Studies',
    art: dawn,
    notes: [0, 7, 14, 16, 19, 16, 14, 7, 5, 12, 16, 19, 21, 19, 16, 12],
    key: 146.83,
  },
  {
    title: 'Still Water',
    artist: 'Alpine Tapes',
    art: ridge,
    notes: [0, 12, 15, 10, 7, 10, 12, 15, 3, 10, 15, 19, 17, 15, 10, 7],
    key: 164.81,
  },
  {
    title: 'Nightfall',
    artist: 'Lunar Echoes',
    art: valley,
    notes: [0, 5, 12, 17, 19, 12, 7, 5, -2, 5, 12, 14, 17, 14, 12, 5],
    key: 130.81,
  },
]
// Render the overlapping tails before the loop boundary, off the UI thread.
function synth(track: (typeof tracks)[number]) {
  const rate = 44100,
    seconds = track.notes.length / 2
  const mix = new OfflineAudioContext(2, (seconds + 3) * rate, rate)
  for (let i = -6; i < track.notes.length; i++) {
    const note = track.notes[(i + track.notes.length) % track.notes.length]
    const start = 3 + i / 2
    const t = start
    const pan = mix.createStereoPanner()
    pan.pan.value = Math.cos((i * Math.PI) / 4) * 0.36
    pan.connect(mix.destination)
    for (const [harmonic, level] of [
      [1, 0.3],
      [2.003, 0.065],
      [0.5, 0.045],
    ]) {
      const osc = mix.createOscillator(),
        envelope = mix.createGain()
      osc.frequency.value = track.key * 2 ** (note / 12) * harmonic
      envelope.gain.setValueAtTime(0, t)
      envelope.gain.linearRampToValueAtTime(level, start + 0.07)
      envelope.gain.exponentialRampToValueAtTime(0.00001, start + 3)
      osc.connect(envelope).connect(pan)
      osc.start(t)
      osc.stop(start + 3)
    }
  }
  return mix.startRendering()
}
function usePlayback(volume: number) {
  const [index, setIndex] = useState(0),
    [playing, play] = useState(false)
  const audio = useRef<AudioContext | null>(null),
    gain = useRef<GainNode | null>(null)
  const loops = useRef(new Map<number, Promise<AudioBuffer>>())
  const [error, report] = useState(false)
  const track = tracks[index]
  const next = (by: number) => setIndex((i) => (i + by + tracks.length) % tracks.length)
  const toggle = async () => {
    try {
      if (!audio.current) {
        audio.current = new AudioContext()
        gain.current = audio.current.createGain()
        gain.current.gain.value = volume * 0.55
        gain.current.connect(audio.current.destination)
      }
      if (audio.current.state === 'suspended') await audio.current.resume()
      play((v) => !v)
    } catch {
      report(true)
    }
  }
  useEffect(
    () => () => {
      void audio.current?.close()
    },
    [],
  )
  useEffect(() => {
    if (audio.current && gain.current)
      gain.current.gain.setTargetAtTime(volume * 0.55, audio.current.currentTime, 0.02)
  }, [volume])
  useEffect(() => {
    const ctx = audio.current,
      master = gain.current
    if (!playing || !ctx || !master) return
    const player = ctx.createBufferSource()
    const envelope = ctx.createGain()
    if (!loops.current.has(index)) loops.current.set(index, synth(track))
    let cancelled = false,
      started = false
    player.loopStart = 3
    player.loop = true
    envelope.gain.value = 0
    envelope.gain.setTargetAtTime(1, ctx.currentTime, 0.05)
    player.connect(envelope)
    envelope.connect(master)
    loops.current
      .get(index)!
      .then((buffer) => {
        if (cancelled) return
        player.buffer = buffer
        player.start(0, 3)
        started = true
      })
      .catch(() => {
        if (!cancelled) {
          play(false)
          report(true)
          loops.current.delete(index)
        }
      })
    return () => {
      cancelled = true
      if (!started) return
      envelope.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
      player.stop(ctx.currentTime + 0.18)
    }
  }, [playing, track, index])
  return { track, next, playing, toggle, error }
}
const AudioState = createContext<ReturnType<typeof usePlayback> | null>(null)
export function PhoneAudio({ volume, children }: { volume: number; children: ReactNode }) {
  const audio = usePlayback(volume)
  return <AudioState.Provider value={audio}>{children}</AudioState.Provider>
}
export function usePhoneAudio() {
  return useContext(AudioState)!
}
export function Listening({ volume, change }: { volume: number; change: (v: number) => void }) {
  const [mixer, show] = useState(false)
  const { track, next, playing, toggle, error } = usePhoneAudio()
  return (
    <GlassScene
      className="m-listen"
      appearance="dark"
      adaptive={false}
      tintAmount={0.17}
      onKeyDown={(e) => {
        if (e.key === 'Escape') show(false)
      }}
    >
      <GlassSurface floating className="m-player" radius={31}>
        <div className="m-tune">
          <img src={track.art} key={track.art} alt="" />
          <div aria-live="polite">
            <strong>{track.title}</strong>
            <span>{error ? 'Audio unavailable' : track.artist}</span>
          </div>
          <button aria-label="Track volume" aria-expanded={mixer} onClick={() => show(!mixer)}>
            {volume ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
        <div className="m-deck">
          <button aria-label="Previous track" onClick={() => next(-1)}>
            <SkipBack />
          </button>
          <button aria-label={playing ? 'Pause audio' : 'Play audio'} onClick={toggle}>
            {playing ? <Pause /> : <Play />}
          </button>
          <button aria-label="Next track" onClick={() => next(1)}>
            <SkipForward />
          </button>
        </div>
      </GlassSurface>
      {mixer && (
        <GlassVolume className="m-ontrack" label="Track level" value={volume} onValueChange={change} />
      )}
    </GlassScene>
  )
}
