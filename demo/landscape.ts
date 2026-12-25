// Deterministic artwork for the gallery and its downloads. Render the same
// landscape at each requested resolution, independent of the preview's size.
const skies = [
  ['#412e8a', '#9569d6', '#ed98bb', '#ffbb8c', '#ffdf9e', '#fffad9', '#c86a96', '#5e418f', '#170f32'],
  ['#0d254c', '#11648b', '#43acae', '#b0e4c7', '#ffe0ac', '#fffddd', '#528997', '#265874', '#091933'],
  ['#923f50', '#df7062', '#ffab73', '#ffce92', '#fff1c0', '#fffbdc', '#de8456', '#973953', '#241833'],
]
export const works = ['Afterglow', 'Blue hour', 'Solstice']
export function landscape(index: number, width: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round((width * 9) / 16)
  const ctx = canvas.getContext('2d')!
  const h = canvas.height
  ctx.scale(width / 1600, h / 900)
  let seed = 319 + 911 * index
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const colors = skies[index],
    horizon = 631
  const sun = [1010, 602, 874][index]
  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  ;[0, 0.33, 0.61, 0.83, 1].forEach((p, i) => sky.addColorStop(p, colors[i]))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1600, 900)
  const halo = ctx.createRadialGradient(sun, 453, 64, sun, 453, 592)
  halo.addColorStop(0, '#ffebacbb')
  halo.addColorStop(0.47, '#ffb39557')
  halo.addColorStop(1, '#f6a1c000')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, 1600, 900)
  for (let i = 0; i < 245; i++) {
    const y = rand() * 330
    ctx.fillStyle = 'rgba(255,255,255,' + rand() * (1 - y / 355) + ')'
    ctx.beginPath()
    ctx.arc(rand() * 1600, y, 0.3 + rand() * 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = colors[5]
  ctx.beginPath()
  ctx.arc(sun, 445, 97, 0, Math.PI * 2)
  ctx.fill()
  for (let i = 0; i < 46; i++) {
    const x = rand() * 1850 - 150,
      y = rand() * 275 + 226
    for (let j = 0; j < 9; j++) {
      ctx.fillStyle = '#fff1c511'
      ctx.beginPath()
      ctx.ellipse(
        x + rand() * 156,
        y + rand() * 17,
        12 + rand() * 141,
        1 + rand() * 3,
        -0.051,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
  }
  const water = ctx.createLinearGradient(0, horizon, 0, 915)
  water.addColorStop(0, colors[3])
  water.addColorStop(0.6, colors[2])
  water.addColorStop(1, colors[1])
  ctx.fillStyle = water
  ctx.fillRect(0, horizon, 1600, 300)
  for (let i = 0; i < 4800; i++) {
    const t = rand(),
      x = rand() * 1600
    ctx.fillStyle = rand() > 0.5 ? '#ffffff24' : '#351e5b26'
    ctx.fillRect(x, horizon + t * 271, rand() * (10 + t * 63), 0.5 + rand() * 2)
    if (i < 680) {
      ctx.fillStyle = colors[5] + '88'
      ctx.fillRect(
        sun + (rand() - 0.5) * (rand() * 450 + 26) - 16,
        horizon + t * 269,
        rand() * (20 + t * 37),
        0.3 + rand() * 2,
      )
    }
  }
  const ridge = (
    knots: number[],
    jitter: number,
    waterline: number,
    top: string,
    bottom: string,
    trees = 0,
  ) => {
    const samples: number[] = []
    function split(a: number, b: number, d: number, n: number) {
      if (!n) {
        samples.push(a)
        return
      }
      const mid = (a + b) / 2 + (rand() - 0.5) * d
      split(a, mid, d * 0.62, n - 1)
      split(mid, b, d * 0.62, n - 1)
    }
    for (let i = 1; i < knots.length; i++) split(knots[i - 1], knots[i], jitter, 8)
    const fill = ctx.createLinearGradient(0, Math.min(...knots), 0, waterline)
    fill.addColorStop(0, top)
    fill.addColorStop(1, bottom)
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.moveTo(0, waterline)
    for (let i = 0; i < samples.length; i++) {
      const x = (1600 * i) / (samples.length - 1),
        y = Math.min(waterline, samples[i])
      ctx.lineTo(x, y)
      if (trees && y < waterline - 8 && rand() < 0.24) {
        const ht = trees * (0.11 + rand() ** 3)
        for (let j = 0; j < 6; j++) {
          const size = ht * (6 - j) * 0.019
          ctx.lineTo(x - size, y - ht * (j / 6))
          ctx.lineTo(x, y - ht * ((j + 2) / 7))
          ctx.lineTo(x + size, y - ht * (j / 6))
        }
        ctx.lineTo(x, y)
      }
    }
    ctx.lineTo(1600, waterline)
    ctx.fill()
  }
  const [, , , , , , far, mid, dark] = colors
  const slopes = (a: number[]) => (index === 1 ? a.reverse() : a)
  ridge(
    slopes([411, 456, 353, 436, 391, 518, 472, 425, 514, 556, 518, 528, 481, 450, 386, 446, 347]),
    49,
    horizon,
    far + 'a6',
    colors[3],
  )
  ridge(
    slopes([327, 369, 430, 478, 431, 537, 515, 574, 542, 588, 565, 575, 522, 466, 513, 401, 390]),
    48,
    horizon,
    mid + 'bc',
    far + 'aa',
  )
  ridge(
    slopes([367, 454, 491, 539, 552, 586, 594, 633, 641, 661, 610, 591, 578, 551, 499, 435, 422]),
    24,
    645,
    mid,
    far,
    9,
  )
  ridge(
    slopes([502, 540, 582, 597, 639, 652, 662, 682, 749, 760, 664, 648, 626, 600, 580, 549, 508]),
    15,
    673,
    dark,
    mid,
    14,
  )
  ridge(
    slopes([553, 601, 636, 677, 687, 707, 731, 750, 810, 881, 790, 746, 694, 687, 658, 617, 583]),
    21,
    737,
    dark,
    dark + 'ec',
    38,
  )
  ridge(
    slopes([645, 693, 727, 769, 823, 836, 870, 902, 921, 1006, 1032, 956, 886, 819, 790, 758, 702]),
    29,
    922,
    dark,
    '#090a19',
    81,
  )
  const image = ctx.getImageData(0, 0, width, h)
  const pixels = image.data
  for (let i = 0; i < pixels.length; i += 4) {
    const grain = (rand() + rand() - 1) * 14
    pixels[i] += grain
    pixels[i + 1] += grain
    pixels[i + 2] += grain
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}
const images: string[] = []
const ssrCover =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='
export function cover(index: number) {
  if (typeof document === 'undefined') return ssrCover
  return (images[index] ??= landscape(index, 1280).toDataURL('image/jpeg', 0.94))
}
