# Ravin Study Companion

Ravin Study Companion is a local-first WebExtension for **Chrome/Chromium, Edge, Brave and Firefox** that turns Ravin Academy into a compact learner workspace while leaving Ravin/Moodle authentication, access rules, lesson URLs and server-side completion tracking in place.

> Independent community project. Not affiliated with Ravin Academy.

## Version 8.0.0 — YouTube-style Player UX

v8 keeps the learner dashboard, course hub, local-first notes, transcript and study tools, then focuses on the parts that make the lesson player feel like a real modern video product:

- **Fixed player-settings geometry** — the settings sheet is anchored physically to the player controls, so Persian/RTL no longer makes the sheet slide under the right course sidebar.
- **Tabbed player settings** — Playback / View / Study / Advanced keeps the gear menu compact instead of one very long developer-style list.
- **YouTube-like double-click seek feedback** — animated side feedback appears exactly where the learner double-clicked.
- **Modern Up Next end screen** — replay, review, next lesson, and an autoplay toggle/countdown stay inside the video stage.
- **Cleaner auto-hide behavior** — the cursor and controls get out of the way during playback and return as soon as the learner interacts.


1. **Learning Dashboard** — the normal Moodle `میز کار` becomes a fixed, light, no-document-scroll dashboard with Continue Learning, course progress, recent activity, upcoming items, study time, notes and due flashcards.
2. **Course Hub** — a course landing page becomes a fixed course workspace with progress, Continue Learning, searchable/collapsible sections, per-lesson watch progress, course notes and review stats.
3. **Watch Workspace** — the lesson page becomes a YouTube-style study player: black video stage, light surrounding interface, compact lesson context row, playlist/notes/transcript/markers/review sidebar, timeline annotations and advanced study tools.

The **default page theme is Light**. Persian remains the default extension language and uses full RTL layout; English is built in and custom ChatGPT-generated language packs are supported.

## What v8 includes

### Dashboard and course pages

- fixed `100dvh` learner surfaces; the normal document does not need to scroll on desktop
- light theme by default even when the operating system prefers dark mode
- Continue Learning from the most recently saved lesson/video position
- real Ravin course cards and real progress percentages
- recent Ravin activities
- compact upcoming/timeline summary when available
- study-time, note-count and due-flashcard metrics
- full-screen Course Hub with searchable/collapsible sections
- per-lesson local watch-progress bars in the Course Hub and Watch playlist
- internal scrolling only where long lists need it; not full-page scrolling

### YouTube-style study player

- original Ravin/Video.js `<video>` is reused; no duplicate login or download layer
- full viewport Watch Mode
- light header/sidebar with a black video stage
- auto-hiding controls inside the video
- large paused-state play button
- custom timeline with played + buffered progress
- timestamp hover preview
- bookmark/chapter/note/question/important/revisit markers
- play/pause, configurable ±5/10/15/30 second seek
- volume with compact hover slider
- 0.25×–3× playback speed
- fullscreen and Picture-in-Picture
- resume position, remembered speed and volume
- **remaining real watch time adjusted for playback speed**
- **estimated finish time**
- **automatic pause when the tab becomes hidden**
- buffering indicator
- A–B repeat
- frame stepping
- screenshot current frame
- fit/cover video mode
- mirror mode
- 100–200% video zoom
- restart
- captions toggle when Ravin provides tracks
- timestamp link copy/open
- optional auto-next lesson
- user-created chapters
- chapter jump controls
- **press-and-hold speed boost** on the video (configurable 1.5×–3×)
- **repeat current lesson** without restarting the page
- **sleep timer** presets that pause playback after 10/20/30 minutes
- **Media Session / hardware media-key integration** where supported by the browser
- **current chapter overlay** and source-resolution badge
- **Skip Intro / jump to Next lesson** contextual buttons using learner-defined intro/outro points
- **caption-size controls** (80/100/120/140%)
- **Theater mode** that collapses navigation and gives the player the full workspace width
- **Playback Stats** overlay for resolution, speed, buffer, frames, dropped frames and available network hints
- modern settings sheet with speed presets, skip interval, captions, repeat, sleep, study tools and advanced video actions

### Transcript

If the Ravin video exposes browser caption/subtitle tracks, v8 includes a **Transcript** sidebar tab:

- searchable transcript
- clickable timestamped cues
- current cue highlighting
- automatic cue following while the Transcript tab is open
- graceful empty state if the lesson has no caption track

The extension does not fabricate a transcript when Ravin does not provide captions.

### Notes / knowledge workspace

- floating draggable note launcher on lesson pages
- Quick Capture (`N`) with current video timestamp
- question capture (`Q`)
- note / question / important / revisit types
- lesson page, course page and custom pages
- Edit / Split / Preview
- Markdown autosave
- headings, lists, tasks, tables, links/images, quotes, code fences, Bash blocks, YAML frontmatter
- Obsidian callouts, `[[wikilinks]]`, backlinks and tags
- outline navigation
- technical/cybersecurity note blocks
- clickable video timestamps
- Markdown import/export and full JSON backup

### Review

- end-of-lesson review
- local flashcards
- Again / Hard / Good / Easy review flow
- local study-time tracking

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Space` / `K` | Play / pause |
| `J` / `L` | Configured seek backward / forward |
| `←` / `→` | ±5 seconds |
| `Shift` + arrows | ±15 seconds |
| `N` | Quick note |
| `Shift+N` | Full notes |
| `Q` | Question |
| `B` | Bookmark |
| `S` | Screenshot |
| `F` | Fullscreen |
| `Shift+T` | Theater mode |
| `I` | Playback stats |
| `C` | Captions |
| `R` | Repeat lesson |
| `↑` / `↓` | Volume ±5% |
| `P` | Picture-in-Picture |
| `M` | Mute |
| `[` / `]` | Slower / faster |
| `,` / `.` | Previous / next frame |
| `Alt` + arrows | Previous / next user chapter |
| `+` / `-` | Video zoom |
| `Ctrl/Cmd+0` | Reset video zoom |
| Hold pointer on video | Temporary speed boost |
| `Home` / `End` | Start / end of video |
| `Ctrl/Cmd+K` | Command palette |

Shortcuts are ignored while typing in inputs, textareas, selects or content-editable areas.

## Project layout

```text
ravin-study-companion/
├── manifest.json
├── content/
│   ├── main.js
│   ├── markdown.js
│   └── styles.css
├── shared/
│   └── i18n.js
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── icons/
├── docs/
├── scripts/
│   ├── check.sh
│   └── package.sh
└── .github/workflows/package.yml
```

No npm install or build step is required.

## Install locally

### Chrome / Chromium / Brave / Edge

1. Extract the release ZIP.
2. Open `chrome://extensions` (or the equivalent extensions page).
3. Enable **Developer mode**.
4. Choose **Load unpacked**.
5. Select the folder containing `manifest.json`.
6. Reload any open Ravin tabs.

### Firefox — temporary development install

1. Extract the source/release ZIP.
2. Open `about:debugging#/runtime/this-firefox`.
3. Choose **Load Temporary Add-on**.
4. Select `manifest.json`.
5. Reload Ravin.

The included XPI is unsigned. Public/permanent Firefox distribution requires Mozilla signing.

See `docs/INSTALL.md` and `docs/INSTALL-fa.md` for shareable GitHub instructions.

## Data and privacy

The extension has no backend and no analytics. Notes, settings, custom language packs, video positions, bookmarks, chapters, flashcards and study data are stored in browser extension storage. Use Settings → Data to export a backup.

## Source checks

Run:

```bash
./scripts/check.sh
./scripts/package.sh
```

`check.sh` validates the JavaScript entry points and Manifest JSON. `package.sh` builds the browser ZIP and unsigned Firefox XPI.
