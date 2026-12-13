<p align="center">
  <img src="docs/banner.png" alt="Prompt Deck: your saved prompts, one tap from the chat" width="100%">
</p>

<p align="center">
  <img alt="Version 0.8.0" src="docs/badge-version.svg" height="28">&nbsp;
  <a href="LICENSE"><img alt="MIT license" src="docs/badge-license.svg" height="28"></a>&nbsp;
  <img alt="A Claude Code plugin" src="docs/badge-plugin.svg" height="28">
</p>

<p align="center">
  <b>A pane beside the chat in the Claude desktop app</b> that holds the prompts you keep retyping.<br>
  Tap one and it is sent. Play a round while Claude works. Restyle the whole app with a moving theme.
</p>

<p align="center">
  <a href="https://github.com/Nishant2116/prompt-deck/releases/download/v0.8.0/prompt-deck-promo.mp4">
    <img src="docs/preview.gif" alt="Prompt Deck in action: saved prompts, the Claude app with the pane docked beside the chat, a game of tic-tac-toe, and the Prompt Deck mark" width="100%">
  </a>
  <br>
  <sub><a href="https://github.com/Nishant2116/prompt-deck/releases/download/v0.8.0/prompt-deck-promo.mp4">Watch the 53-second video</a> (MP4, with sound) · <a href="https://github.com/Nishant2116/prompt-deck/releases/download/v0.8.0/prompt-deck-promo-reel.mp4">vertical cut for phones</a></sub>
</p>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/features-dark.png">
  <img src="docs/features-light.png" alt="Five features: tap to send, a plain Markdown file, a game card, an off switch and 13 moving themes" width="100%">
</picture>

## Install

**In the Claude desktop app:** click **+** next to the prompt box, then **Plugins**, **Add marketplace**, enter `Nishant2116/prompt-deck`, and **Add plugin**.

**At the prompt of a terminal session:**

```
/plugin install prompt-deck --marketplace Nishant2116/prompt-deck
```

Answer `y` to add the marketplace, then press Enter for the user scope.

**From a shell:**

```bash
claude plugin install prompt-deck --marketplace Nishant2116/prompt-deck
```

The pane opens in every new session. In a session that was already open, run `/reload-plugins`.

## Themes that move

<p align="center">
  <img src="docs/themes.png" alt="The 13 moving themes: Aurora, Lava Lamp and Ocean Tide, then Claude, Marigold, Peach Haze, Glacier, Sage, Pixel Quest, Mainframe, Lo-fi Dusk, Deep Space and Neon City" width="100%">
</p>

Each theme sets the app's colors for light and dark mode, its message bubbles, and a slow scene behind the chat that the panels frost over. Pick one from the covers at the bottom of the pane, or step through them with the theme pill in the header; the **Claude** pill brings back the app's own look. Motion stops when your system asks for reduced motion, and your pick carries over to new sessions.

## Your prompts, in a plain file

```markdown
## Continue

Continue with the next step.

## Run the tests

Run the tests and fix any failures.
```

They live in `~/.claude/prompt-deck/prompts.md`. Each `## Title` line starts a prompt, and everything under it, up to the next `## ` line, is the text that gets sent, across as many lines as you like. Add, edit and delete from the pane (**New prompt**, or **Edit** and then a chip) or in any editor: the pane picks up changes within a few seconds. Text above the first heading is kept as notes, a `## ` inside a code fence stays part of its prompt, and deleting the file brings back the five starters.

While Claude is busy, a tapped prompt waits and sends when the turn ends.

## Play while Claude works

One card, two games. **Tic-tac-toe** against Claude, which looks ahead to the end of every game and never loses (a draw is a good result), and a **4×4 sudoku** with a number pad and clashes in red. The round **⇄** button swaps them and **↻** starts a new round; every move glints, and Claude's reply lands a beat after yours.

## Turning it off

- **For now:** press **Off** in the pane's header, or type `/prompts off`. The pane closes, Claude's own look comes back, and new sessions stay quiet. Type `/prompts on` (or just `/prompts`) to bring it back.
- **Settings:** two switches in Claude's plugin settings (the `/config` menu in a terminal session): **Open Prompt Deck when a session starts** and **Let Prompt Deck theme the app**.
- **The whole plugin:** turn it off in Claude's Plugins screen, or from a shell:

  ```bash
  claude plugin disable prompt-deck@prompt-deck
  ```

  `claude plugin enable prompt-deck@prompt-deck` turns it back on, and `claude plugin uninstall prompt-deck@prompt-deck` removes it.

<details>
<summary><b>Where it works</b></summary>

<br>

The widget and themes draw in the Claude desktop app's Code tab. A terminal session's fullscreen layout and the phone apps show the same prompts as plain buttons, without the games or themes.

</details>

<details>
<summary><b>Develop</b></summary>

<br>

```bash
git clone https://github.com/Nishant2116/prompt-deck.git
cd prompt-deck
claude plugin validate .
claude plugin test .
claude --plugin-dir .
```

Every surface in the pane (the count, each prompt chip, the pills, the game card, the theme covers) is one SVG picture from `hooks/kit.ts`, laid in the pane's flow so it keeps its own shape at any cell size, with the app's own text over it and a clear Client region on top that takes the press (`hooks/hit.tsx`, and `game.tsx` for the board). Theme covers and logos live in `assets/themes/`, the P mark in `assets/brand/`; the moving scenes behind the chat are in `hooks/scenes.ts`. Prompts are sent with `$.prompt.submit`, falling back to `$.prompt.fill`.

</details>

## Privacy and what it touches

Prompt Deck runs entirely on your machine and makes **no network requests**. It never sends your prompts or anything else anywhere.

- **Your prompts file.** It reads and writes one file, `~/.claude/prompt-deck/prompts.md`, and checks its modified time every few seconds to pick up your edits. It reads `HOME` (or `USERPROFILE` on Windows) only to find that file.
- **Its own art.** It reads the theme covers and the P mark from its own `assets/` folder inside the plugin.
- **Settings.** Your theme pick, whether the pane is on or off, and the game state are kept in the plugin's own local storage in Claude.
- **The app's look.** A theme changes Claude's colors through the app's theme setting; **Off** or `/prompts off` puts Claude's own look back.
- **The chat.** It puts a prompt into the chat only when you tap that prompt.

## License

MIT
