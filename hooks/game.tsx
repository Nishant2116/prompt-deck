import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

// The game card's clear layer. The card itself is one picture the pane draws
// (board, marks, words, buttons); this layer lies over it, finds which square
// or button a click lands on from the same layout, as shares of the card's
// width and height, and rings the one under the pointer.

type Hit = { id: string; x: number; y: number; w: number; hh: number }
type Props = {
  hits: Hit[]
  /** Hits that do nothing now (a filled square, a given number): no ring, no press. */
  idle: string[]
  accent: string
  /**
   * The card's size in cells, from its picture. The surface reports the
   * region in whole cells, rounded down, which would skew every hit below
   * the first row; absent, the measured size stands in.
   */
  size?: { columns: number; rows: number }
}
type State = { over: string | null; down: string | null }

const REST: State = { over: null, down: null }

/** The card's size in cells: as drawn when the hooks module says so, else as measured. */
const sizeOf = (p: Props, s: ClientSurface<State>) => ({
  columns: p.size?.columns ?? s.columns,
  rows: p.size?.rows ?? s.rows,
})

const hitAt = (p: Props, s: ClientSurface<State>, e: ClientPointerEvent): string | null => {
  const { columns, rows } = sizeOf(p, s)

  if (columns <= 0 || rows <= 0) {
    return null
  }
  const u = (e.fine?.x ?? e.x + 0.5) / columns
  const v = (e.fine?.y ?? e.y + 0.5) / rows
  const found = p.hits.find(r => u >= r.x && u < r.x + r.w && v >= r.y && v < r.y + r.hh)

  return found === undefined || p.idle.includes(found.id) ? null : found.id
}

/** The hits of a card this wide, kept for the press handler to read. */
const latest = new WeakMap<object, Props>()

const Game: ClientModule<Props, State> = (p, s) => {
  const { Box } = s.elements
  const st = s.state ?? REST
  latest.set(s, p)

  s.onPointer(e => {
    const now = latest.get(s) ?? p
    const was = s.state ?? REST

    if (e.type === 'leave') {
      if (was.over !== null || was.down !== null) {
        s.setState(REST)
      }

      return
    }
    const id = hitAt(now, s, e)

    if (e.type === 'enter' || e.type === 'move') {
      if (id !== was.over) {
        s.setState({ ...was, over: id })
      }

      return
    }

    if (e.type === 'down') {
      if (e.button === 'left') {
        s.setState({ ...was, down: id })
      }

      return
    }

    if (id !== null && id === was.down) {
      s.post({ press: id })
    }
    s.setState({ ...was, down: null })
  })

  const over = p.hits.find(r => r.id === st.over && !p.idle.includes(r.id))
  const { columns, rows } = sizeOf(p, s)

  return (
    <Box width={s.columns} height={s.rows}>
      {over !== undefined && (
        <Box
          position="absolute"
          left={over.x * columns}
          top={over.y * rows}
          width={Math.max(1, over.w * columns)}
          height={Math.max(1, over.hh * rows)}
          borderStyle="round"
          borderColor={st.down === over.id ? p.accent : `${p.accent}99`}
          backgroundColor={st.down === over.id ? `${p.accent}24` : `${p.accent}10`}
        />
      )}
    </Box>
  )
}

export default Game
