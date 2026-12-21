import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import {
  presets,
  springFor,
  sampleSpring,
  settleTime,
  AppTransition,
  ExpandButton,
  Spotlight,
  SiriOrb,
  MotionSurface,
  MotionDialog,
  MotionSwitch,
  GlassDrop,
  SearchReveal,
  AssistantReveal,
  surfaceStyle,
} from '../dist/index.js'
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b)
test('every preset reaches its target without a numerical jump', () => {
  for (const cfg of [
    ...Object.values(presets),
    springFor('search', 'ipad'),
    { response: 380, damping: 1 },
  ]) {
    const total = settleTime(cfg)
    assert.ok(total > 0 && total < 1800)
    for (let t = total; t < total + 750; t += 7) {
      const { position, velocity } = sampleSpring(t, cfg)
      assert.ok(Math.abs(position - 1) < 0.0011 && Math.abs(velocity) < 0.026)
    }
  }
})
test('30, 60, 120 Hz and continuous sampling agree', () => {
  for (const cfg of Object.values(presets)) {
    const exact = sampleSpring(300, cfg)
    for (const hz of [30, 60, 120]) {
      let sample
      for (let i = 0; i < hz * 0.3; i++) sample = sampleSpring(1000 / hz, cfg, sample)
      near(exact.position, sample.position)
      near(exact.velocity, sample.velocity)
    }
  }
})
test('retargeting preserves momentum, including critical damping', () => {
  for (const cfg of [presets.launch, { response: 460, damping: 1 }]) {
    const sample = sampleSpring(90, cfg)
    const flipped = sampleSpring(0, cfg, sample, 0)
    near(flipped.position, sample.position)
    near(flipped.velocity, sample.velocity)
    assert.ok(sampleSpring(1, cfg, flipped, 0).position > sample.position)
    near(sampleSpring(3000, cfg, flipped, 0).position, 0)
  }
})
test('tablet and phone motion vary where expected', () => {
  assert.notDeepEqual(springFor('search', 'iphone'), springFor('search', 'ipad'))
  assert.notDeepEqual(surfaceStyle('sheet', 0.3, 'iphone'), surfaceStyle('sheet', 0.3, 'ipad'))
})
test('all components support server rendering', () => {
  const noop = () => {}
  for (const component of [
    h(AppTransition, { source: { current: null }, open: false }),
    h(ExpandButton, { trigger: 'Open', label: 'Panel' }, 'hello'),
    h(Spotlight, { value: '', onDismiss: noop, onChange: noop, open: false }),
    h(SiriOrb, { device: 'ipad', open: true }),
    h(MotionSurface, { kind: 'alert', open: true }, 'Hello'),
    h(MotionDialog, { open: false, onDismiss: noop, label: 'Confirm' }, 'Hello'),
    h(MotionSwitch, { checked: true, onChange: noop, 'aria-label': 'Toggle' }),
    h(GlassDrop, { open: true, device: 'ipad' }),
    h(SearchReveal, { open: false, value: '', onChange: noop, onDismiss: noop }),
    h(AssistantReveal, { open: true, phase: 'answer', device: 'ipad' }, 'Hello'),
  ]) {
    assert.doesNotThrow(() => renderToString(component))
  }
})

test('the lock cover starts in place and lifts with the finger', () => {
  assert.equal(surfaceStyle('unlock', 0).transform, 'translate3d(0,0%,0)')
  assert.equal(surfaceStyle('unlock', 0.4).transform, 'translate3d(0,-40%,0)')
  assert.equal(surfaceStyle('unlock', 1).opacity, 0)
})
