# Video Workspace — v8

## Screen model

Desktop Watch Mode is designed as one browser viewport:

```text
┌──────────────────────────────────────────────────────────────────────┐
│ R+   Section / Lesson                         Study   Notes  Sidebar  │
├──────────────────────────────────────────────┬───────────────────────┤
│                                              │ Playlist / Notes /    │
│                                              │ Transcript / Markers  │
│                VIDEO STAGE                   │ / Review              │
│                 (black)                      │                       │
│                                              │                       │
│  ▶  ───────────────●────────────  08:42/15:20│                       │
├──────────────────────────────────────────────┤                       │
│ Lesson title · 57% watched · 04:23 left      │                       │
│ Previous   Note   Bookmark               Next│                       │
└──────────────────────────────────────────────┴───────────────────────┘
```

The document body is fixed and hidden behind this workspace. Only long internal lists scroll.

## Why the player stays black in Light mode

The surrounding course UI is light for readability and consistency with the default page theme, while the video stage remains black so the media itself has stable contrast and the overlaid controls stay legible.

## Visible controls vs advanced controls

The visible player row keeps media actions only: play, skip, time, volume, speed, captions, settings, PiP and fullscreen. Notes/bookmarks remain in the lesson action row and sidebar, so the player chrome feels like a real media player rather than a developer toolbar. Advanced study tools live in the settings sheet.

## Time logic

`remaining real time = (duration - currentTime) / playbackRate`

So a learner watching at 2× sees an estimated remaining time based on actual wall-clock time, not raw video duration. The finish estimate is `now + remaining real time`.

## Transcript behavior

The transcript reads browser `TextTrack` caption/subtitle cues. It does not perform speech-to-text and does not send audio to an external service. Cues can be searched and clicked to seek the video.

## Hidden-tab behavior

When enabled, playing video pauses when the tab becomes hidden. It does not automatically restart when the learner returns; this avoids surprise audio and false watch-time accumulation.

## Progress storage

For each course/lesson the extension stores local playback position, duration, speed, volume, bookmarks, annotations and chapters. Moodle completion remains controlled by Ravin.


## Modern player interactions added in v8

- **Press and hold the video** to temporarily boost playback speed; release to return to the previous speed. The boost rate is configurable.
- **Theater mode** uses the full workspace width while keeping the lesson context available.
- **Repeat lesson** restarts the same video when it ends.
- **Sleep timer** pauses playback after 10, 20, or 30 minutes.
- **Media Session** connects play/pause/seek/previous/next handlers to supported hardware/media keys.
- **Skip Intro / Next Lesson** can appear contextually after the learner marks an intro end or outro start. These markers are local and never alter Ravin content.
- **Playback Stats** is an optional overlay intended for troubleshooting and technical learners. It uses browser-exposed values only; unavailable metrics show `—`.
- **Caption sizing** changes browser cue styling without changing the actual subtitle track.
- Player settings expose source resolution as information only; the extension does not claim to switch quality when Ravin provides only one source.

## Control hierarchy

The design intentionally avoids showing every feature at once:

1. **Always visible when controls are open:** play, skip, time, volume, speed, captions, settings, PiP, fullscreen.
2. **Lesson actions under the video:** previous, note, bookmark, next.
3. **Settings sheet:** speed presets, skip interval, repeat, autoplay-next, hold-to-speed, caption size, sleep timer, A–B loop, zoom and study tools.
4. **Command palette (`Ctrl/Cmd+K`):** player settings, captions, repeat, theater, playback stats, speed presets and lesson navigation.

This keeps the normal flow close to YouTube while preserving the study-specific functions.

## Settings-sheet placement fix in v8

The player control row is intentionally LTR because media controls and timelines follow media-player conventions even when the surrounding interface is Persian/RTL. The settings content itself remains RTL in Persian.

Earlier versions used a logical `inset-inline-end` anchor on an RTL settings element. That could resolve from the wrong edge and place the panel underneath the right-side course panel. v8 anchors the panel to the **physical right edge of the settings trigger**, measures the actual video-stage room before opening, and constrains width/height to the available space.

This separation keeps both goals intact:

- Persian content reads naturally in RTL.
- Player geometry behaves predictably like a modern video player.
