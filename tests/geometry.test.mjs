import test from 'node:test'
import assert from 'node:assert/strict'
import { appGeometry, appBackdrop, dropGeometry, sampleSpring, presets } from '../dist/index.js'

const icon = { x: 120, y: 747, width: 63, height: 63 }
const screen = { x: 0, y: 0, width: 390, height: 845 }
function pose(ms, opening) {
  const p = sampleSpring(ms, opening ? presets.launch : presets.close).position
  return appGeometry(icon, screen, opening ? p : 1 - p, opening)
}
test('Dock launch leads with the upper edge and hands off before full expansion', () => {
  const a = pose(50, true)
  assert.ok(Math.abs(a.y - 505) < 1 && Math.abs(a.width - 176) < 1)
  assert.ok(a.lean < -0.2 && a.content > 0.8)
  assert.equal(pose(100, true).content, 1)
  const b = pose(125, true)
  assert.ok(b.y < 161 && b.y > 116)
  assert.ok(b.width > 329 && b.width < 346)
})
test('Dock return lifts, folds and continues travelling after the icon returns', () => {
  const lift = pose(100, false),
    bend = pose(200, false),
    iconAgain = pose(250, false)
  assert.ok(lift.y + lift.height / 2 < 360 && lift.x + lift.width / 2 > 210)
  assert.ok(bend.lean < -0.2 && bend.content > 0.9)
  assert.equal(iconAgain.content, 0)
  assert.ok(iconAgain.y < 550 && pose(400, false).y > 710)
  const bg = appBackdrop(1 - sampleSpring(200, presets.close).position, false, true)
  assert.ok(bg.blur > 10 && bg.homeScale < 0.93 && bg.wallpaperScale > 1.1)
})
test('Grid taper follows icon direction, endpoints preserve source and viewport', () => {
  for (const y of [42, 390, 661, 746]) {
    const start = { ...icon, y }
    const g = appGeometry(start, screen, 0.6)
    assert.equal(Math.sign(g.lean), y < 100 ? 1 : y > 600 ? -1 : 0)
    for (const open of [false, true]) {
      for (const [p, rect] of [
        [0, start],
        [1, screen],
      ]) {
        const geom = appGeometry(start, screen, p, open)
        for (const key in rect) assert.ok(Math.abs(geom[key] - rect[key]) < 1e-6)
        assert.equal(geom.transform, 'none')
      }
    }
  }
})
test('iPad silhouette releases once and rests at the sampled diameter and gap', () => {
  let last = 0
  for (let i = 0; i <= 1000; i++) {
    const drop = dropGeometry(i / 1000)
    assert.doesNotMatch(drop.d, /NaN|Infinity|[\r\n]/)
    assert.ok(drop.bottom >= last && drop.bottom >= drop.top)
    last = drop.bottom
  }
  assert.equal(dropGeometry(0.821).top, 0)
  assert.ok(dropGeometry(0.88).top >= 5)
  assert.equal(dropGeometry(1).diameter, 90.5)
  assert.equal(dropGeometry(1).top, 27.5)
})

import {
  cornerFlight,
  warpField,
  warpOutline,
  swipeGeometry,
  releaseSwipe,
  swipeSample,
} from '../dist/index.js'
test('opposite edge leads while the lip and every texture row stay level', () => {
  for (const right of [true, false]) {
    const src = { ...icon, x: right ? 292 : 35 }
    const rect = appGeometry(src, screen, sampleSpring(50, presets.launch).position)
    const { positions } = cornerFlight(src, screen, rect, true)
    assert.ok(Math.abs(positions[0].y - 505) < 2)
    assert.ok(Math.abs(positions[2].y - 740) < 4)
    assert.ok(positions[1].x - positions[0].x > positions[2].x - positions[3].x + 20)
    assert.equal(Math.abs(cornerFlight(src, screen, rect, true, 0).lean), 0)
    for (const opening of [true, false])
      for (let i = 0; i <= 100; i++) {
        const p = i / 100
        const pose = appGeometry(src, screen, p, opening)
        const {
          positions: [a, b, c, d],
        } = cornerFlight(src, screen, pose, opening)
        assert.equal(a.y, b.y)
        assert.equal(c.y, d.y)
        assert.ok(a.y < c.y && a.x < b.x && d.x < c.x)
        for (const up of [true, false]) {
          const y = (u) => warpField(u, p, pose.anchor, up)[1]
          assert.equal(y(0), y(0.5))
          assert.equal(y(1), y(0.5))
        }
      }
  }
})
test('texture displacement curves between edges', () => {
  const left = (y) => warpField(0, y, 0.8, false)[0]
  assert.ok(Math.abs(left(0.25) - left(0.5) / 2) > 0.05)
  assert.match(warpOutline(203, 447, 44, 0.8, -0.23), /^M.+Z$/)
})
test('fast returns undershoot and recover, tiny movements cancel, and an interrupted launch stays continuous', () => {
  const gentle = swipeSample(0.002, 0, 0, 0),
    fast = swipeSample(0.08, 0.14, 0.5, 4)
  assert.equal(releaseSwipe(gentle).open, true)
  assert.equal(releaseSwipe(fast).open, false)
  assert.equal(releaseSwipe(fast, true).open, true)
  for (const s of [swipeSample(0.46, 0.18, 1.04, 4.8), swipeSample(0.05, -0.05, 0, 2, 0.65)]) {
    const r = releaseSwipe(s)
    const at = (ms) =>
      swipeGeometry(
        icon,
        screen,
        sampleSpring(ms, presets.close, { position: s.progress, velocity: r.velocity }, 0).position,
        true,
        r.gesture,
      )
    const before = swipeGeometry(icon, screen, s.progress, true, s)
    for (const k of ['x', 'y', 'width', 'height', 'lean'])
      assert.ok(Math.abs(at(0)[k] - before[k]) < 0.1)
    if (s.pull > 0.4) assert.ok(at(144).width < icon.width * 0.7)
    assert.ok(Math.abs(at(650).width - icon.width) < 0.2)
    const p = s.progress * 0.62
    const prior = swipeGeometry(icon, screen, p, true, r.gesture)
    const again = swipeGeometry(icon, screen, p, true, { ...r.gesture, reopen: p })
    for (const key of ['width', 'height', 'x', 'y']) assert.ok(Math.abs(prior[key] - again[key]) < 1e-6)
  }
})
test('catching an edge launch preserves its bottom edge and fast rebounds keep the icon visible', () => {
  const src = { ...icon, x: 292 }
  const p = sampleSpring(33, presets.launch).position
  const before = cornerFlight(src, screen, appGeometry(src, screen, p), true)
  const after = swipeGeometry(src, screen, p, true, swipeSample(0, 0, 0, 0, p))
  assert.ok(Math.abs(before.height + before.y - after.height - after.y) < 0.01)
  const swipe = swipeSample(0.46, 0.18, 1.04, 4.8)
  const { velocity, gesture } = releaseSwipe(swipe)
  for (let ms = 140; ms < 610; ms += 8) {
    const reverse = sampleSpring(ms, presets.close, { position: swipe.progress, velocity }, 0).position
    assert.equal(swipeGeometry(icon, screen, reverse, true, gesture).content, 0)
  }
})

function releaseAt(src, sample, ms) {
  const { velocity, gesture } = releaseSwipe(sample)
  const { position } = sampleSpring(ms, presets.close, { position: sample.progress, velocity }, 0)
  return swipeGeometry(src, screen, position, true, gesture)
}

test('right Dock interruption follows the measured return and mirrors to the opposite side', () => {
  const origin = sampleSpring(106, presets.launch).position
  const right = { ...icon, x: 292 },
    left = { ...icon, x: 35 }
  const flick = swipeSample(0.04, 0.025, 0.1, 1.8, origin)
  // 390 x 845 screen, time from inferred release. Skip repeated captures.
  const samples = [
    [0, 87, 207, 292, 483],
    [16.7, 104, 250, 272, 429],
    [33.3, 126, 306, 247, 367],
    [50, 148, 365, 222, 311],
    [83.3, 190, 474, 175, 226],
    [100, 206, 522, 157, 193],
    [133.3, 235, 599, 125, 145],
    [183.3, 264, 675, 94, 102],
    [250, 284, 726, 72, 73],
    [333.3, 292, 746, 63, 63],
  ]
  let error = 0
  for (const [ms, ...bounds] of samples) {
    const a = releaseAt(right, flick, ms),
      b = releaseAt(left, { ...flick, vx: -flick.vx, lateral: -flick.lateral }, ms)
    assert.ok(Math.abs(a.x + a.width + b.x - screen.width) < 1e-6)
    assert.ok(Math.abs(a.lean - b.lean) < 1e-6)
    for (const [i, key] of ['x', 'y', 'width', 'height'].entries()) {
      const delta = Math.abs(a[key] - bounds[i])
      assert.ok(delta < 10, ms + 'ms ' + key + ' error ' + delta)
      error += delta
    }
  }
  assert.ok(error / (samples.length * 4) < 3.1)
})

test('new grabs preserve a reopening or cancelled window and fast throws release the pinch', () => {
  for (const origin of [0.1, 0.25, 0.45, 0.7, 0.92, 1]) {
    const s = swipeSample(0.04, 0.02, 0.25, 4.4, origin)
    const r = releaseSwipe(s)
    const p = s.progress * 0.73
    for (const previous of [{ ...r.gesture, reopen: p }, releaseSwipe(s, true).gesture]) {
      const q = (s.progress + 1) / 2
      const before = swipeGeometry(icon, screen, q, true, previous)
      const after = swipeGeometry(icon, screen, q, true, { ...swipeSample(0, 0, 0, 0, q), previous })
      for (const key of ['x', 'y', 'width', 'height', 'lean', 'corner', 'content'])
        assert.ok(Math.abs(before[key] - after[key]) < 1e-6)
      assert.ok(before.width <= screen.width && before.height <= screen.height)
    }
    assert.ok(Math.abs(releaseAt(icon, s, 350).lean) < 0.06)
    const slow = releaseAt(icon, { ...s, vy: 1.9 }, 90)
    const fast = releaseAt(icon, s, 90)
    assert.ok(Math.abs(fast.width - slow.width) > 0.5)
  }
})

import { cornerRadius, edgeBlur } from '../dist/renderMath.js'
test('element radii resolve on each axis and moving edges blur without duplicating rows', () => {
  assert.equal(cornerRadius('25% 50%', 64, 80), 16)
  assert.equal(cornerRadius('20px', 30, 80), 15)
  assert.equal(cornerRadius('0px', 64, 64), undefined)
  assert.equal(cornerRadius('', 64, 64), undefined)
  const b = { ...screen, x: 1, height: screen.height - 7 }
  const blur = edgeBlur(screen, b, 1)
  assert.ok(blur.blurY > blur.blurX && blur.blurX > 0)
  assert.deepEqual(edgeBlur(screen, screen, 1), { blurX: 0, blurY: 0 })
  assert.deepEqual(edgeBlur(screen, b, 0), { blurX: 0, blurY: 0 })
  for (let i = 0; i <= 500; i++) assert.equal(warpField(0.23, i / 500, 0.82, true)[1], 0)
})

test('outer Dock close keeps the broad shoulder through lift and tapers past the icon handoff', () => {
  const start = { ...icon, x: 34 }
  const at = (ms) =>
    appGeometry(start, screen, 1 - sampleSpring(ms, presets.close).position, false, true)
  const a = at(50),
    b = at(135),
    c = at(220)
  assert.ok(a.width > 370 && a.height < 820)
  assert.ok(b.y > 290 && b.y < 395 && b.height < 340)
  assert.ok(c.content < 0.12 && c.width > 105 && c.lean < -0.18 && c.y > 520)
  for (let i = 0; i < 500; i++) {
    const curr = at(i),
      next = at(i + 1)
    assert.ok(next.y >= curr.y - 0.001 && next.width <= curr.width + 0.001)
    assert.ok(Math.abs(curr.lean - next.lean) < 0.025)
  }
})

test('a few pixels lift the edge continuously, distance and flick speed decide release', () => {
  const source = { ...icon, x: 292 }
  let width = screen.width
  for (const pixels of [2, 4, 8, 14, 24, 40, 60]) {
    const hand = swipeSample(pixels / screen.height, 0, 0, 0)
    const box = swipeGeometry(source, screen, hand.progress, true, hand)
    assert.ok(box.width < width && box.lean < 0)
    assert.ok(box.y + box.height < screen.height)
    width = box.width
    const release = releaseSwipe(hand)
    assert.equal(release.open, pixels < 6)
    const ret = swipeGeometry(source, screen, hand.progress, true, release.gesture)
    for (const key of ['x', 'y', 'height', 'width', 'lean']) assert.equal(ret[key], box[key])
  }
  assert.equal(releaseSwipe(swipeSample(0.012, 0, 0, 1)).open, false)
  assert.equal(releaseSwipe(swipeSample(0.003, 0, 0, 4)).open, true)
  assert.equal(releaseSwipe(swipeSample(0.11, 0, 0, 0)).open, false)
  assert.equal(releaseSwipe(swipeSample(0.11, 0, 0, -1)).open, true)
  assert.equal(releaseSwipe(swipeSample(0.08, 0, 0, 0, 0.6)).open, false)
})

test('short pulls use displayed CSS pixels across scaled phones and tablets', () => {
  for (const viewportHeight of [310, 466, 844, 1194]) {
    const released = (lift, speed = 0, origin = 1) =>
      releaseSwipe({
        ...swipeSample(lift / viewportHeight, 0, 0, speed, origin),
        viewportHeight,
      }).open
    assert.equal(released(2, 4), true)
    assert.equal(released(4, 1), false)
    assert.equal(released(5, 0, 0.5), false)
    assert.equal(released(7), false)
    assert.equal(released(8, -0.5), true)
  }
})
