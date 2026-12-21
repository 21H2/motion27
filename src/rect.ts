export type Rect = { x: number; y: number; width: number; height: number }

// A source in the bottom band of a portrait destination is a Dock icon.
export function isDockSource(source: Rect, destination: Rect) {
  return (
    destination.height > destination.width &&
    (source.y + source.height / 2 - destination.y) / destination.height > 0.85
  )
}
