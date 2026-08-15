# Testing — v8

## Automated source checks

Run:

```bash
./scripts/check.sh
```

This performs JavaScript syntax checks for:

- `content/main.js`
- `content/markdown.js`
- `shared/i18n.js`
- `popup/popup.js`

and validates `manifest.json`.

## DOM assumptions validated against supplied Ravin markup

The v8 dashboard parser targets the current Moodle markup seen in the supplied dashboard HTML:

- course cards: `[data-region="course-content"][data-course-id]`
- course progress: `.progress-bar[aria-valuenow]`
- recently accessed items: `[data-region="recentlyaccesseditems-view-content"] [role="listitem"]`
- course overview block: `[data-block="myoverview"]`

The Watch/Course Hub code continues using the Ravin course index and the real Video.js/HTML5 `<video>` element.

## Manual regression checklist

### Dashboard
- [ ] Light theme on first install
- [ ] no document scrolling at desktop viewport
- [ ] course cards/progress match Ravin
- [ ] Continue Learning opens a valid Ravin activity
- [ ] recent links work
- [ ] search hides/non-hides items correctly

### Course Hub
- [ ] course progress is correct
- [ ] sections collapse/expand
- [ ] lesson search works
- [ ] partial local watch progress appears
- [ ] course notes open

### Watch Mode
- [ ] no document scrolling
- [ ] video resizes to available viewport
- [ ] controls auto-hide/reveal
- [ ] timeline seek + buffer progress work
- [ ] volume hover slider works
- [ ] resume/time-left/finish-time are correct
- [ ] tab-hidden pause works
- [ ] Transcript works when captions exist and degrades cleanly when absent
- [ ] sidebar tabs, resize and hide/show work
- [ ] previous/next lesson links work
- [ ] bookmarks/chapters/annotations render on timeline
- [ ] screenshot/frame/PiP/fullscreen/zoom/A–B loop work when supported

### RTL/LTR
- [ ] Persian defaults to RTL
- [ ] English switches to LTR
- [ ] custom language direction is honored


## v8 player regression checklist

- [ ] Settings sheet opens/closes without pausing playback unintentionally
- [ ] press-and-hold speed boost returns to the exact previous playback rate
- [ ] release after speed boost does not trigger an accidental play/pause click
- [ ] Repeat restarts the current lesson only when enabled
- [ ] Sleep Timer pauses at the selected timeout and can be cancelled
- [ ] Media Session handlers do not throw when unsupported
- [ ] Theater mode collapses the sidebar and restores normally
- [ ] Playback Stats toggles without blocking player pointer events
- [ ] caption size changes cue text without changing transcript data
- [ ] intro/outro markers persist per lesson and Skip Intro never seeks beyond duration
- [ ] normal page, dashboard and course completion links still use Ravin URLs

The packaging check validates JavaScript syntax and manifest/archive structure. A real signed-browser test on the authenticated Ravin site should still be performed before publishing a public release.

## v8 UI runtime fixture checks

A local Ravin-like lesson DOM was injected into Chromium with extension storage APIs stubbed so the real `content/main.js`, `shared/i18n.js`, `content/markdown.js`, and `content/styles.css` could run together.

Verified at 1440×900, 1024×768, 800×700, 390×844, 390×640, and 320×568:

- Watch Workspace initialized without JavaScript page errors.
- Persian settings tabs rendered as `پخش / نمایش / مطالعه / پیشرفته`.
- English settings tabs rendered as `Playback / View / Study / Advanced`.
- the settings sheet stayed inside the viewport at every tested size.
- the settings sheet had zero horizontal overlap with the desktop course sidebar.
- viewports <= 700px start with the overlay course sidebar hidden so it does not cover player controls.
- the Study settings page switched correctly.
- the v8 Up Next overlay rendered after an ended event.

The final browser test still needs to be repeated on the authenticated production Ravin site before publishing a signed public release, because Moodle/theme updates can change production markup.
