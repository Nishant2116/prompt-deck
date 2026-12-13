import type { ClientModule, ClientPointerEvent, ClientSurface } from 'claude-code'

// A clear layer over one drawn control (a prompt chip, a pill, a theme cover):
// it draws nothing of its own and reports a full click, down and up inside it,
// as the control's press. The control's hover look comes from the pane's own
// keyed Box around it, so nothing here redraws while the pointer moves.

type Props = { press: string }
type State = { isDown: boolean }

const inside = (s: ClientSurface<State>, e: ClientPointerEvent) => {
  const x = e.fine?.x ?? e.x + 0.5
  const y = e.fine?.y ?? e.y + 0.5

  return x >= 0 && y >= 0 && x <= s.columns && y <= s.rows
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
