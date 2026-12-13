import type { ClientModule } from 'claude-code'

// The pane's probe: a clear region over a picture one column wide and
// PROBE_TALL units down, stretched to that column. Its height in lines is the
// desktop's cell shape (width over line height) times PROBE_TALL, which the
// hooks module needs to turn a picture's height into lines. It draws nothing,
// takes no input, and reports again only when the count changes.

/** The count each instance last reported. */
const reported = new WeakMap<object, number>()

const Cell: ClientModule<null> = (_p, s) => {
  const { Box } = s.elements

  if (s.rows > 0 && reported.get(s) !== s.rows) {
    reported.set(s, s.rows)
    s.post({ cell: { rows: s.rows } })
  }

  return <Box />
}

export default Cell
