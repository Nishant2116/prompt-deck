import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

// A clear layer over one drawn control (a prompt chip, a pill, a theme cover):
// it fills the control's box exactly, draws nothing of its own and reports a
// full click, down and up inside it, as the control's press. The control's
// hover look comes from the pane's own keyed Box around it, so nothing here
// redraws while the pointer moves.

type Props = { press: string }
type State = { isDown: boolean }

// The surface reports the region's size in whole cells, rounded down, so the
// region reaches up to a cell past them; a size of 0 means none measured yet.
const inside = (s: ClientSurface<State>, e: ClientPointerEvent) => {
  const x = e.fine?.x ?? e.x + 0.5
  const y = e.fine?.y ?? e.y + 0.5
  const isWithin = (at: number, cells: number) => at >= 0 && (cells <= 0 || at < cells + 1)

  return isWithin(x, s.columns) && isWithin(y, s.rows)
}

const Hit: ClientModule<Props, State> = (p, s) => {
  const { Box } = s.elements

  s.onPointer(e => {
    const was = s.state ?? { isDown: false }

    if (e.type === 'down') {
      if (e.button === 'left' && inside(s, e)) {
        s.setState({ isDown: true })
      }

      return
    }

    if (e.type === 'up') {
      if (was.isDown && inside(s, e)) {
        s.post({ press: p.press })
      }
      s.setState({ isDown: false })
    } else if (e.type === 'leave' && was.isDown) {
      s.setState({ isDown: false })
    }
  })

  return <Box width={s.columns} height={s.rows} />
}

export default Hit
