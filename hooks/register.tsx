import { atom, read, update } from 'claude-code'
import type { EngineInterface as Engine, Register, Timer } from 'claude-code'

import type { LookId, SavedPrompt } from '../types'
import { clashes, newGame, newSudoku, newTtt, placeDigit, playTtt, selectCell } from './games'
import {
  CELL_RATIO,
  CHIP_TEXT_LEFT,
  CHIP_TEXT_RIGHT,
  EMBER,
  PILL_TEXT_LEFT,
  PROBE_SVG,
  PROBE_TALL,
  chipSvg,
  coverSvg,
  gameHits,
  gameLayout,
  gameSvg,
  heroSvg,
  iconFor,
  isCellRatio,
  linesOf,
  pillSvg,
} from './kit'
import type { GameDraw, GlyphName } from './kit'
import { LOOKS, LOOK_ORDER, backdropOf, isLookId, lookOf, themeOf } from './looks'
import { STARTER, STARTER_INTRO, parsePrompts, serializePrompts } from './prompts'

const PLUGIN = 'prompt-deck'
const PANE = 'prompt-deck'
const TITLE = 'Prompt Deck'
const POLL_MS = 2500
const SENT_MS = 1800
/** The file is checked every poll; a look picked in another session, every this many. */
const STORE_EVERY = 4

// The pane's rhythm, in its own cells: about 8 pixels a column across and
// 22 a line down, so 1 column across and 0.375 of a line down are one step.
const SCROLLBAR = 2
const STEP_Y = 0.375
const SECTION_Y = 0.75
/** How long a fresh move glints, in milliseconds. */
const GLINT_MS = 1600

// Change a shape tag when that value's fields change: it declines what an
// earlier version stored, which outlives a reload.
const prompts = atom({ plugin: 'prompt-deck', key: 'prompts' } as const, [], { shape: 'prompts-1' })
const editing = atom({ plugin: 'prompt-deck', key: 'editing' } as const, null, { shape: 'editing-1' })
const look = atom({ plugin: 'prompt-deck', key: 'look' } as const, 'default')
const sent = atom({ plugin: 'prompt-deck', key: 'sent' } as const, null)
const game = atom({ plugin: 'prompt-deck', key: 'game' } as const, newGame(), { shape: 'game-1' })
const editMode = atom({ plugin: 'prompt-deck', key: 'editMode' } as const, false)
/** The desktop's cell as the probe measured it (width over line height); null until it has. */
const cellRatio = atom({ plugin: 'prompt-deck', key: 'cellRatio' } as const, null)

// Module variables start over on a reload; everything drawn lives in $.state.
const mod: {
  filePath: string
  shownPath: string
  intro: string
  lastMtime: number
  isBusy: boolean
  draft: { title?: string; text?: string }
  poller: Timer | undefined
  sentTimer: Timer | undefined
  /** The settings: open the pane at start, and let picks theme the app. */
  openOnStart: boolean
  useThemes: boolean
  /** The plugin's own pictures, read from its folder: theme covers, logos, the P mark. */
  art: Record<string, string>
  /** Bumps when `art` changes, so a kept Themes section knows to draw again. */
  artRev: number
  /** Polls so far: the shared look is looked up every few, the file every time. */
  ticks: number
  /** The Themes section as last built, kept for the redraws that leave it alone (a tap, a game move). */
  themes: { key: string; node: JSX.Element } | undefined
  /** The squares the last move changed, when, and which was Claude's reply, for the glint. */
  fresh: { at: number; cells: number[]; reply: number | null }
} = {
  filePath: '',
  shownPath: '~/.claude/prompt-deck/prompts.md',
  intro: STARTER_INTRO,
  lastMtime: -1,
  isBusy: false,
  draft: {},
  poller: undefined,
  sentTimer: undefined,
  openOnStart: true,
  useThemes: true,
  art: {},
  artRev: 0,
  ticks: 0,
  themes: undefined,
  fresh: { at: 0, cells: [], reply: null },
}

/** Reads the covers, logos and the P mark once a session; a missing one draws a plain stand-in. */
async function loadArt($: Engine) {
  const names = [...LOOK_ORDER.flatMap(id => [`themes/${id}`, `themes/${id}-logo`]), 'brand/pd-mark']

  for (const name of names) {
    if (mod.art[name] !== undefined) {
      continue
    }
    // The pane draws light versions of the covers and logos (no grain, gradients for glows).
    const file = name.startsWith('themes/') ? `themes/pane/${name.slice('themes/'.length)}` : name
    const text = await $.fs.read(`${$.plugin.root}/assets/${file}.svg`).catch(() => '')

    if (typeof text === 'string' && text.trimStart().startsWith('<svg')) {
      mod.art[name] = text
      mod.artRev += 1
    }
  }
}

/** Each wallpaper as read from the plugin's folder, kept so every redraw hands back the same string. */
const wallpapers = new Map<LookId, string>()

async function wallpaperOf($: Engine, id: LookId, file: string) {
  const kept = wallpapers.get(id)

  if (kept !== undefined) {
    return kept
  }
  const text = await $.fs.read(`${$.plugin.root}/assets/${file}`).catch(() => '')

  if (typeof text !== 'string' || !text.trimStart().startsWith('<svg')) {
    return undefined
  }
  wallpapers.set(id, text)

  return text
}

/** Notes which squares a move changed, so the card can glint them and land Claude's reply a beat later. */
function noteMove(before: readonly (string | number)[], after: readonly (string | number)[]) {
  const cells = after.flatMap((v, i) => (v !== before[i] ? [i] : []))
  const reply = cells.length > 1 ? (cells.find(i => after[i] === 'O') ?? null) : null
  mod.fresh = { at: Date.now(), cells, reply }
}

async function writeFile($: Engine, list: readonly SavedPrompt[]) {
  await $.fs.write(mod.filePath, serializePrompts(mod.intro, list))
  mod.lastMtime = (await $.fs.stat(mod.filePath)).mtimeMs
}

async function applyLook($: Engine, id: LookId) {
  if (!mod.useThemes) {
    return
  }
  const theme = themeOf(id)

  if (theme === undefined) {
    await $.theme.clear()

    return
  }

  try {
    await $.theme.set(theme.args)
  } catch (error) {
    // An older app that takes no `style`: the colors and picture alone.
    $.ui.log(`prompt-deck: ${String(error)}`)
    await $.theme.set(theme.bare)
  }
}

async function poll($: Engine, isFull = true) {
  const stat = await $.fs.stat(mod.filePath).catch(() => undefined)

  if (stat === undefined) {
    // Deleted by hand: start again from the starter set.
    mod.intro = STARTER_INTRO
    await writeFile($, STARTER)
    await update($, prompts, () => [...STARTER])

    return
  }

  if (stat.mtimeMs !== mod.lastMtime) {
    mod.lastMtime = stat.mtimeMs
    const parsed = parsePrompts(await $.fs.read(mod.filePath))
    mod.intro = parsed.intro
    await update($, prompts, () => parsed.prompts)
  }

  // A look picked in another session reaches this one too, unless Prompt Deck is off.
  if (!isFull) {
    return
  }

  if ((await $.store.get('off')) === true) {
    return
  }
  const stored = await $.store.get('look')
  const current = await read($, look)

  if (isLookId(stored) && stored !== current) {
    await update($, look, () => stored)
    await applyLook($, stored)
  }
}

async function send($: Engine, index: number) {
  const prompt = (await read($, prompts))[index]

  if (prompt === undefined) {
    return
  }

  if (mod.isBusy) {
    $.ui.toast(`"${prompt.title}" is queued. It sends when Claude finishes.`)
  }
  await update($, sent, () => index)
  mod.sentTimer?.cancel()
  mod.sentTimer = $.clock.after(SENT_MS, () => {
    update($, sent, now => (now === index ? null : now)).catch(() => undefined)
  })

  try {
    const result = await $.prompt.submit({ text: prompt.text, asUser: true })

    if (result.drop !== undefined) {
      throw new Error('dropped')
    }
  } catch {
    const filled = await $.prompt.fill({ text: prompt.text }).catch(() => undefined)
    $.ui.toast(
      filled?.isFilled === true
        ? `"${prompt.title}" is in the message box. Press Enter to send.`
        : `Couldn't send "${prompt.title}".`,
    )
  }
}

async function startEdit($: Engine, index: number) {
  const list = await read($, prompts)
  const prompt = list[index]
  mod.draft = {}
  await update($, editing, () =>
    prompt === undefined
      ? { index: -1, title: '', text: '', isArmed: false }
      : { index, title: prompt.title, text: prompt.text, isArmed: false },
  )
}

async function save($: Engine) {
  const open = await read($, editing)

  if (open === null) {
    return
  }
  const title = (mod.draft.title ?? open.title).trim()
  const text = (mod.draft.text ?? open.text).trim()

  if (title === '' || text === '') {
    $.ui.toast('A prompt needs a title and some text.')

    return
  }
  const list = await read($, prompts)
  const next =
    open.index < 0 || open.index >= list.length
      ? [...list, { title, text }]
      : list.map((one, i) => (i === open.index ? { title, text } : one))
  await writeFile($, next)
  await update($, prompts, () => next)
  await update($, editing, () => null)
  mod.draft = {}
}

async function remove($: Engine) {
  const open = await read($, editing)

  if (open === null || open.index < 0) {
    return
  }

  if (!open.isArmed) {
    await update($, editing, now => (now === null ? null : { ...now, isArmed: true }))

    return
  }
  const list = await read($, prompts)
  const next = list.filter((_, i) => i !== open.index)
  await writeFile($, next)
  await update($, prompts, () => next)
  await update($, editing, () => null)
  mod.draft = {}
}

async function cancel($: Engine) {
  mod.draft = {}
  await update($, editing, () => null)
}

async function pickLook($: Engine, id: LookId) {
  if (!mod.useThemes) {
    $.ui.toast("Themes are switched off in Prompt Deck's settings.")
  }
  // The same look again changes nothing, so nothing redraws.
  if ((await read($, look)) !== id) {
    await update($, look, () => id)
  }
  await $.store.set('look', id)
  await applyLook($, id)
}

/** Turns Prompt Deck off: the pane closes, Claude's own look returns, and new sessions stay quiet. */
async function turnOff($: Engine) {
  await $.store.set('off', true)
  await $.ui.close({ id: PANE }).catch(() => undefined)

  if (mod.useThemes && (await read($, look)) !== 'default') {
    await $.theme.clear()
  }
  $.ui.toast('Prompt Deck is off. Type /prompts on to bring it back.')
}

/** Turns Prompt Deck back on: the pane opens and the picked look returns. */
async function turnOn($: Engine) {
  await $.store.set('off', false)
  await $.ui.open({ id: PANE, title: TITLE, columns: 60 })
  await applyLook($, await read($, look))
}

/** What a press on a tile does, by the id the tile reported. */
async function act($: Engine, id: string) {
  const [kind, arg = ''] = id.split(':')
  const n = Number(arg)

  if (kind === 'new') {
    await startEdit($, -1)
  } else if (kind === 'send') {
    await send($, n)
  } else if (kind === 'edit') {
    await startEdit($, n)
  } else if (kind === 'mode') {
    // Edit on the prompts row: a tap on a chip opens it in the editor until Done.
    await update($, editMode, wasOn => !wasOn)
  } else if (kind === 'ttt') {
    const before = (await read($, game)).ttt.board
    const next = await update($, game, g => ({ ...g, kind: 'ttt' as const, ttt: arg === 'new' ? newTtt(g.ttt) : playTtt(g.ttt, n) }))
    noteMove(arg === 'new' ? next.ttt.board : before, next.ttt.board)
  } else if (kind === 'sdk') {
    mod.fresh = { at: 0, cells: [], reply: null }
    await update($, game, g => ({
      ...g,
      kind: 'sudoku' as const,
      sudoku: arg === 'new' ? newSudoku() : selectCell(g.sudoku, n),
    }))
  } else if (kind === 'game' && arg === 'swap') {
    mod.fresh = { at: 0, cells: [], reply: null }
    await update($, game, g => ({ ...g, kind: g.kind === 'ttt' ? ('sudoku' as const) : ('ttt' as const) }))
  } else if (kind === 'num') {
    const before = (await read($, game)).sudoku.cells
    const next = await update($, game, g => ({ ...g, kind: 'sudoku' as const, sudoku: placeDigit(g.sudoku, n) }))
    noteMove(before, next.sudoku.cells)
  } else if (kind === 'look' && isLookId(arg)) {
    await pickLook($, arg)
  } else if (kind === 'off') {
    await turnOff($)
  } else if (kind === 'theme') {
    // The header's theme pill: on to the next theme in the gallery's order.
    const current = await read($, look)
    const at = LOOK_ORDER.indexOf(current)
    await pickLook($, LOOK_ORDER[(at + 1) % LOOK_ORDER.length] ?? 'default')
  }
}

/** Short prompt text for a tile, on one line. */
const preview = (text: string) => {
  const flat = text.replace(/\s+/g, ' ').trim()

  return flat.length > 160 ? `${flat.slice(0, 159).trimEnd()}…` : flat
}

export const register: Register = (on, options) => {
  mod.openOnStart = options.openOnStart !== false
  mod.useThemes = options.themes !== false

  on('session.start', async ($, e, next) => {
    try {
      const home = (await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE')) ?? ''
      mod.filePath = `${home}/.claude/prompt-deck/prompts.md`
      mod.shownPath = home === '' ? mod.filePath : '~/.claude/prompt-deck/prompts.md'

      if (!(await $.fs.exists(mod.filePath))) {
        mod.intro = STARTER_INTRO
        await writeFile($, STARTER)
      }
      mod.lastMtime = -1
      await poll($)
      await loadArt($).catch(() => undefined)

      const isOff = (await $.store.get('off')) === true
      const measured = await $.store.get('cellRatio')

      if (isCellRatio(measured)) {
        await update($, cellRatio, () => measured)
      }
      const stored = await $.store.get('look')
      const id = isLookId(stored) ? stored : 'default'
      await update($, look, () => id)

      if (id !== 'default' && !isOff) {
        await applyLook($, id)
      }
      await $.command.register({
        name: 'prompts',
        description: 'Open Prompt Deck; /prompts off turns it off, /prompts on back on',
      })

      if (!isOff && mod.openOnStart) {
        void $.ui.open({ id: PANE, title: TITLE, columns: 60 })
      }

      mod.poller?.cancel()
      mod.ticks = 0
      mod.poller = $.clock.every(POLL_MS, () => {
        mod.ticks += 1
        poll($, mod.ticks % STORE_EVERY === 0).catch(() => undefined)
      })
    } catch (error) {
      $.ui.log(`prompt-deck: ${String(error)}`)
    }

    return next(e)
  })

  on('command.run', { command: 'prompts' }, async ($, e) => {
    if (e.args.trim().toLowerCase() === 'off') {
      await turnOff($)

      return { text: 'Prompt Deck is off. Type /prompts on to bring it back.' }
    }
    await turnOn($)

    return { text: 'Prompt Deck is on.' }
  })


  on('turn.start', ($, e, next) => {
    if (e.agentId === undefined) {
      mod.isBusy = true
    }

    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) {
      mod.isBusy = false
    }

    return next(e)
  })

  // Each tile's region reports its own presses here.
  on('ui.message', async ($, e, next) => {
    const data = e.data

    if (typeof data === 'object' && data !== null && 'press' in data && typeof data.press === 'string') {
      await act($, data.press)
    }

    // The probe's height in lines: the desktop's cell shape, kept for the next session too.
    if (typeof data === 'object' && data !== null && 'cell' in data) {
      const rows = (data.cell as { rows?: unknown } | null)?.rows
      const ratio = typeof rows === 'number' ? (rows + 0.5) / PROBE_TALL : undefined
      const was = await read($, cellRatio)

      if (isCellRatio(ratio) && (was === null || Math.abs(was - ratio) > 0.0005)) {
        await update($, cellRatio, () => ratio)
        await $.store.set('cellRatio', ratio)
      }
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const scene = e.props.plugin === PLUGIN ? backdropOf(e.props.scene) : undefined

    if (scene === undefined || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const source = await wallpaperOf($, scene.id, scene.file)

    if (source === undefined) {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    const still = <Svg source={source} alt={scene.alt} />

    // An app from before shaders shows the wallpaper still.
    return Shader === undefined ? still : <Shader module="./flow.ts">{still}</Shader>
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Input } = $.ui.resolve(e)
    const list = await read($, prompts)
    const open = await read($, editing)
    const lookId = await read($, look)
    const lk = lookOf(lookId)
    const accent = lk.accent

    // Minimized to a widget: titles at a glance, nothing to press.
    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column" gap="xs" padding="sm">
          <Text size="footnote" weight="semibold">
            {TITLE}
          </Text>
          {list.slice(0, 4).map(prompt => (
            <Text size="footnote" dimColor wrap="truncate-end">
              {prompt.title}
            </Text>
          ))}
        </Box>
      )
    }

    const editor =
      open === null ? null : (
        <Box key="editor" flexDirection="column" gap="sm" borderStyle="round" borderColor={e.surface === 'desktop' ? `${EMBER}66` : accent} padding="md">
          <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap={1}>
            <Text weight="semibold">{open.index < 0 ? 'New prompt' : 'Edit prompt'}</Text>
            <Text size="caption" dimColor wrap="truncate-end">
              Saved to {mod.shownPath}
            </Text>
          </Box>
          <Input
            key="title"
            placeholder="Short title, like Run the tests"
            value={open.title}
            autoFocus
            submitLabel="save"
            onInput={value => {
              mod.draft.title = value
            }}
            onSubmit={value => {
              mod.draft.title = value

              return save($)
            }}
          />
          <Input
            key="text"
            placeholder="What Claude gets when you tap it"
            rows={5}
            value={open.text}
            submitLabel="save"
            onInput={value => {
              mod.draft.text = value
            }}
            onSubmit={value => {
              mod.draft.text = value

              return save($)
            }}
          />
          <Box flexDirection="row" gap={1} flexWrap="wrap" justifyContent="flex-end">
            {open.index >= 0 && (
              <Button
                key="delete"
                label={open.isArmed ? 'Press again to delete' : 'Delete'}
                dimColor={!open.isArmed}
                onPress={() => remove($)}
              />
            )}
            <Button key="cancel" label="Cancel" onPress={() => cancel($)} />
            <Button key="save" variant="primary" label="Save" onPress={() => save($)} />
          </Box>
        </Box>
      )

    if (e.surface === 'desktop') {
      const { Svg } = $.ui.resolve(e)
      // The pane's scrollbar takes about two columns of the width it reports.
      const C = Math.max(30, (e.props.bodyColumns ?? 60) - SCROLLBAR)
      const isTwoUp = C >= 46
      const g = await read($, game)
      const sentIndex = await read($, sent)
      const isEditMode = await read($, editMode)
      const art = mod.art
      const gap = (lines: number) => <Box height={lines} />
      /**
       * A clear layer over its control that reports a full click as `press`.
       *
       * It fills the control's own box, picture and all, in pixels: a box laid
       * over it at 100% of its height, and in it the Client from a height of
       * 0 lines grown to fill. A count of lines would miss, since a line on the
       * desktop is not the 22 pixels the kit draws by and each picture
       * stretches to its box's width; a "100%" Client would be drawn zero lines
       * tall, as the desktop sizes one by percent only under a box with a
       * height of its own. The 0 is that height; flexGrow takes it to the
       * picture's.
       */
      const hit = (key: string, press: string, columns: number | string = '100%') => (
        <Box position="absolute" top={0} left={0} width={columns} height="100%" flexDirection="column">
          {h('Client', { key, module: './hit.tsx', props: { press }, width: columns, height: 0, flexGrow: 1 })}
        </Box>
      )
      /** Words laid over a picture, centred down its height. */
      const over = (left: number, right: number, words: JSX.Element) => (
        <Box position="absolute" top={0} left={0} width="100%" height="100%" flexDirection="row" alignItems="center" paddingLeft={left} paddingRight={right}>
          {words}
        </Box>
      )

      /** A small pill: its picture, its words, its press. Width from its words. */
      const pill = (
        key: string,
        press: string,
        label: string,
        spec: { icon: GlyphName | null; logo?: string; hasChevron?: boolean; isSolid?: boolean; isRinged?: boolean },
      ) => {
        const columns = Math.ceil(PILL_TEXT_LEFT + [...label].length * 0.82 + (spec.hasChevron ? 3.5 : 2))

        return (
          <Box key={key} width={columns} flexShrink={0} flexDirection="column">
            <Svg source={pillSvg({ columns, ...spec })} alt={label} />
            {over(
              PILL_TEXT_LEFT,
              spec.hasChevron ? 3 : 1,
              <Text
                size="footnote"
                weight={spec.isSolid || spec.isRinged ? 'semibold' : 'medium'}
                wrap="truncate-end"
                {...(spec.isSolid ? { color: '#ffffff' } : { hover: { color: EMBER } })}
              >
                {label}
              </Text>,
            )}
            {hit(`${key}-hit`, press, columns)}
          </Box>
        )
      }

      // Header: the P mark and name, then the theme in use and Off.
      const mark = art['brand/pd-mark']
      const header = (
        <Box key="head" width={C} flexDirection="row" alignItems="center">
          {mark !== undefined && <Svg source={mark} alt="Prompt Deck" width={22} height={22} />}
          {mark !== undefined && <Box width={1} />}
          <Box flexGrow={1} flexShrink={1} minWidth={0}>
            <Text weight="semibold" wrap="truncate-end">
              {TITLE}
            </Text>
          </Box>
          {pill('theme', 'theme', lk.label, {
            icon: null,
            ...(art[`themes/${lookId}-logo`] === undefined ? {} : { logo: art[`themes/${lookId}-logo`] }),
            hasChevron: true,
          })}
          <Box width={1} />
          {pill('off', 'off', 'Off', { icon: 'power' })}
        </Box>
      )

      // Hero: how many prompts are saved, in one big ember number.
      const hero = (
        <Box key="hero" width={C} flexDirection="column">
          <Svg
            source={heroSvg(C, list.length, C < 44)}
            alt={`Quick prompts: ${list.length} saved ${list.length === 1 ? 'prompt' : 'prompts'}`}
          />
        </Box>
      )

      // The prompt chips: two to a row when there is room, every chip one width.
      const cw = isTwoUp ? Math.floor((C - 1) / 2) : C
      const chip = (i: number) => {
        const prompt = list[i]

        if (prompt === undefined) {
          return null
        }
        const isSent = sentIndex === i && !isEditMode

        return (
          <Box key={`chip-${i}`} width={cw} flexShrink={0} flexDirection="column">
            <Svg source={chipSvg(cw, iconFor(prompt.title), isEditMode ? 'edit' : isSent ? 'sent' : 'rest')} alt={prompt.title} />
            {over(
              CHIP_TEXT_LEFT,
              CHIP_TEXT_RIGHT,
              <Text weight="medium" wrap="truncate-end" {...(isSent ? { color: '#ffffff' } : { hover: { color: EMBER } })}>
                {prompt.title}
              </Text>,
            )}
            {hit(`tile-${i}`, isEditMode ? `edit:${i}` : `send:${i}`, cw)}
          </Box>
        )
      }
      const perRow = isTwoUp ? 2 : 1
      const chipRows: number[][] = []

      for (let i = 0; i < list.length; i += perRow) {
        chipRows.push(Array.from({ length: Math.min(perRow, list.length - i) }, (_, k) => i + k))
      }
      const chips = (
        <Box key="chips" width={C} flexDirection="column">
          {chipRows.map((row, r) => (
            <Box key={`row-${r}`} flexDirection="column">
              {r > 0 && gap(STEP_Y)}
              <Box width={C} flexDirection="row" gap={C - perRow * cw}>
                {row.map(i => chip(i))}
              </Box>
            </Box>
          ))}
        </Box>
      )
      // Under the chips: a new prompt, and Edit (Done while editing).
      const promptTools = (
        <Box key="tools" width={C} flexDirection="row" justifyContent="space-between" alignItems="center">
          {pill('new', 'new', 'New prompt', { icon: 'plus' })}
          {list.length > 0 && pill('mode', 'mode:edit', isEditMode ? 'Done' : 'Edit', isEditMode ? { icon: 'check', isSolid: true } : { icon: 'pencil' })}
        </Box>
      )

      // The game card: one picture, and a clear layer that knows its squares.
      const isFresh = Date.now() - mod.fresh.at < GLINT_MS
      const draw: GameDraw = {
        kind: g.kind,
        board: g.ttt.board,
        winLine: g.ttt.line,
        winner: g.ttt.winner,
        score: g.ttt.score,
        givens: g.sudoku.givens,
        cells: g.sudoku.cells,
        selected: g.sudoku.selected,
        clashes: [...clashes(g.sudoku.cells)],
        isSolved: g.sudoku.isSolved,
        moves: g.sudoku.moves,
        fresh: isFresh ? mod.fresh.cells : [],
        reply: isFresh ? mod.fresh.reply : null,
      }
      const idle =
        g.kind === 'ttt'
          ? g.ttt.board.flatMap((m, i) => (m !== '' || g.ttt.winner !== null ? [`ttt:${i}`] : []))
          : [
              ...g.sudoku.givens.flatMap((v, i) => (v > 0 || g.sudoku.isSolved ? [`sdk:${i}`] : [])),
              ...(g.sudoku.selected === null ? ['num:1', 'num:2', 'num:3', 'num:4', 'num:0'] : []),
            ]
      // The card's height in lines, from its picture and the desktop's cell: the
      // clear layer fills the picture, and finds a square from this figure.
      const gameRows = linesOf(gameLayout(C, g.kind).hh, (await read($, cellRatio)) ?? CELL_RATIO)
      const gameCard = (
        <Box key="game-card" width={C} flexDirection="column">
          <Svg
            source={gameSvg(C, draw)}
            alt={g.kind === 'ttt' ? `Tic-tac-toe against Claude: ${g.ttt.board.map(m => m || '·').join('')}` : 'A 4 by 4 sudoku'}
          />
          <Box position="absolute" top={0} left={0} width={C} height="100%" flexDirection="column">
            {h('Client', {
              key: 'game',
              module: './game.tsx',
              props: { hits: gameHits(C, g.kind), idle, accent: EMBER, size: { columns: C, rows: gameRows } },
              width: C,
              height: 0,
              flexGrow: 1,
            })}
          </Box>
        </Box>
      )

      // The probe: a clear picture one column wide and PROBE_TALL units down,
      // stretched to that column, with a region over it that reports its height
      // in lines. That count is the desktop's cell shape, which the game card
      // needs to find a square. Clipped to nothing, it takes no room.
      const probe = (
        <Box key="probe" position="absolute" top={0} left={0} width={1} height={0} overflow="hidden">
          <Box width={1} flexDirection="column">
            <Svg source={PROBE_SVG} alt="" />
            <Box position="absolute" top={0} left={0} width="100%" height="100%" flexDirection="column">
              {h('Client', { key: 'cell', module: './cell.tsx', width: '100%', height: 0, flexGrow: 1 })}
            </Box>
          </Box>
        </Box>
      )

      // Themes: Claude's own look as a pill, the twelve others as covers, four to a row.
      const perLine = C >= 40 ? 4 : 3
      const tw = Math.floor((C - (perLine - 1)) / perLine)
      const themed = LOOKS.filter(one => one.id !== 'default')
      const coverRows: (typeof themed)[] = []

      for (let k = 0; k < themed.length; k += perLine) {
        coverRows.push(themed.slice(k, k + perLine))
      }
      const cover = (one: (typeof themed)[number]) => {
        const isSel = one.id === lookId

        return (
          <Box key={`cover-${one.id}`} width={tw} flexGrow={1} flexDirection="column">
            <Svg source={coverSvg(tw, art[`themes/${one.id}`], isSel)} alt={`${one.label} theme${isSel ? ', in use' : ''}`} />
            {gap(0.25)}
            <Text size="caption" weight={isSel ? 'semibold' : 'medium'} wrap="truncate-end" hover={{ color: EMBER }} {...(isSel ? {} : { dimColor: true })}>
              {one.label}
            </Text>
            {hit(`look-${one.id}`, `look:${one.id}`)}
          </Box>
        )
      }
      const themesKey = `${C}|${lookId}|${perLine}|${mod.artRev}`
      const themes =
        mod.themes?.key === themesKey
          ? mod.themes.node
          : (() => {
              const node = (
        <Box key="themes" width={C} flexDirection="column">
          <Box width={C} flexDirection="row" alignItems="center">
            <Box flexGrow={1} flexShrink={1} minWidth={0} flexDirection="row" gap={1}>
              <Text weight="semibold">Themes</Text>
              {C >= 46 && (
                <Text size="footnote" dimColor wrap="truncate-end">
                  restyle the whole app
                </Text>
              )}
            </Box>
            {pill('reset', 'look:default', 'Claude', {
              icon: null,
              ...(art['themes/default-logo'] === undefined ? {} : { logo: art['themes/default-logo'] }),
              isRinged: lookId === 'default',
            })}
          </Box>
          {gap(STEP_Y)}
          {coverRows.map((row, r) => (
            <Box key={`covers-${r}`} flexDirection="column">
              {r > 0 && gap(STEP_Y)}
              <Box width={C} flexDirection="row" gap={1}>
                {row.map(one => cover(one))}
                {Array.from({ length: perLine - row.length }, (_, k) => (
                  <Box key={`spare-${k}`} width={tw} flexGrow={1} />
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      )
              mod.themes = { key: themesKey, node }

              return node
            })()

      return (
        <Box flexDirection="column">
          {header}
          {gap(SECTION_Y)}
          {hero}
          {gap(SECTION_Y)}
          {chips}
          {list.length > 0 && gap(STEP_Y + 0.125)}
          {editor ?? promptTools}
          {gap(SECTION_Y + 0.25)}
          {gameCard}
          {gap(SECTION_Y + 0.25)}
          {themes}
          {gap(SECTION_Y)}
          {probe}
        </Box>
      )
    }

    // Surfaces without regions of their own: the same prompts as plain buttons.
    return (
      <Box flexDirection="column" gap="sm">
        {editor}
        <Box flexDirection="row" justifyContent="space-between">
          <Text bold color={accent}>
            {TITLE}
          </Text>
          <Box flexDirection="row" gap={1}>
            <Button key="new" label="+ New" hotkey="n" onPress={() => startEdit($, -1)} />
            <Button key="off" plain dimColor label="Off" onPress={() => turnOff($)} />
          </Box>
        </Box>
        {list.map((prompt, i) => (
          <Box key={`row-${i}`} flexDirection="row" gap={1}>
            <Button
              key={`send-${i}`}
              label={prompt.title}
              {...(i < 9 ? { hotkey: String(i + 1) } : {})}
              onPress={() => {
                void send($, i)
              }}
            />
            <Button key={`edit-${i}`} plain dimColor label="Edit" onPress={() => startEdit($, i)} />
          </Box>
        ))}
        <Text dimColor>Editable by hand: {mod.shownPath}</Text>
      </Box>
    )
  })
}
