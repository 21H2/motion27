import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Download,
  Monitor,
  Laptop,
  Image as ImageIcon,
  X,
  Heart,
} from 'lucide-react'
import { ExpandButton, type Device } from '../src'
import { cover, landscape, works } from './landscape'
import type { usePlayer } from './usePlayer'
import './gallery.css'

const sizes = [
  { name: 'HD', width: 1280, Icon: ImageIcon },
  { name: 'Full HD', width: 1920, Icon: Laptop },
  { name: '4K', width: 3840, Icon: Monitor },
]
export function DownloadPreview({
  player,
  device,
  edgePull,
  reduced,
}: {
  player: ReturnType<typeof usePlayer>
  device: Device
  edgePull: number
  reduced: boolean
}) {
  const [index, show] = useState(0)
  const [likes, like] = useState<number[]>([])
  const [size, select] = useState(2)
  const [busy, wait] = useState(false)
  const liked = likes.includes(index)
  const title = works[index]
  const change = (step: number) => show((index + step + works.length) % works.length)
  function download() {
    wait(true)
    const { width } = sizes[size]
    requestAnimationFrame(() =>
      setTimeout(() => {
        landscape(index, width).toBlob((blob) => {
          wait(false)
          if (!blob) return
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = title.toLowerCase().replace(' ', '-') + '-' + width + '.png'
          link.click()
          setTimeout(() => URL.revokeObjectURL(url), 30000)
        })
      }, 0),
    )
  }
  return (
    <div className="component-preview gallery-preview">
      <div
        className={'example-stage gallery-stage ' + (device === 'iphone' ? 'compact' : 'wide')}
        data-stage
      >
        <div className="example-workspace artwork-card">
          <div className="gallery-art">
            <img src={cover(index)} alt={title + ' mountain landscape'} draggable={false} />
            <div className="gallery-counter" aria-label={`Wallpaper ${index + 1} of 3`}>
              <span>0{index + 1}</span>
              <i />
              03
            </div>
            <button
              aria-label="Favorite wallpaper"
              className="favorite"
              aria-pressed={liked}
              onClick={() => like(liked ? likes.filter((n) => n !== index) : [...likes, index])}
            >
              <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
            </button>
            <div className="gallery-nav">
              <button aria-label="Previous wallpaper" onClick={() => change(-1)}>
                <ChevronLeft size={18} />
              </button>
              <button aria-label="Next wallpaper" onClick={() => change(1)}>
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
          <div className="gallery-detail">
            <div aria-live="polite">
              <h2>{title}</h2>
              <p>
                4K wallpaper <span>·</span> PNG
              </p>
            </div>
            <ExpandButton
              contained
              label="Download wallpaper"
              trigger={
                <>
                  <Download size={17} />
                  Download
                </>
              }
              open={player.active}
              progress={player.position}
              reducedMotion={reduced}
              edgePull={edgePull}
              onOpenChange={player.go}
              className="download-picker"
            >
              {({ close }) => (
                <>
                  <div className="picker-heading">
                    <h3>Download {title}</h3>
                    <button aria-label="Close download" onClick={close}>
                      <X size={17} />
                    </button>
                  </div>
                  <div className="size-options" role="group" aria-label="Resolution">
                    {sizes.map(({ name, width, Icon }, i) => (
                      <button key={width} aria-pressed={size === i} onClick={() => select(i)}>
                        <Icon size={18} />
                        <b>{name}</b>
                        <span>
                          {width} × {(width * 9) / 16}
                        </span>
                        <Check size={16} />
                      </button>
                    ))}
                  </div>
                  <button className="save-file" onClick={download} disabled={busy}>
                    <Download size={16} />
                    {busy ? 'Preparing PNG…' : 'Save PNG'}
                  </button>
                </>
              )}
            </ExpandButton>
          </div>
        </div>
      </div>
    </div>
  )
}
