// The pane's design kit: flat, light by default, one ember accent.
//
// Every surface is one SVG image laid in the pane's flow. An image keeps its
// own aspect, so a pill stays a pill and a circle a circle whatever size the
// app's cells are; its height follows its width. Words that change (a prompt's
// title, a theme's name) are the app's own Text laid over the image. The
// images switch to their dark versions with the app (prefers-color-scheme).
//
// Units: the kit draws in pixels at the app's usual cell, CELL_W across and
// CELL_H down, so a region n columns wide is n * CELL_W units wide.

/** Pixels in one column and one text line, as the desktop app usually draws them. */
export const CELL_W = 8.4
export const CELL_H = 22

/**
 * The desktop's real cell as its width over its line's height: 8.4 across a
 * line 18.9 tall in the app as it ships, not the 22 CELL_H lays out by. The
 * pane's probe measures the live one; this stands in until it has.
 */
export const CELL_RATIO = CELL_W / 18.9

/** The probe's picture: one unit across, this many down, drawn one column wide. */
export const PROBE_TALL = 1000
export const PROBE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="${PROBE_TALL}" viewBox="0 0 1 ${PROBE_TALL}"></svg>`

/** A cell shape the probe could have measured: narrower than its line, and not a sliver. */
export const isCellRatio = (value: unknown): value is number => typeof value === 'number' && value > 0.2 && value < 1.2

/**
 * How many lines a picture `px` units tall takes on the desktop. The pane
 * stretches every picture to its box's width (n columns, drawn n * CELL_W
 * wide), so its height follows the width: px / CELL_W columns' worth, each
 * `ratio` of a line.
 */
export const linesOf = (px: number, ratio: number): number => (px / CELL_W) * ratio

export const EMBER = '#e8632b'
export const INK = '#1b1713'
export const MUTED = '#7d7268'
/** Hover and press tints the app's own Text and Box take. */
export const EMBER_SOFT = '#e8632b38'
export const LINE = '#8c7f7438'

const SANS = `'Geist','SF Pro Text',-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif`
const DISPLAY = `'Geist','SF Pro Display',-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif`
const MONO = `'Geist Mono','SF Mono',ui-monospace,Menlo,monospace`

/** The palette, light then dark, as CSS variables every image shares. */
const BASE =
  `svg{--el:#fffcf8;--pn:#f6f0e8;--sd:#ece3d7;--tx:#1b1713;--mu:#7d7268;--ln:rgba(27,23,19,.11);--inv:#1b1713;--ivt:#ffffff;` +
  `--tint:#fbe9df;--sh:rgba(27,23,19,.16);--o:#1b1713;--cell:#f3ece3;--good:#2f6a45;--bad:#c2412d}` +
  `@media (prefers-color-scheme: dark){svg{--el:#241d18;--pn:#1d1713;--sd:#3a3128;--tx:#f3ede6;--mu:#a99d91;--ln:rgba(255,255,255,.12);` +
  `--inv:#f4ede4;--ivt:#1b1713;--tint:#3b2419;--sh:rgba(0,0,0,.45);--o:#f3ede6;--cell:#2c241e;--good:#8fdcab;--bad:#ff8a7a}}` +
  `.el{fill:var(--el)}.pn{fill:var(--pn)}.sd{fill:var(--sd)}.tx{fill:var(--tx)}.mu{fill:var(--mu)}.inv{fill:var(--inv)}` +
  `.ln{fill:none;stroke:var(--ln);stroke-width:1}.em{fill:${EMBER}}.cell{fill:var(--cell)}.tint{fill:var(--tint)}` +
  `.gi{fill:none;stroke:#fff;stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}` +
  `.gk{fill:none;stroke:var(--ivt);stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}` +
  `.gt{fill:none;stroke:var(--tx);stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}` +
  `.sans{font-family:${SANS}}.disp{font-family:${DISPLAY}}.mono{font-family:${MONO}}` +
  `@media (prefers-reduced-motion: reduce){*{animation:none!important}}`

const n = (v: number) => (Math.round(v * 100) / 100).toString()
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** A soft neutral shadow under a raised surface. */
const SHADOW =
  `<filter id="sh" x="-10%" y="-30%" width="120%" height="170%"><feDropShadow dx="0" dy="1" stdDeviation=".6" flood-color="var(--sh)" flood-opacity=".5"/>` +
  `<feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="var(--sh)" flood-opacity=".55"/></filter>`

/**
 * A whole image: drawn `w` by `hh` units, its markup eight times larger so the
 * image always fills the slot it is given; the slot caps its width.
 */
const doc = (w: number, hh: number, body: string, style = '', defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${n(w * 8)}" height="${n(hh * 8)}" viewBox="0 0 ${n(w)} ${n(hh)}">` +
  `<defs>${SHADOW}${defs}</defs><style>${BASE}${style}</style>${body}</svg>`

/** A pill (or a rounded card): its fill, its hairline, and its shadow when raised. */
const pill = (x: number, y: number, w: number, hh: number, r: number, fill: string, isRaised = true) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(hh)}" rx="${n(r)}" class="${fill}"${isRaised ? ' filter="url(#sh)"' : ''}/>` +
  `<rect x="${n(x + 0.5)}" y="${n(y + 0.5)}" width="${n(w - 1)}" height="${n(hh - 1)}" rx="${n(r - 0.5)}" class="ln"/>`

/** A 24-unit glyph from the icon set, centred on (cx, cy) at `size` units. */
const glyph = (name: GlyphName, cx: number, cy: number, size: number, cls = 'gi') => {
  const k = size / 24

  return `<g transform="translate(${n(cx - size / 2)} ${n(cy - size / 2)}) scale(${n(k)})" class="${cls}" style="stroke-width:${n(1.75 / k)}"><path d="${GLYPHS[name]}"/></g>`
}

// Icons: Tabler (MIT), drawn as strokes on a 24-unit square.
export const GLYPHS = {
  next: 'M3 5v14l8-7zm11 0v14l8-7z',
  flask: 'M9 3h6m-5 6h4m-4-6v6L6 20a.7.7 0 0 0 .5 1h11a.7.7 0 0 0 .5-1L14 9V3',
  compare: 'M4 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0m12 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M11 6h5a2 2 0 0 1 2 2v8m-4-7l-3-3l3-3m-1 15H8a2 2 0 0 1-2-2V8m4 7l3 3l-3 3',
  list: 'M13 5h8m-8 4h5m-5 6h8m-8 4h5M3 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zm0 10a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z',
  bulb: 'M3 12h1m8-9v1m8 8h1M5.6 5.6l.7.7m12.1-.7l-.7.7M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0-1 3a2 2 0 0 1-4 0a3.5 3.5 0 0 0-1-3m.7 1h4.6',
  rocket: 'M4 13a8 8 0 0 1 7 7a6 6 0 0 0 3-5a9 9 0 0 0 6-8a3 3 0 0 0-3-3a9 9 0 0 0-8 6a6 6 0 0 0-5 3M7 14a6 6 0 0 0-3 6a6 6 0 0 0 6-3m4-8a1 1 0 1 0 2 0a1 1 0 1 0-2 0',
  commit: 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0m3-9v6m0 6v6',
  pull: 'M4 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0m12 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 8v8m5-10h5a2 2 0 0 1 2 2v8m-4-7l-3-3l3-3',
  doc: 'M14 3v4a1 1 0 0 0 1 1h4M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2M9 9h1m-1 4h6m-6 4h6',
  wand: 'M6 21L21 6l-3-3L3 18zm9-15l3 3M9 3a2 2 0 0 0 2 2a2 2 0 0 0-2 2a2 2 0 0 0-2-2a2 2 0 0 0 2-2m10 10a2 2 0 0 0 2 2a2 2 0 0 0-2 2a2 2 0 0 0-2-2a2 2 0 0 0 2-2',
  box: 'm12 3l8 4.5v9L12 21l-8-4.5v-9zm0 9l8-4.5M12 12v9m0-9L4 7.5m12-2.25l-8 4.5',
  code: 'M8 4H5v16h3m8-16h3v16h-3',
  sparkle: 'M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2-2a2 2 0 0 1-2-2a2 2 0 0 1-2 2m0-12a2 2 0 0 1 2 2a2 2 0 0 1 2-2a2 2 0 0 1-2-2a2 2 0 0 1-2 2M9 18a6 6 0 0 1 6-6a6 6 0 0 1-6-6a6 6 0 0 1-6 6a6 6 0 0 1 6 6',
  arrow: 'M17 7L7 17M8 7h9v9',
  pencil: 'M4 20h4L18.5 9.5a2.828 2.828 0 1 0-4-4L4 16zm9.5-13.5l4 4',
  plus: 'M12 5v14m-7-7h14',
  power: 'M7 6a7.75 7.75 0 1 0 10 0m-5-2v8',
  chevron: 'm6 9l6 6l6-6',
  swap: 'M7 10h14l-4-4m0 8H3l4 4',
  check: 'm5 12l5 5L20 7',
  restart: 'M20 11A8.1 8.1 0 0 0 4.5 9M4 5v4h4m-4 4a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4',
  erase: 'M20 6a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5-5a1.5 1.5 0 0 1 0-2l5-5zm-6 4l4 4m0-4l-4 4',
} as const
export type GlyphName = keyof typeof GLYPHS

/** A prompt's icon, picked from the words of its title. */
export const iconFor = (title: string): GlyphName => {
  const t = title.toLowerCase()
  const rules: [RegExp, GlyphName][] = [
    [/continu|next|go on|keep going|resume/, 'next'],
    [/test|spec|check/, 'flask'],
    [/diff|review|compare/, 'compare'],
    [/summar|progress|status|recap|plan|list/, 'list'],
    [/explain|simpl|why|teach|learn/, 'bulb'],
    [/ship|deploy|release|launch/, 'rocket'],
    [/commit/, 'commit'],
    [/\bpr\b|pull|push|merge/, 'pull'],
    [/doc|readme|write|note/, 'doc'],
    [/fix|refactor|clean|improve|polish|tidy/, 'wand'],
    [/build|install|package|depend/, 'box'],
    [/code|implement|function|type/, 'code'],
  ]

  return rules.find(([re]) => re.test(t))?.[1] ?? 'sparkle'
}

// ── Prompt chip ────────────────────────────────────────────────────────────

/** A chip's image: 40 units tall, a pill 36 tall inside it, with room for its shadow. */
export const CHIP_H = 42
const CHIP_P = 36
const CHIP_Y = 1.5
const SIDE = 1.5
/** Columns a chip's words start and end in from its edges, clear of its two circles. */
export const CHIP_TEXT_LEFT = 5
export const CHIP_TEXT_RIGHT = 5

export type ChipState = 'rest' | 'sent' | 'edit'

const buildChip = (columns: number, icon: GlyphName, state: ChipState): string => {
  const w = columns * CELL_W
  const r = CHIP_P / 2
  const cy = CHIP_Y + r
  const d = 26
  const leftX = SIDE + r
  const rightX = w - SIDE - r
  const isSent = state === 'sent'
  const body = isSent
    ? `<rect x="${n(SIDE)}" y="${n(CHIP_Y)}" width="${n(w - 2 * SIDE)}" height="${CHIP_P}" rx="${n(r)}" class="em" filter="url(#sh)"/>`
    : pill(SIDE, CHIP_Y, w - 2 * SIDE, CHIP_P, r, 'el')
  const icon0 = isSent
    ? `<circle cx="${n(leftX)}" cy="${n(cy)}" r="${d / 2}" fill="#fff" fill-opacity=".24"/>`
    : `<circle cx="${n(leftX)}" cy="${n(cy)}" r="${d / 2}" class="em"/>`
  const go =
    state === 'edit'
      ? `<circle cx="${n(rightX)}" cy="${n(cy)}" r="${d / 2}" class="sd"/>${glyph('pencil', rightX, cy, 13, 'gt')}`
      : isSent
        ? `<circle cx="${n(rightX)}" cy="${n(cy)}" r="${d / 2}" fill="#fff"/>${glyph('check', rightX, cy, 13, 'gt')}`
        : `<circle cx="${n(rightX)}" cy="${n(cy)}" r="${d / 2}" class="inv"/>${glyph('arrow', rightX, cy, 12, 'gk')}`

  return doc(
    w,
    CHIP_H,
    body + icon0 + glyph(icon, leftX, cy, 14) + go,
    isSent ? '.gt{stroke:#1b1713}' : '',
  )
}

// ── Small pills: the header's theme and Off, the New prompt and Edit row ──

export const PILL_H = 32
const PILL_P = 28
/** Columns a small pill's words start in, clear of its icon. */
export const PILL_TEXT_LEFT = 3.5

export type PillSpec = {
  columns: number
  icon: GlyphName | null
  /** A theme's logo, as SVG markup, in place of the icon. */
  logo?: string
  /** A chevron at the right end. */
  hasChevron?: boolean
  isSolid?: boolean
  isDashed?: boolean
}

/** A logo badge's own markup, nested at (x, y), `size` units square. */
const nest = (markup: string, x: number, y: number, size: number) => {
  const view = /viewBox="([^"]+)"/.exec(markup)?.[1] ?? '0 0 96 96'
  const inner = markup.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')

  return `<svg x="${n(x)}" y="${n(y)}" width="${n(size)}" height="${n(size)}" viewBox="${view}">${inner}</svg>`
}

const buildPill = (p: PillSpec): string => {
  const w = p.columns * CELL_W
  const r = PILL_P / 2
  const cy = 1 + r
  const body = p.isSolid
    ? `<rect x="${SIDE}" y="1" width="${n(w - 2 * SIDE)}" height="${PILL_P}" rx="${r}" class="em" filter="url(#sh)"/>`
    : p.isDashed
      ? `<rect x="${n(SIDE + 0.5)}" y="1.5" width="${n(w - 2 * SIDE - 1)}" height="${PILL_P - 1}" rx="${r - 0.5}" fill="none" stroke="var(--mu)" stroke-opacity=".55" stroke-dasharray="3 3"/>`
      : pill(SIDE, 1, w - 2 * SIDE, PILL_P, r, 'el')
  const lead =
    p.logo !== undefined
      ? nest(p.logo, SIDE + 4, cy - 10, 20)
      : p.icon !== null
        ? glyph(p.icon, SIDE + 15, cy, 13, p.isSolid ? 'gi' : 'gt')
        : ''
  const tail = p.hasChevron ? glyph('chevron', w - SIDE - 13, cy, 12, 'gt') : ''

  return doc(w, PILL_H, body + lead + tail, '.gt{stroke:var(--mu)}')
}

// ── Hero: the count of saved prompts ──────────────────────────────────────

const buildHero = (columns: number, count: number, isCompact: boolean): string => {
  const w = columns * CELL_W
  const hh = isCompact ? 96 : 116
  const p = hh - 6
  const x0 = isCompact ? 26 : 34
  const num = isCompact ? 50 : 62
  // The dot grid: one ember dot for each saved prompt, up to twenty.
  const size = isCompact ? 9 : 10.5
  const gap = isCompact ? 3 : 3.5
  const cols = 5
  const rows = 4
  const gw = cols * size + (cols - 1) * gap
  const gh = rows * size + (rows - 1) * gap
  const gx = w - SIDE - x0 - gw + 4
  const gy = 1.5 + (p - gh) / 2
  const dots = Array.from({ length: cols * rows }, (_, i) => {
    const x = gx + (i % cols) * (size + gap)
    const y = gy + Math.floor(i / cols) * (size + gap)

    return `<rect x="${n(x)}" y="${n(y)}" width="${size}" height="${size}" rx="${n(size * 0.3)}" class="${i < count ? 'em' : 'sd'}"/>`
  }).join('')
  const label = count === 1 ? 'saved prompt' : 'saved prompts'
  const top = 1.5 + p / 2 - (isCompact ? 22 : 27)

  return doc(
    w,
    hh,
    pill(SIDE, 1.5, w - 2 * SIDE, p, p / 2, 'el') +
      `<text x="${x0}" y="${n(top + 8)}" class="mono mu" font-size="${isCompact ? 8.5 : 9.5}" font-weight="500" letter-spacing="1.1">QUICK PROMPTS</text>` +
      `<text x="${x0 - 2}" y="${n(top + 12 + num * 0.72)}" class="disp"><tspan class="em" font-size="${num}" font-weight="700" letter-spacing="${n(-num * 0.05)}">${count}</tspan>` +
      `<tspan class="mu sans" dx="${isCompact ? 6 : 8}" font-size="${isCompact ? 13 : 15}" font-weight="560" letter-spacing="-.15">${label}</tspan></text>` +
      (w >= 300 ? dots : ''),
  )
}

// ── Theme cover ───────────────────────────────────────────────────────────

/** A theme's cover, rounded, ringed in ember with a tick when it is the one in use. */
/** A theme cover's height in pixels at this many columns: 16 by 10. */
export const coverPx = (columns: number): number => Math.round(columns * CELL_W * 0.625)

const buildCover = (columns: number, cover: string | undefined, isSelected: boolean): string => {
  const w = columns * CELL_W
  const hh = coverPx(columns)
  const r = 10
  const art =
    cover === undefined
      ? `<rect width="${n(w)}" height="${hh}" class="sd"/>`
      : (() => {
          const view = /viewBox="([^"]+)"/.exec(cover)?.[1] ?? '0 0 640 400'
          const inner = cover.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')

          return `<svg width="${n(w)}" height="${hh}" viewBox="${view}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`
        })()
  const ring = isSelected
    ? `<rect x="1.25" y="1.25" width="${n(w - 2.5)}" height="${hh - 2.5}" rx="${r - 1}" fill="none" stroke="${EMBER}" stroke-width="2.5"/>` +
      `<rect x="4.5" y="4.5" width="${n(w - 9)}" height="${hh - 9}" rx="${r - 4}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>` +
      `<circle cx="${n(w - 14)}" cy="14" r="8.5" class="em"/>${glyph('check', w - 14, 14, 10)}`
    : `<rect x=".5" y=".5" width="${n(w - 1)}" height="${hh - 1}" rx="${r - 0.5}" class="ln"/>`

  return doc(
    w,
    hh,
    `<g clip-path="url(#cv)">${art}</g>${ring}`,
    '',
    `<clipPath id="cv"><rect width="${n(w)}" height="${hh}" rx="${r}"/></clipPath>`,
  )
}

// ── Game card ─────────────────────────────────────────────────────────────

type Mark = 'X' | 'O' | ''
export type Hit = { id: string; x: number; y: number; w: number; hh: number }
export type GameDraw = {
  kind: 'ttt' | 'sudoku'
  board: Mark[]
  winLine: number[] | null
  winner: 'X' | 'O' | 'draw' | null
  score: { you: number; bot: number; draw: number }
  givens: number[]
  cells: number[]
  selected: number | null
  clashes: number[]
  isSolved: boolean
  moves: number
  /** Squares that changed a moment ago: they glint, and Claude's reply lands a beat later. */
  fresh: number[]
  reply: number | null
}

/** Where everything sits on the card, in units, for drawing and for clicks alike. */
export const gameLayout = (columns: number, kind: 'ttt' | 'sudoku') => {
  const w = columns * CELL_W
  const pad = 16
  const isWide = w >= 360
  const s = isWide ? Math.round(Math.min(196, Math.max(150, w * 0.4))) : Math.round(Math.min(w - 2 * pad, 220))
  const head = 46
  const hh = isWide ? 2 * pad + s : pad + head + s + (kind === 'sudoku' ? 56 : 14) + pad
  const bx = isWide ? pad : (w - s) / 2
  const by = isWide ? pad : pad + head
  const rx = isWide ? pad + s + 18 : pad
  const rw = w - rx - pad
  const btn = 30
  const swap = { id: 'game:swap', x: w - pad - btn, y: pad, w: btn, hh: btn }
  const again = { id: kind === 'ttt' ? 'ttt:new' : 'sdk:new', x: w - pad - 2 * btn - 8, y: pad, w: btn, hh: btn }
  const cells: Hit[] = []

  if (kind === 'ttt') {
    const c = s / 3

    for (let i = 0; i < 9; i += 1) {
      cells.push({ id: `ttt:${i}`, x: bx + (i % 3) * c, y: by + Math.floor(i / 3) * c, w: c, hh: c })
    }
  } else {
    const at = (k: number, c: number) => k * c + [0, 4, 12, 16][k]!
    const c = (s - 16) / 4

    for (let i = 0; i < 16; i += 1) {
      cells.push({ id: `sdk:${i}`, x: bx + at(i % 4, c), y: by + at(Math.floor(i / 4), c), w: c, hh: c })
    }
  }
  // The sudoku's keys: 1 to 4 and erase, in a row under the words or the board.
  const keys: Hit[] = []

  if (kind === 'sudoku') {
    const kw = Math.min(46, (rw - 4 * 6) / 5)
    const ky = isWide ? pad + s - 38 : by + s + 14
    const kx = isWide ? rx : (w - (5 * kw + 4 * 6)) / 2

    for (let k = 0; k < 5; k += 1) {
      keys.push({ id: `num:${k < 4 ? k + 1 : 0}`, x: kx + k * (kw + 6), y: ky, w: kw, hh: 38 })
    }
  }

  return { w, hh, pad, s, bx, by, rx, rw, isWide, head, swap, again, cells, keys }
}

/**
 * The hit areas of the card, as shares of its width and height. Each reaches
 * halfway into the gaps around it, so a tap near an edge still lands even
 * where the app rounds the card's size to whole cells.
 */
export const gameHits = (columns: number, kind: 'ttt' | 'sudoku'): Hit[] => {
  const L = gameLayout(columns, kind)
  const grow = (r: Hit, by: number): Hit => ({ id: r.id, x: r.x - by, y: r.y - by, w: r.w + 2 * by, hh: r.hh + 2 * by })
  const share = (r: Hit): Hit => ({ id: r.id, x: r.x / L.w, y: r.y / L.hh, w: r.w / L.w, hh: r.hh / L.hh })

  return [grow(L.swap, 4), grow(L.again, 4), ...L.cells.map(c => grow(c, kind === 'ttt' ? 0 : 2)), ...L.keys.map(k => grow(k, 3))].map(share)
}

const X_MARK = (cx: number, cy: number, k: number, cls: string) =>
  `<path d="M${n(cx - k)} ${n(cy - k)}L${n(cx + k)} ${n(cy + k)}M${n(cx + k)} ${n(cy - k)}L${n(cx - k)} ${n(cy + k)}" class="${cls}" pathLength="100"/>`
const O_MARK = (cx: number, cy: number, k: number, cls: string) =>
  `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(k)}" class="${cls}" pathLength="100" transform="rotate(-90 ${n(cx)} ${n(cy)})"/>`

/** The game card's image: board, marks, words and buttons. */
const buildGame = (columns: number, g: GameDraw): string => {
  const L = gameLayout(columns, g.kind)
  const { w, hh, pad, rx } = L
  const fresh = new Set(g.fresh)
  const btn = (r: Hit, name: GlyphName, isSolid: boolean) =>
    `<circle cx="${n(r.x + r.w / 2)}" cy="${n(r.y + r.hh / 2)}" r="${n(r.w / 2)}" class="${isSolid ? 'em' : 'sd'}"/>` +
    glyph(name, r.x + r.w / 2, r.y + r.hh / 2, 15, isSolid ? 'gi' : 'gt')
  const isOver = g.kind === 'ttt' ? g.winner !== null : g.isSolved
  let board = ''
  let words = ''

  if (g.kind === 'ttt') {
    const win = new Set(g.winLine ?? [])
    const hasWinner = g.winner === 'X' || g.winner === 'O'
    const { s: size, bx, by } = L
    const t = size / 3
    const inset = 12
    // One pearl board ruled in thirds; marks are drawn strokes.
    const lines =
      `<path d="M${n(bx + t)} ${n(by + inset)}V${n(by + size - inset)}M${n(bx + 2 * t)} ${n(by + inset)}V${n(by + size - inset)}` +
      `M${n(bx + inset)} ${n(by + t)}H${n(bx + size - inset)}M${n(bx + inset)} ${n(by + 2 * t)}H${n(bx + size - inset)}" class="rule"/>`
    board =
      `<rect x="${n(bx)}" y="${n(by)}" width="${n(size)}" height="${n(size)}" rx="16" class="pn"/>` +
      `<rect x="${n(bx + 0.5)}" y="${n(by + 0.5)}" width="${n(size - 1)}" height="${n(size - 1)}" rx="15.5" class="ln"/>` +
      lines +
      L.cells
        .map((c, i) => {
          const mark = g.board[i] ?? ''
          const cx = c.x + c.w / 2
          const cy = c.y + c.hh / 2
          const isWin = win.has(i) && hasWinner
          const isNew = fresh.has(i)
          const delay = i === g.reply ? 0.42 : 0
          const dim = hasWinner && !isWin && mark !== '' ? ' opacity=".38"' : ''
          const pad = 7
          const cell = (cls: string, extra = '') =>
            `<rect x="${n(c.x + pad)}" y="${n(c.y + pad)}" width="${n(c.w - 2 * pad)}" height="${n(c.hh - 2 * pad)}" rx="11" ${cls}${extra}/>`
          const tint = isWin ? cell('class="tint"') : ''
          const glint = isNew ? cell(`fill="${EMBER}" class="gl"`, ` style="animation-delay:${delay}s"`) : ''
          const draw = isNew ? ` style="animation-delay:${delay}s"` : ''
          const ink =
            mark === 'X'
              ? X_MARK(cx, cy, c.w * 0.19, `mx${isNew ? ' dr' : ''}`).replace('/>', `${draw}/>`)
              : mark === 'O'
                ? O_MARK(cx, cy, c.w * 0.2, `mo${isNew ? ' dr' : ''}`).replace('/>', `${draw}/>`)
                : ''

          return `<g${dim}>${tint}${glint}${ink}</g>`
        })
        .join('')
    const status =
      g.winner === 'X' ? 'You win' : g.winner === 'O' ? 'Claude wins' : g.winner === 'draw' ? 'A draw. Good game.' : 'Your move'
    const sub = g.winner === null ? 'vs Claude · you are X' : 'tap ↻ to play again'
    const stat = (x: number, value: number, label: string, isAccent: boolean) =>
      `<text x="${n(x)}" y="${n(L.isWide ? pad + 96 : hh - pad - 2)}" class="disp ${isAccent ? 'em' : 'tx'}" font-size="22" font-weight="650" letter-spacing="-.6">${value}</text>` +
      `<text x="${n(x)}" y="${n(L.isWide ? pad + 112 : hh - pad + 12)}" class="mono mu" font-size="9" letter-spacing=".6">${label}</text>`
    const sx = rx
    words =
      `<text x="${n(rx)}" y="${n(pad + 17)}" class="disp tx" font-size="17" font-weight="640" letter-spacing="-.4">Tic-tac-toe</text>` +
      `<text x="${n(rx)}" y="${n(pad + 35)}" class="mono mu" font-size="10" letter-spacing=".2">${esc(sub)}</text>` +
      (L.isWide
        ? stat(sx, g.score.you, 'YOU', false) + stat(sx + L.rw / 3, g.score.bot, 'CLAUDE', false) + stat(sx + (2 * L.rw) / 3, g.score.draw, 'DRAWS', false) +
          `<text x="${n(rx)}" y="${n(pad + L.s - 4)}" class="disp ${g.winner === 'X' ? 'em' : 'tx'}" font-size="15" font-weight="600" letter-spacing="-.2">${esc(status)}</text>`
        : '')
  } else {
    const bad = new Set(g.clashes)
    board = L.cells
      .map((c, i) => {
        const v = g.cells[i] ?? 0
        const isGiven = (g.givens[i] ?? 0) > 0
        const isPicked = g.selected === i
        const isNew = fresh.has(i)
        const tile =
          `<rect x="${n(c.x)}" y="${n(c.y)}" width="${n(c.w)}" height="${n(c.hh)}" rx="8" class="${isPicked ? 'tint' : isGiven ? 'cell' : 'el'}"/>` +
          (isGiven ? '' : `<rect x="${n(c.x + 0.5)}" y="${n(c.y + 0.5)}" width="${n(c.w - 1)}" height="${n(c.hh - 1)}" rx="7.5" class="ln"/>`) +
          (isPicked ? `<rect x="${n(c.x + 1)}" y="${n(c.y + 1)}" width="${n(c.w - 2)}" height="${n(c.hh - 2)}" rx="7" fill="none" stroke="${EMBER}" stroke-width="2"/>` : '')
        const glint = isNew ? `<rect x="${n(c.x)}" y="${n(c.y)}" width="${n(c.w)}" height="${n(c.hh)}" rx="8" fill="${EMBER}" class="gl"/>` : ''
        const num =
          v > 0
            ? `<text x="${n(c.x + c.w / 2)}" y="${n(c.y + c.hh / 2 + c.hh * 0.19)}" text-anchor="middle" class="disp ${bad.has(i) ? 'bad' : isGiven ? 'tx' : 'em'}" font-size="${n(c.hh * 0.52)}" font-weight="${isGiven ? 650 : 560}">${v}</text>`
            : ''

        return tile + glint + num
      })
      .join('')
    const keys = L.keys
      .map(k => {
        const label = k.id === 'num:0' ? glyph('erase', k.x + k.w / 2, k.y + k.hh / 2, 17, 'gt') : ''
        const v = k.id.slice(4)

        return (
          `<rect x="${n(k.x)}" y="${n(k.y)}" width="${n(k.w)}" height="${k.hh}" rx="10" class="pn"/>` +
          `<rect x="${n(k.x + 0.5)}" y="${n(k.y + 0.5)}" width="${n(k.w - 1)}" height="${k.hh - 1}" rx="9.5" class="ln"/>` +
          (label === '' ? `<text x="${n(k.x + k.w / 2)}" y="${n(k.y + k.hh / 2 + 6)}" text-anchor="middle" class="disp tx" font-size="17" font-weight="600">${v}</text>` : label)
        )
      })
      .join('')
    const status = g.isSolved ? `Solved in ${g.moves} ${g.moves === 1 ? 'move' : 'moves'}` : g.selected === null ? 'Tap a square' : 'Pick a number'
    words =
      `<text x="${n(rx)}" y="${n(pad + 17)}" class="disp tx" font-size="17" font-weight="640" letter-spacing="-.4">Sudoku <tspan class="mu" font-weight="500">4×4</tspan></text>` +
      `<text x="${n(rx)}" y="${n(pad + 35)}" class="mono mu" font-size="10" letter-spacing=".2">${g.moves} ${g.moves === 1 ? 'move' : 'moves'}${L.rw >= 250 ? ' · 1 to 4 in every row' : ''}</text>` +
      (L.isWide
        ? `<text x="${n(rx)}" y="${n(pad + L.s - 52)}" class="disp ${g.isSolved ? 'good' : 'tx'}" font-size="15" font-weight="600" letter-spacing="-.2">${esc(status)}</text>`
        : '') +
      keys
  }
  const card = pill(SIDE, 1.5, w - 2 * SIDE, hh - 6, 18, 'el')
  const style =
    `.mx{fill:none;stroke:${EMBER};stroke-width:5;stroke-linecap:round}.mo{fill:none;stroke:var(--o);stroke-width:4.6}.rule{fill:none;stroke:var(--mu);stroke-opacity:.28;stroke-width:1.5;stroke-linecap:round}` +
    `.bad{fill:var(--bad)}.good{fill:var(--good)}` +
    `.dr{stroke-dasharray:100;stroke-dashoffset:100;animation:draw .32s cubic-bezier(.25,1,.5,1) forwards}` +
    `.gl{opacity:0;animation:glint .9s ease-out both}` +
    `@keyframes draw{to{stroke-dashoffset:0}}@keyframes glint{0%{opacity:0}18%{opacity:.34}100%{opacity:0}}`

  return doc(w, hh, card + board + words + btn(L.again, 'restart', isOver) + btn(L.swap, 'swap', false), style)
}

// ── Built pictures, kept ────────────────────────────────────────────────────
// A tap or a game move redraws the pane, but nearly every picture in it is the
// same as last time. Each is built once per (width, state) and handed back as
// the very same string, so a redraw only builds what changed.

const KEPT_MAX = 600
const kept = new Map<string, string>()
const keptCovers = new Map<string, Map<string, string>>()

const keep = (key: string, build: () => string, bucket: Map<string, string> = kept) => {
  const hit = bucket.get(key)

  if (hit !== undefined) {
    return hit
  }
  if (bucket.size >= KEPT_MAX) {
    bucket.clear()
  }
  const made = build()
  bucket.set(key, made)

  return made
}

export const chipSvg = (columns: number, icon: GlyphName, state: ChipState): string =>
  keep(`c|${columns}|${icon}|${state}`, () => buildChip(columns, icon, state))

export const pillSvg = (p: PillSpec): string =>
  keep(`p|${p.columns}|${p.icon}|${p.hasChevron}|${p.isSolid}|${p.isDashed}|${p.logo ?? ''}`, () => buildPill(p))

export const heroSvg = (columns: number, count: number, isCompact: boolean): string =>
  keep(`h|${columns}|${count}|${isCompact}`, () => buildHero(columns, count, isCompact))

export const coverSvg = (columns: number, cover: string | undefined, isSelected: boolean): string => {
  const bucket = keptCovers.get(cover ?? '') ?? new Map<string, string>()
  keptCovers.set(cover ?? '', bucket)

  return keep(`v|${columns}|${isSelected}`, () => buildCover(columns, cover, isSelected), bucket)
}

export const gameSvg = (columns: number, g: GameDraw): string =>
  keep(`g|${columns}|${JSON.stringify(g)}`, () => buildGame(columns, g))
