// Draws the app icons. Run: node scripts/make-icons.mjs (needs Playwright, dev only).
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

const petal = (L, w) => `M0 0 C${-w * L} ${-0.2 * L} ${-0.8 * w * L} ${-L} 0 ${-L} C${0.8 * w * L} ${-L} ${w * L} ${-0.2 * L} 0 0Z`
const layer = (n, len, w, rot, fill) =>
  Array.from({ length: n }, (_, i) =>
    `<path d="${petal(len, w)}" transform="rotate(${rot + (i * 360) / n})" fill="${fill}" stroke="#5E0D24" stroke-opacity=".5" stroke-width=".8"/>`).join('')
const rose = layer(7, 34, 0.62, 35, '#F06A8C') + layer(5, 25, 0.66, 61, '#D8365E') + layer(4, 14, 0.75, 0, '#A81F44') + '<circle r="3.5" fill="#5E0D24"/>'
const svg = (pad) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100"><rect x="-50" y="-50" width="100" height="100" fill="#7A1230"/><g transform="scale(${pad})">${rose}</g></svg>`

writeFileSync('public/favicon.svg', svg(1.25))
const b = await chromium.launch()
const p = await b.newPage()
for (const [name, size, pad] of [['icon-192.png', 192, 1.25], ['icon-512.png', 512, 1.25], ['icon-maskable-512.png', 512, 0.95], ['apple-touch-icon.png', 180, 1.15]]) {
  await p.setViewportSize({ width: size, height: size })
  await p.setContent(`<style>body{margin:0}</style>${svg(pad).replace('<svg ', `<svg width="${size}" height="${size}" `)}`)
  await p.screenshot({ path: `public/${name}` })
}
await b.close()
