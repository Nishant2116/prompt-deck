import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

// The game card's clear layer. The card itself is one picture the pane draws
// (board, marks, words, buttons); this layer fills it exactly, finds which
// square or button a click lands on from the same layout, as shares of the
// card's width and height, and rings the one under the pointer at the place
// it finds it, so the ring shows what a click would press.

type Hit = { id: string; x: number; y: number; w: number; hh: number }
type Props = {
  hits: Hit[]
  /** Hits that do nothing now (a filled square, a given number): no ring, no press. */
  idle: string[]
  accent: string
  /**
   * The card's size in cells, from its picture and the desktop's cell shape.
   * The surface reports the region in whole cells, rounded down, which would
   * skew every hit below the first row, so this finer figure is used, kept
   * within the whole cells the surface measured.
   */
  size?: { columns: number; rows: number }
}
type State = { over: string | null; down: string | null }

const REST: State = { over: null, down: null }

/** A size in cells: the finer figure, within the cell the surface counted it to. */
const exact = (figure: number | undefined, counted: number): number => {
  if (counted <= 0) {
    return figure ?? 0
  }

  return figure === undefined ? counted + 0.5 : Math.min(counted + 0.999, Math.max(counted, figure))
}

/** The card's size in cells, for finding the square under a pointer. */
export const sizeOf = (size: Props['size'], columns: number, rows: number) => ({
  columns: exact(size?.columns, columns),
  rows: exact(size?.rows, rows),
})

/** The hit at a pointer `fine` position in a region of this size, if any is live there. */
export const hitAt = (p: Props, size: { columns: number; rows: number }, at: { x: number; y: number }): string | null => {
  if (size.columns <= 0 || size.rows <= 0) {
    return null
  }
  const u = at.x / size.columns
  const v = at.y / size.rows
  const found = p.hits.find(r => u >= r.x && u < r.x + r.w && v >= r.y && v < r.y + r.hh)

  return found === undefined || p.idle.includes(found.id) ? null : found.id
}

const pointAt = (e: ClientPointerEvent) => ({ x: e.fine?.x ?? e.x + 0.5, y: e.fine?.y ?? e.y + 0.5 })

/** The props each instance last drew with, for the pointer handler to read. */
const latest = new WeakMap<object, Props>()

const Game: ClientModule<Props, State> = (p, s) => {
  const { Box } = s.elements
  const st = s.state ?? REST
  latest.set(s, p)

  const find = (surface: ClientSurface<State>, e: ClientPointerEvent) => {
    const now = latest.get(surface) ?? p

    return hitAt(now, sizeOf(now.size, surface.columns, surface.rows), pointAt(e))
  }

  s.onPointer(e => {
    const was = s.state ?? REST

    if (e.type === 'leave') {
      if (was.over !== null || was.down !== null) {
        s.setState(REST)
      }

      return
    }
    const id = find(s, e)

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
  const isDown = over !== undefined && st.down === over.id
  const { columns, rows } = sizeOf(p.size, s.columns, s.rows)

  return (
    <Box width="100%" height="100%">
      {over !== undefined && (
        <Box
          key="ring"
          position="absolute"
          left={over.x * columns}
          top={over.y * rows}
          width={over.w * columns}
          height={over.hh * rows}
          borderStyle="round"
          borderColor={isDown ? p.accent : `${p.accent}99`}
          backgroundColor={isDown ? `${p.accent}24` : `${p.accent}10`}
        />
      )}
    </Box>
  )
}

export default Game
