<p align="center">
  <img src="https://raw.githubusercontent.com/Nishant2116/prompt-deck/readme-media/banner.png" alt="Prompt Deck: your saved prompts, one tap from the chat" width="100%">
</p>

<p align="center">
  <img alt="Version 0.9.0" src="docs/badge-version.png" height="28">&nbsp;
  <a href="LICENSE"><img alt="MIT license" src="docs/badge-license.png" height="28"></a>&nbsp;
  <img alt="A Claude Code plugin" src="docs/badge-plugin.png" height="28">
</p>

<p align="center">
  <b>A pane beside the chat in the Claude desktop app</b> that holds the prompts you keep retyping.<br>
  Tap one and it is sent. Play a round while Claude works. Restyle the whole app with a moving theme.
</p>

<p align="center">
  <a href="https://github.com/Nishant2116/prompt-deck/releases/download/v0.8.0/prompt-deck-promo.mp4">
    <img src="https://raw.githubusercontent.com/Nishant2116/prompt-deck/readme-media/preview.webp" alt="Prompt Deck in action: saved prompts, the thirteen theme wallpapers, the Claude app with the pane docked beside the chat, the games, and the Prompt Deck mark" width="100%">
  </a>
  <br>
  <sub><a href="https://github.com/Nishant2116/prompt-deck/releases/download/v0.8.0/prompt-deck-promo.mp4">Watch the 53-second video</a> (MP4, with sound) · <a href="https://github.com/Nishant2116/prompt-deck/releases/download/v0.8.0/prompt-deck-promo-reel.mp4">vertical cut for phones</a></sub>
</p>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Nishant2116/prompt-deck/readme-media/features-dark.png">
  <img src="https://raw.githubusercontent.com/Nishant2116/prompt-deck/readme-media/features-light.png" alt="Five features: tap to send, a plain Markdown file, a game card, an off switch and 13 moving themes" width="100%">
</picture>

## Install

Prompt Deck installs straight from this GitHub repository, which is its own plugin marketplace. There is no store listing to wait for: add the repository once and you get every release from here.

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

The installer may say two options are not set yet. They are the two settings under [Turning it off](#turning-it-off), and both start switched on, so there is nothing to set.

The pane opens in every new session. In a session that was already open, run `/reload-plugins`.

### Update

New versions are published here: each one lands on `main` with a note on the [Releases](https://github.com/Nishant2116/prompt-deck/releases) page. To get the latest, from a shell:

```bash
claude plugin marketplace update prompt-deck
claude plugin update prompt-deck@prompt-deck
```

Then start a new session, or run `/reload-plugins` in one that is open.

## Themes that move

<p align="center">
  <img src="https://raw.githubusercontent.com/Nishant2116/prompt-deck/readme-media/themes.png" alt="The 13 moving themes: Aurora, Lava Lamp and Ocean Tide, then Claude, Marigold, Peach Haze, Glacier, Sage, Pixel Quest, Mainframe, Lo-fi Dusk, Deep Space and Neon City" width="100%">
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

Every surface in the pane (the count, each prompt chip, the pills, the game card, the theme covers) is one SVG picture from `hooks/kit.ts`, laid in the pane's flow so it keeps its own shape at any cell size, with the app's own text over it and a clear Client region on top that fills the picture and takes the press (`hooks/hit.tsx`, and `game.tsx` for the board, which finds a square using the cell shape that `hooks/cell.tsx` measures). Theme covers and logos live in `assets/themes/`, the P mark in `assets/brand/`; the moving scenes behind the chat are in `hooks/scenes.ts`. Prompts are sent with `$.prompt.submit`, falling back to `$.prompt.fill`.

</details>

## Privacy and what it touches

Prompt Deck makes **no network requests**. It has no server, account, analytics or telemetry, and nothing it reads leaves your machine through the plugin. It runs as one hooks module (`hooks/hooks.json` loads `hooks/register.tsx`).

### What it registers

- **The pane** beside the chat (the prompt chips, game card and theme covers).
- **A `/prompts` slash command** with `on` and `off`. See "Slash commands" below.
- **Theme changes** through the app's theme API (`$.theme.set` and `$.theme.clear`).
- **Settings** in the plugin's own local store in Claude: your theme pick, whether the pane is on or off, the game state, and the shape of the app's text cells as the pane measured it, so a tap lands on the square under it.
- **Turn events.** It listens for the start and end of Claude's turns only to know whether Claude is busy, so a tapped prompt can wait. It does not read or keep the text of the conversation.

### What it reads

- **Your prompts file.** It finds `~/.claude/prompt-deck/prompts.md` in your home folder (it reads the `HOME` environment variable, or `USERPROFILE` on Windows, only to build that path). It checks the file's modified time every few seconds to pick up edits.
- **Its own art.** The theme covers, logos and the P mark are SVG files it reads from `assets/` inside the plugin.

### What it writes

- **`~/.claude/prompt-deck/prompts.md`**, your saved prompts, a plain Markdown file. It writes it when you press **New prompt**, **Edit** or delete in the pane, and when it creates the starter file because none exists yet. No other tool runs or obeys that file; only Prompt Deck reads it, and the text in it is only ever sent as a prompt when you tap it.
- Settings in the plugin's local store (above). It writes no other files.

### What it sends, and where

Its only outward action is putting a prompt into **your own chat** when you tap a prompt chip:

- `$.prompt.submit` sends the prompt as a message from you. If Claude is busy, the prompt waits and sends when the turn ends.
- If the app refuses that, it falls back to `$.prompt.fill`, which only puts the text into the message box for you to send with Enter.

What goes in is the text of the prompt you tapped, exactly as written in `prompts.md`. Nothing is added to it: no file contents, conversation text, paths or other data. Because it makes no network requests, it sends nothing anywhere else.

### Slash commands

The mod registers `/prompts` but never runs a slash command itself, and never submits one on your behalf. `/prompts` does something only when you type it: `/prompts` or `/prompts on` opens the pane, `/prompts off` closes it and restores Claude's look. (A prompt you save that happens to start with `/` is sent exactly like any other prompt, only when you tap it.) The test file runs `/prompts` to test it; that is the only place a command is run by code.

### What it changes in the app

While a theme is on, it changes the app's colors (light and dark) and the backdrop behind the chat. **Off**, `/prompts off`, or the **Claude** pill clears the theme and puts Claude's own look back. The **Let Prompt Deck theme the app** setting turns theming off altogether.

## License

MIT
