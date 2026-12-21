import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import * as m from '../dist/index.js'
test('glass API renders without window, worker or GPU', () => {
  const items = [
    { value: 'photos', label: 'Photos' },
    { value: 'files', label: 'Files' },
  ]
  const actions = [{ label: 'Keep' }, { label: 'Cancel' }]
  const controls = [
    h(m.GlassTabBar, { items, label: 'Pages' }),
    h(m.GlassSegmented, { items, label: 'View' }),
    h(m.GlassButton, null, 'Save'),
    h(m.GlassSlider, { label: 'Level', defaultValue: 40 }),
    h(m.GlassSwitch, { label: 'Focus', defaultChecked: true }),
    h(m.GlassPageControl, { count: 9 }),
    h(m.GlassColorPicker),
    h(m.GlassToolbar, null, h(m.GlassToolbarButton, null, 'Share')),
    h(m.GlassSearchField, { label: 'Search' }),
    h(m.GlassComposer, { label: 'Caption', onSend: () => {} }),
    h(m.GlassNotice, null, 'Saved'),
    h(m.GlassMorph, { expanded: false }, h(m.GlassButton, null, 'More')),
    h(m.GlassMenu, { items: actions, label: 'Menu' }),
    h(m.GlassContextMenu, { items: actions, label: 'Actions' }),
    h(m.GlassSelect, { label: 'Albums', items, defaultValue: 'photos', name: 'album' }),
    h(m.GlassDialog, { label: 'Save?', actions }),
    h(m.GlassActionSheet, { label: 'More', actions }),
    h(m.GlassPopover, { label: 'Details' }, 'More'),
    h(m.GlassCallout, null, 'Tip'),
  ]
  for (const c of controls) {
    const html = renderToString(h(m.GlassScene, null, c))
    assert.match(html, /m27g-scene/)
    assert.doesNotMatch(html, /NaN|Infinity|<canvas/)
  }
})
test('glass controls preserve semantic labels, selection and disabled state', () => {
  const html = renderToString(
    h(m.GlassSegmented, {
      items: [
        { value: '1', label: 'One', disabled: true },
        { value: '2', label: 'Two' },
      ],
      label: 'Filter',
    }),
  )
  assert.match(html, /aria-label="Filter"/)
  assert.match(html, /aria-checked="true".*Two/)
  assert.match(html, /disabled=""/)
})
