import { expect, test } from 'claude-code/testing'

import { gameHits, gameLayout, linesOf, CELL_H, CELL_RATIO, CHIP_H, PROBE_TALL, chipSvg, coverSvg, gameSvg, heroSvg, iconFor, pillSvg } from './kit'
import type { GameDraw } from './kit'
import { botMove, clashes, newGame, newSudoku, newTtt, placeDigit, playTtt, selectCell } from './games'
import { LOOK_ORDER, themeOf } from './looks'
import { parsePrompts, serializePrompts, STARTER, STARTER_INTRO } from './prompts'

// The test kit's own timer, for letting a press's work settle.
const { setTimeout } = globalThis as unknown as { setTimeout: (fn: (value?: unknown) => void, ms: number) => unknown }
const settle = () => new Promise(resolve => setTimeout(resolve, 80))

const COLUMNS = 59
/** The width the layout uses: what the pane reports, less its scrollbar. */
const C = COLUMNS - 2
/** A chip's width in a two-up row, and its height in lines at the usual cell. */
const CHIP_W = Math.floor((C - 1) / 2)
const CHIP_ROWS = Math.round(CHIP_H / CELL_H)

const PANE = {
  plugin: 'prompt-deck',
  component: 'Pane',
  requestId: 'prompt-deck',
  props: {
    title: 'Prompt Deck',
    isFocused: false,
    bodyColumns: COLUMNS,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 60 },
    view: {},
  },
} as const

const SAVED = [
  { title: 'Continue', text: 'Continue with the next step.' },
  { title: 'Run the tests', text: 'Run the tests and fix any failures.' },
]

const SEEDED = { value: { value: { shape: 'prompts-1', value: SAVED }, version: 1 } }

/** A full click, down and up, at a cell of a region. */
const click = async (ui: { pointer: (e: never) => Promise<void> }, region: string, x: number, y: number) => {
  const at = { x: Math.floor(x), y: Math.floor(y), fine: { x, y }, button: 'left', in: region }
  await ui.pointer({ type: 'down', ...at } as never)
  await ui.pointer({ type: 'up', ...at } as never)
  await settle()
}

test('the file format reads back what it writes, fences kept', () => {
  const withFence = [...STARTER, { title: 'Snippet', text: 'Use this:\n\n```md\n## not a heading\n```' }]
  const parsed = parsePrompts(serializePrompts(STARTER_INTRO, withFence))

  expect(parsed.prompts).toEqual(withFence)
  expect(parsed.intro).toBe(STARTER_INTRO.trim())
})

test('every picture the pane draws fits the Svg element, light and dark', () => {
  const blank: GameDraw = {
    kind: 'ttt', board: ['X', 'O', '', '', 'X', '', '', '', 'O'], winLine: null, winner: null,
    score: { you: 2, bot: 0, draw: 1 }, givens: newSudoku().givens, cells: newSudoku().cells, selected: 3,
    clashes: [], isSolved: false, moves: 4, fresh: [4, 8], reply: 8,
  }
  const pictures = [
    chipSvg(28, iconFor('Run the tests'), 'rest'),
    chipSvg(28, iconFor('Ship it'), 'sent'),
    chipSvg(57, iconFor('Anything'), 'edit'),
    heroSvg(57, 5, false),
    heroSvg(30, 0, true),
    pillSvg({ columns: 12, icon: 'plus' }),
    pillSvg({ columns: 9, icon: 'check', isSolid: true }),
    coverSvg(13, undefined, true),
    gameSvg(57, blank),
    gameSvg(57, { ...blank, kind: 'sudoku' }),
    gameSvg(30, { ...blank, kind: 'sudoku' }),
  ]

  for (const svg of pictures) {
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg.length).toBeLessThan(131072)
    expect(svg).toContain('prefers-color-scheme: dark')
  }
  expect(iconFor('Review my diff')).toBe('compare')
  expect(iconFor('Something new')).toBe('sparkle')
})

test('every theme builds and paints', () => {
  for (const look of LOOK_ORDER) {
    const theme = themeOf(look)

    if (look === 'default') {
      expect(theme).toBeUndefined()
    } else {
      expect(theme?.problems.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
    }
  }
})

test('tic-tac-toe answers each move; sudoku spots a clash', () => {
  let ttt = newGame(() => 0.5).ttt
  ttt = playTtt(ttt, 4, () => 0.9)

  expect(ttt.board[4]).toBe('X')
  expect(ttt.board.filter(m => m === 'O').length).toBe(1)

  const puzzle = newSudoku(() => 0.42)
  const blank = puzzle.givens.indexOf(0)
  const row = Math.floor(blank / 4) * 4
  const rowGiven = puzzle.givens.slice(row, row + 4).find(n => n > 0)

  if (rowGiven !== undefined) {
    expect(clashes(placeDigit(selectCell(puzzle, blank), rowGiven).cells).has(blank)).toBe(true)
  }
})

test("Claude's tic-tac-toe blocks, takes a win, and never loses", () => {
  // X in both top corners, O in the centre: Claude must block the top middle.
  expect(botMove(['X', '', 'X', '', 'O', '', '', '', ''])).toBe(1)
  // O has the middle row nearly done: Claude takes it.
  expect(botMove(['X', 'X', '', 'O', 'O', '', 'X', '', ''])).toBe(5)

  let losses = 0

  for (let k = 0; k < 400; k += 1) {
    let game = newTtt(k % 2 === 0 ? undefined : newTtt())

    while (game.winner === null) {
      const open = game.board.flatMap((cell, i) => (cell === '' ? [i] : []))
      game = playTtt(game, open[(k * 7 + open.length * 3) % open.length] ?? 0)
    }
    losses += game.winner === 'X' ? 1 : 0
  }
  expect(losses).toBe(0)
})

test('a click on a prompt chip sends it as the person; a press that slides off does nothing', async ($, on) => {
  const sent: { text: string; asUser?: boolean }[] = []
  on('state.get', ($, e, next) => (e.key === 'prompts' ? SEEDED : next(e)))
  on('prompt.submit', (_, e) => {
    sent.push({ text: e.text, asUser: e.origin.kind === 'plugin' ? e.origin.asUser : undefined })

    return { text: e.text }
  })
  on('clock.after', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.resize({ columns: CHIP_W, rows: CHIP_ROWS, in: 'tile-1' })
  await click(ui, 'tile-1', 9, 1)
  expect(sent).toEqual([{ text: 'Run the tests and fix any failures.', asUser: true }])

  await ui.pointer({ type: 'down', x: 5, y: 1, fine: { x: 5, y: 1 }, button: 'left', in: 'tile-1' } as never)
  await ui.pointer({ type: 'up', x: 5, y: 9, fine: { x: 5, y: 9 }, button: 'left', in: 'tile-1' } as never)
  await settle()
  await ui.unmount()

  expect(sent.length).toBe(1)
})

test('Edit turns a tap on a chip into its editor, and Done turns it back', async ($, on) => {
  const sent: string[] = []
  on('state.get', ($, e, next) => (e.key === 'prompts' ? SEEDED : next(e)))
  on('prompt.submit', (_, e) => {
    sent.push(e.text)

    return { text: e.text }
  })
  on('clock.after', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.resize({ columns: 8, rows: 1, in: 'mode-hit' })
  await click(ui, 'mode-hit', 3, 0.5)
  await ui.resize({ columns: CHIP_W, rows: CHIP_ROWS, in: 'tile-0' })
  await click(ui, 'tile-0', 9, 1)
  expect(sent).toEqual([])
  expect(await ui.find({ key: 'title' })).toBeDefined()

  // Cancel, then Done: a tap sends again.
  await ui.press({ key: 'cancel' })
  await ui.resize({ columns: 8, rows: 1, in: 'mode-hit' })
  await click(ui, 'mode-hit', 3, 0.5)
  await ui.resize({ columns: CHIP_W, rows: CHIP_ROWS, in: 'tile-0' })
  await click(ui, 'tile-0', 9, 1)
  await ui.unmount()

  expect(sent).toEqual(['Continue with the next step.'])
})

test('a refused send puts the prompt in the message box instead', async ($, on) => {
  const filled: string[] = []
  on('state.get', ($, e, next) => (e.key === 'prompts' ? SEEDED : next(e)))
  on('prompt.submit', () => ({ drop: 'busy' }))
  on('prompt.fill', (_, e) => {
    filled.push(e.text)

    return { isFilled: true }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('clock.after', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.post({ press: 'send:0' }, { in: 'tile-0' })
  await settle()
  await ui.unmount()

  expect(filled).toEqual(['Continue with the next step.'])
})

test('New prompt opens the editor, and Save writes the file', async ($, on) => {
  const writes: string[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('env.get', () => ({ value: '/home/t' }))
  on('fs.exists', () => ({ value: true }))
  on('fs.stat', () => ({ value: { kind: 'file', size: 10, mtimeMs: 7, isLink: false } }))
  on('fs.read', () => ({ value: serializePrompts(STARTER_INTRO, SAVED) }))
  on('fs.write', (_, e) => {
    writes.push(JSON.stringify(e))

    return { value: undefined }
  })
  on('store.get', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'prompts' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__prompt-deck__reload' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('clock.every', () => ({ value: undefined }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.resize({ columns: 12, rows: 1, in: 'new-hit' })
  await click(ui, 'new-hit', 4, 0.5)
  await ui.input({ key: 'title', text: 'Ship it', kind: 'change' })
  await ui.input({ key: 'text', text: 'Commit, push and open a PR.', kind: 'change' })
  await ui.press({ key: 'save' })
  await ui.unmount()

  expect(writes.length).toBe(1)
  expect(writes[0]).toContain('/home/t/.claude/prompt-deck/prompts.md')
  expect(writes[0]).toContain('## Ship it')
  expect(writes[0]).toContain('## Continue')
})

test('one game card: a square plays, Swap flips it to sudoku, a square and a key fill it', async ($, on) => {
  const writes: string[] = []
  on('state.set', ($, e, next) => {
    if (e.key === 'game') {
      writes.push(JSON.stringify(e))
    }

    return next(e)
  })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // The card's region, in lines at the desktop's cell (the surface counts it
  // rounded down), and a click at the middle of a hit.
  const rowsOf = (kind: 'ttt' | 'sudoku') => linesOf(gameLayout(C, kind).hh, CELL_RATIO)
  const at = async (kind: 'ttt' | 'sudoku', id: string) => {
    const r = gameHits(C, kind).find(one => one.id === id)
    expect(r).toBeDefined()
    const rows = rowsOf(kind)
    await ui.resize({ columns: C, rows: Math.floor(rows), in: 'game' })
    await click(ui, 'game', ((r?.x ?? 0) + (r?.w ?? 0) / 2) * C, ((r?.y ?? 0) + (r?.hh ?? 0) / 2) * rows)
  }

  // Your X lands in the centre square; Claude answers somewhere else.
  await at('ttt', 'ttt:4')
  expect(writes.at(-1)).toMatch(/"board":\[("[XO]?",){4}"X"/)

  // A filled square takes no second press.
  const count = writes.length
  await at('ttt', 'ttt:4')
  expect(writes.length).toBe(count)

  // Swap, the round button at the card's top right, turns it to the other game.
  await at('ttt', 'game:swap')
  expect(writes.at(-1)).toContain('"kind":"sudoku"')

  // The puzzle is random: find a square it leaves blank, then click it and the key 3.
  const saved = JSON.parse(writes.at(-1) ?? '{}') as { value: { value: { sudoku: { givens: number[] } } } }
  const blank = saved.value.value.sudoku.givens.indexOf(0)
  const before = writes.length
  await at('sudoku', `sdk:${blank}`)
  await at('sudoku', 'num:3')
  await ui.unmount()

  expect(writes.length).toBe(before + 2)
  expect(writes.at(-2)).toContain(`"selected":${blank}`)
  expect(writes.at(-1)).toContain('"moves":1')
})

const WALLPAPER = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000"><path d="M0 0h1600v1000H0z"/></svg>'

test('a click on a theme cover sets that theme and keeps it, and its backdrop draws', async ($, on) => {
  const looks: string[] = []
  const stored: string[] = []
  on('theme.set', (_, e) => {
    looks.push(JSON.stringify(e))

    return { value: { isDrawn: true, requestId: 'r1' } }
  })
  on('store.set', (_, e) => {
    stored.push(JSON.stringify(e))

    return { value: undefined }
  })
  on('fs.read', (_, e) => ({ value: JSON.stringify(e).includes('/assets/scenes/mainframe.svg') ? WALLPAPER : '' }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.resize({ columns: 13, rows: 4, in: 'look-mainframe' })
  await click(ui, 'look-mainframe', 6, 2)
  await ui.unmount()

  expect(looks.length).toBe(1)
  expect(looks[0]).toContain('"scene":"mainframe"')
  expect(looks[0]).toContain('"overrideColorScheme":"dark"')
  expect(stored[0]).toContain('mainframe')

  const backdrop = await $.ui.mount({
    plugin: 'prompt-deck',
    component: 'Backdrop',
    requestId: 'backdrop',
    surface: 'desktop',
    props: { scene: 'mainframe', plugin: 'prompt-deck', glass: { blur: 20, opacity: 0.8 } },
  })
  expect(await backdrop.find({ type: 'Shader' })).toBeDefined()
  expect((await backdrop.find({ type: 'Svg' }))?.props?.source).toBe(WALLPAPER)
  await backdrop.unmount()
})

test('the theme pill moves to the next theme; the Claude pill brings back the app\'s own look', async ($, on) => {
  const looks: string[] = []
  const cleared: string[] = []
  on('theme.set', (_, e) => {
    looks.push(JSON.stringify(e))

    return { value: { isDrawn: true, requestId: 'r1' } }
  })
  on('theme.clear', () => {
    cleared.push('clear')

    return { value: { isDrawn: true, requestId: 'r2' } }
  })
  on('store.set', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.resize({ columns: 13, rows: 1, in: 'theme-hit' })
  await click(ui, 'theme-hit', 5, 0.5)
  // From Claude's own look, the next is Marigold.
  expect(looks.length).toBe(1)
  expect(looks[0]).toContain('"scene":"marigold"')

  await ui.resize({ columns: 10, rows: 1, in: 'reset-hit' })
  await click(ui, 'reset-hit', 4, 0.5)
  await ui.unmount()
  expect(cleared.length).toBe(1)
})

test('Off closes the pane, restores the look and stays off; /prompts on brings it back', async ($, on) => {
  const closed: string[] = []
  const opened: string[] = []
  const stored: string[] = []
  on('ui.close', (_, e) => {
    closed.push(JSON.stringify(e))

    return { value: undefined }
  })
  on('ui.open', (_, e) => {
    opened.push(JSON.stringify(e))

    return { value: { isPlaced: true } }
  })
  on('store.set', (_, e) => {
    stored.push(JSON.stringify(e))

    return { value: undefined }
  })
  on('store.get', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'r1' } }))
  on('theme.clear', () => ({ value: { isDrawn: true, requestId: 'r2' } }))
  on('ui.toast', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.resize({ columns: 8, rows: 1, in: 'off-hit' })
  await click(ui, 'off-hit', 3, 0.5)
  await ui.unmount()

  expect(closed.join(' ')).toContain('prompt-deck')
  expect(stored.join(' ')).toContain('"off"')
  expect(stored.join(' ')).toContain('true')

  await $.command.run({ command: 'prompts', args: 'on' } as never)
  expect(opened.join(' ')).toContain('prompt-deck')
  expect(stored.at(-1)).toContain('false')
})

test('with "open at start" switched off, a session starts with the pane closed', { options: { openOnStart: false } }, async ($, on) => {
  const opened: string[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('env.get', () => ({ value: '/home/t' }))
  on('fs.exists', () => ({ value: true }))
  on('fs.stat', () => ({ value: { kind: 'file', size: 10, mtimeMs: 7, isLink: false } }))
  on('fs.read', () => ({ value: serializePrompts(STARTER_INTRO, SAVED) }))
  on('store.get', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'prompts' } }))
  on('tool.register', () => ({ value: { tool: 'mcp__prompt-deck__reload' } }))
  on('ui.open', (_, e) => {
    opened.push(JSON.stringify(e))

    return { value: { isPlaced: true } }
  })
  on('clock.every', () => ({ value: undefined }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await settle()

  expect(opened).toEqual([])
})

test('without regions, the prompts are plain buttons that send', async ($, on) => {
  const sent: string[] = []
  on('state.get', ($, e, next) => (e.key === 'prompts' ? SEEDED : next(e)))
  on('prompt.submit', (_, e) => {
    sent.push(e.text)

    return { text: e.text }
  })
  on('clock.after', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...PANE, surface: 'mobile' })
  await ui.press({ key: 'send-1' })
  await ui.unmount()
  await settle()

  expect(sent).toEqual(['Run the tests and fix any failures.'])
})

test('a game move redraws the card alone: the twelve covers come back unchanged', async ($, on) => {
  on('state.get', ($, e, next) => (e.key === 'prompts' ? SEEDED : next(e)))
  on('clock.after', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const covers = (tree: unknown) => {
    const found: string[] = []
    const walk = (n: any) => {
      if (n !== null && typeof n === 'object') {
        if (n.type === 'Svg' && /theme/.test(String(n.props?.alt))) {
          found.push(String(n.props.source))
        }
        for (const c of n.children ?? []) {
          walk(c)
        }
      }
    }
    walk(tree)

    return found
  }
  const coversBefore = covers(await ui.drawn())
  expect(coversBefore.length).toBe(12)
  const cardOf = async () => JSON.stringify(await ui.find({ key: 'game-card' }))
  const cardBefore = await cardOf()

  const rows = Math.round(gameLayout(C, 'ttt').hh / CELL_H)
  const sq = gameHits(C, 'ttt').find(one => one.id === 'ttt:4')
  await ui.resize({ columns: C, rows, in: 'game' })
  await click(ui, 'game', ((sq?.x ?? 0) + (sq?.w ?? 0) / 2) * C, ((sq?.y ?? 0) + (sq?.hh ?? 0) / 2) * rows)
  const coversAfter = covers(await ui.drawn())

  // The card is the one picture that changed; the twelve covers are the same strings.
  expect(await cardOf()).not.toBe(cardBefore)
  expect(coversAfter.length).toBe(12)
  expect(coversAfter.every((one, i) => one === coversBefore[i])).toBe(true)
  await ui.unmount()
})

// The desktop's rule for whether a box has a height of its own: a count of
// lines always does; a percentage only under a box that has one; no height,
// only by growing into a column that has one, or stretching across a row that
// has one. A Client with no height by this rule is drawn as tall as what its
// module draws, and a clear layer draws nothing: zero lines, no clicks.
type Drawn = { type?: string; props?: Record<string, unknown>; children?: unknown[] }

const holdsHeight = (props: Record<string, unknown>, parent: Record<string, unknown> | undefined): boolean => {
  const height = props.height
  const own =
    typeof height === 'number' ? 'lines' : typeof height === 'string' && /^\d+(\.\d+)?%$/.test(height) ? 'percent' : undefined

  if (own !== undefined || parent === undefined) {
    return own === 'lines' ? (height as number) >= 0 : parent !== undefined
  }
  const direction = parent.flexDirection
  const align = props.alignSelf === undefined || props.alignSelf === 'auto' ? parent.alignItems : props.alignSelf

  return (
    (direction === 'column' || direction === 'column-reverse'
      ? Number(props.flexGrow ?? 0) > 0
      : (align ?? 'stretch') === 'stretch') && (parent.flexWrap ?? 'nowrap') === 'nowrap'
  )
}

const layersWithoutHeight = (node: unknown, parent: Record<string, unknown> | undefined, out: string[]) => {
  if (typeof node !== 'object' || node === null) {
    return out
  }
  const n = node as Drawn
  const props = n.props ?? {}

  if (n.type === 'Client') {
    const isSized = (props.height !== undefined || Number(props.flexGrow ?? 0) > 0) && holdsHeight(props, parent)

    if (!isSized) {
      out.push(String(props.key))
    }

    return out
  }
  const next = n.type === 'Box' ? (holdsHeight(props, parent) ? props : undefined) : parent

  for (const child of n.children ?? []) {
    layersWithoutHeight(child, next, out)
  }

  return out
}

test('every click layer has a height on the desktop, so a click can reach it', async ($, on) => {
  on('state.get', ($, e, next) => (e.key === 'prompts' ? SEEDED : next(e)))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const tree = await ui.drawn()
  const layers = await ui.findAll({ type: 'Client' })
  await ui.unmount()

  expect(layers.length).toBeGreaterThan(10)
  expect(layersWithoutHeight(tree, undefined, [])).toEqual([])
})

test('a click low on a chip still counts, though the surface rounds its rows down', async ($, on) => {
  const sent: string[] = []
  on('state.get', ($, e, next) => (e.key === 'prompts' ? SEEDED : next(e)))
  on('prompt.submit', (_, e) => {
    sent.push(e.text)

    return { text: e.text }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('clock.after', () => ({ value: undefined }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // A chip is 2.2 lines tall on the desktop; the surface reports 2. A click at 2.1 is on it.
  const chipRows = linesOf(CHIP_H, CELL_RATIO)
  await ui.resize({ columns: CHIP_W, rows: Math.floor(chipRows), in: 'tile-1' })
  await click(ui, 'tile-1', 8, chipRows - 0.1)
  await ui.unmount()

  expect(sent).toEqual(['Run the tests and fix any failures.'])
})

/** Each Client in a drawn tree, with the Box it lies in. */
const layersIn = (
  node: unknown,
  box: Record<string, unknown> | undefined,
  out: { key: string; layer: Record<string, unknown>; box: Record<string, unknown> | undefined }[],
) => {
  if (typeof node !== 'object' || node === null) {
    return out
  }
  const n = node as Drawn
  const props = n.props ?? {}

  if (n.type === 'Client') {
    out.push({ key: String(props.key), layer: props, box })

    return out
  }

  for (const child of n.children ?? []) {
    layersIn(child, n.type === 'Box' ? props : box, out)
  }

  return out
}

test('every click layer fills its picture: a full-height box over it, grown from 0 lines', async ($, on) => {
  on('state.get', ($, e, next) => (e.key === 'prompts' ? SEEDED : next(e)))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const layers = layersIn(await ui.drawn(), undefined, [])
  await ui.unmount()

  // No count of lines: a line on the desktop is not the kit's 22 pixels, and
  // each picture stretches to its box, so only the box itself fits it.
  const fills = (one: (typeof layers)[number]) =>
    one.layer.height === 0 &&
    one.layer.flexGrow === 1 &&
    one.box?.position === 'absolute' &&
    one.box.height === '100%' &&
    one.box.flexDirection === 'column'
  expect(layers.length).toBeGreaterThan(10)
  expect(layers.filter(one => !fills(one)).map(one => one.key)).toEqual([])
})

type Ring = { x: number; y: number; w: number; hh: number }

/** Where the game layer draws its ring, as shares of a card this many cells big; undefined when it draws none. */
const ringOf = async (ui: { findAll: (q: never) => Promise<unknown[]> }, columns: number, rows: number): Promise<Ring | undefined> => {
  const boxes = (await ui.findAll({ type: 'Box', in: 'game' } as never)) as Drawn[]
  const ring = boxes.find(one => one.props?.borderStyle === 'round')?.props

  if (ring === undefined) {
    return undefined
  }

  return {
    x: Number(ring.left) / columns,
    y: Number(ring.top) / rows,
    w: Number(ring.width) / columns,
    hh: Number(ring.height) / rows,
  }
}

/** The props the pane hands the game layer. */
const gameProps = async (ui: { findAll: (q: never) => Promise<unknown[]> }) => {
  const layers = (await ui.findAll({ type: 'Client' } as never)) as Drawn[]
  const one = layers.find(layer => layer.props?.key === 'game')

  return (one?.props?.props ?? {}) as { idle: string[]; size: { columns: number; rows: number } }
}

test('the ring and the click find the square under the pointer, anywhere on it, in both games', async $ => {
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // The pointer as the desktop reports it: cells of the region, the fraction kept.
  const point = async (type: 'move' | 'down' | 'up', x: number, y: number) =>
    ui.pointer({ type, x: Math.floor(x), y: Math.floor(y), fine: { x, y }, ...(type === 'move' ? {} : { button: 'left' }), in: 'game' } as never)
  const misses: string[] = []
  const sweep = async (kind: 'ttt' | 'sudoku') => {
    const L = gameLayout(C, kind)
    const rows = linesOf(L.hh, CELL_RATIO)
    await ui.resize({ columns: C, rows: Math.floor(rows), in: 'game' })
    const { idle } = await gameProps(ui)
    const live = gameHits(C, kind).filter(one => !idle.includes(one.id))
    // The middle and a point 1.5 pixels in from each corner.
    const ex = 1.5 / L.w
    const ey = 1.5 / L.hh

    for (const r of live) {
      const spots = [
        [r.x + r.w / 2, r.y + r.hh / 2],
        [r.x + ex, r.y + ey],
        [r.x + r.w - ex, r.y + ey],
        [r.x + ex, r.y + r.hh - ey],
        [r.x + r.w - ex, r.y + r.hh - ey],
      ]

      for (const [u = 0, v = 0] of spots) {
        await point('move', u * C, v * rows)
        const ring = await ringOf(ui, C, rows)
        const isOn =
          ring !== undefined &&
          Math.abs(ring.x - r.x) < 1e-5 &&
          Math.abs(ring.y - r.y) < 1e-5 &&
          Math.abs(ring.w - r.w) < 1e-5 &&
          Math.abs(ring.hh - r.hh) < 1e-5

        if (!isOn) {
          misses.push(`${r.id} at ${u.toFixed(3)},${v.toFixed(3)}`)
        }
      }
    }

    return { L, rows, live }
  }
  const press = async (kind: 'ttt' | 'sudoku', id: string) => {
    const r = gameHits(C, kind).find(one => one.id === id)
    const rows = linesOf(gameLayout(C, kind).hh, CELL_RATIO)
    const x = ((r?.x ?? 0) + (r?.w ?? 0) / 2) * C
    const y = ((r?.y ?? 0) + (r?.hh ?? 0) / 2) * rows
    await point('down', x, y)
    await point('up', x, y)
    await settle()
  }

  // Tic-tac-toe: all nine squares, Swap and New.
  const ttt = await sweep('ttt')
  expect(ttt.live.length).toBe(11)

  // Sudoku: its blank squares, Swap and New; once a square is picked, the keys too.
  await press('ttt', 'game:swap')
  const givens = (await gameProps(ui)).idle.filter(id => id.startsWith('sdk:'))
  expect(givens.length).toBeGreaterThan(0)
  const blanks = (await sweep('sudoku')).live.filter(one => one.id.startsWith('sdk:') && one.id !== 'sdk:new')
  expect(blanks.length).toBeGreaterThan(0)
  await press('sudoku', blanks[0]?.id ?? '')
  const keys = (await sweep('sudoku')).live.filter(one => one.id.startsWith('num:'))
  await ui.unmount()

  // The keys answer only once a click has picked a square.
  expect(keys.length).toBe(5)
  expect(misses).toEqual([])
})

test("the probe's height sets the cell shape the game card finds squares by, and keeps it", async ($, on) => {
  const stored: string[] = []
  on('store.set', (_, e) => {
    stored.push(JSON.stringify(e))

    return { value: undefined }
  })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const hh = gameLayout(C, 'ttt').hh
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-6
  expect(near((await gameProps(ui)).size.rows, linesOf(hh, CELL_RATIO))).toBe(true)

  // The probe's region, laid out 520 lines tall: a cell 0.5205 of a line across.
  await ui.resize({ columns: 1, rows: 520, in: 'cell' })
  await settle()
  const measured = (await gameProps(ui)).size.rows
  expect(near(measured, linesOf(hh, 520.5 / PROBE_TALL))).toBe(true)
  expect(stored.join('\n')).toContain('cellRatio')

  // A count no desktop draws is left alone.
  await ui.resize({ columns: 1, rows: 5, in: 'cell' })
  await settle()
  const after = (await gameProps(ui)).size.rows
  await ui.unmount()

  expect(near(after, measured)).toBe(true)
})
