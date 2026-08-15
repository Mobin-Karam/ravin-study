# Feature Reference — v8

## Learner Dashboard

The extension recognizes Ravin's Moodle dashboard and builds a dedicated viewport-sized learning surface from the existing page data. It reads course cards, progress bars and recently accessed activities already present in the page; it does not invent server progress.

Features:

- Continue Learning from local video history
- current time/duration and watched percentage when a saved lesson is available
- My Courses cards with Ravin progress
- Recently Accessed list
- Upcoming/timeline summary when rendered by Moodle
- study time today
- total saved note count
- due flashcard count
- quick search across visible courses/recent activity
- links back to Ravin's real course/activity URLs
- no document scroll on normal desktop layouts

## Course Hub

On `/course/view.php?id=…` the Course Hub uses the real Ravin course index.

- course progress and completed/remaining counts
- Continue Learning to the first incomplete video lesson
- searchable course content
- collapsible sections
- completed state from Moodle
- local partial watch progress for started videos
- Today metrics
- course note access
- due flashcards
- internal list scrolling rather than whole-page scrolling

## Watch Workspace

### Core playback
- YouTube-style bottom control chrome with auto-hide
- play/pause
- single-click play/pause and double-click seek
- press-and-hold temporary speed boost (configurable 1.5×–3×)
- modern settings sheet instead of a permanently crowded toolbar
- Theater mode that collapses the lesson sidebar and expands the stage
- Playback Stats overlay: source resolution, playback rate, buffer ahead, decoded/dropped frames and browser network hints when available
- custom seek timeline
- buffered progress
- hover time preview
- volume/mute
- playback speed 0.25×–3×
- one-tap 1× / 1.25× / 1.5× / 2× presets
- repeat-current-lesson toggle
- 10/20/30 minute sleep timer
- Media Session/hardware media-key handlers when the browser supports them
- current chapter and resolution overlay
- learner-defined intro/outro boundaries with contextual Skip Intro / Next Lesson button
- caption size 80/100/120/140%
- configurable skip amount: 5 / 10 / 15 / 30 seconds
- fullscreen
- Picture-in-Picture

### Continuity
- per-lesson resume position
- remembered speed
- remembered volume
- local playlist progress
- lesson position in the course
- remaining watch time adjusted for playback speed
- estimated finish clock time
- pause on tab hidden
- optional auto-next
- prefetch next lesson

### Study tools
- timestamp note
- question capture
- bookmarks
- timeline note/question/important/revisit markers
- user chapters
- previous/next chapter
- A–B loop
- frame stepping
- screenshot current frame
- video zoom 100–200%
- mirror
- fit/cover
- restart
- timestamp links
- keyboard shortcut help

### Transcript
- uses real `<track>` / TextTrack captions when available
- search
- clickable cues
- active cue highlight
- cue follow while open
- empty state when no captions exist

## Sidebar

Tabs are kept to a small set of learning jobs:

- **Playlist** — course navigation and progress
- **Notes** — Quick Capture and full notes
- **Transcript** — caption-based transcript (optional)
- **Markers** — chapters, bookmarks and annotations
- **Review** — flashcards and end-of-lesson review

Sections in the playlist are collapsible. The current section stays expanded by default.

## Notes

- local-first Markdown
- lesson/course/custom pages
- search, tags, pin, duplicate, delete
- Edit / Split / Preview
- outline and backlinks
- Obsidian wikilinks
- Obsidian-style callouts
- code blocks and copy buttons
- shell/terminal blocks
- tasks and tables
- YAML frontmatter
- timestamps that seek the current video
- Markdown import/export
- JSON backup
- draggable floating launcher on lesson pages

## Technical-study blocks

Insert helpers include lab, warning, exam point, definition, question, try-later, terminal, tool, port/service and vulnerability blocks.

## Review and learning loop

- end-of-lesson reflection
- local flashcard creation
- due-card queue
- Again / Hard / Good / Easy
- local study-time tracking

## Localization

- Persian built in and default
- English built in
- full RTL/LTR direction switching
- custom JSON language packs
- generated ChatGPT translation prompt contains the current v8 key schema
- missing custom strings fall back to built-in strings

## Theme

- **Light is the default**
- Dark is optional
- Auto can follow the browser/system/site condition
- selecting Light also asks the Ravin page to use its light Bootstrap theme while the extension is active

## v8 Player UI/UX additions

- Player settings are split into **Playback / View / Study / Advanced** tabs rather than one long scrolling menu.
- The settings sheet uses physical player geometry instead of RTL-dependent logical positioning, preventing it from sliding beneath the course sidebar.
- The sheet measures available stage width/height when opened and clamps itself inside the video area on laptops and small screens.
- Mobile/narrow watch layouts start with the course sidebar hidden; the learner can reveal it from the header when needed.
- Double-click seek produces left/right visual feedback similar to modern streaming players.
- At lesson end, the video stage shows an **Up Next** experience with Replay, Review lesson, Play next, and autoplay controls.
- During active playback, player controls and cursor move out of the way until the learner interacts again.
