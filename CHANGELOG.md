# Changelog

## 8.0.0

- Fixed the RTL player-settings positioning bug that could place the gear menu under the right lesson/sidebar area.
- Rebuilt player settings into four focused tabs: Playback, View, Study, and Advanced.
- Added stage-width-aware settings sizing so the menu stays inside the video area on smaller layouts.
- Added YouTube-style double-click seek feedback on the left/right sides of the video.
- Added a modern end-of-lesson Up Next overlay with Replay, Review lesson, Play next, and an autoplay toggle/countdown.
- Improved control auto-hide/cursor behavior and refined the player control density.
- Preserved the light course shell, no-document-scroll watch workspace, Persian-first RTL, transcript, chapters, markers, notes, flashcards, A-B loop, screenshots, zoom, theater mode, media keys, and custom language packs.

## 7.0.0

### Modern YouTube-style player
- Simplified the visible player chrome to media-first actions: play, seek, time, volume, speed, captions, settings, PiP and fullscreen.
- Added a modern settings sheet with speed presets, configurable skip interval, repeat, autoplay-next, hold-to-speed, caption sizing, sleep timer, A–B loop, zoom and advanced study tools.
- Added press-and-hold temporary speed boost with a configurable 1.5×–3× boost rate.
- Added Theater mode that collapses the course sidebar and expands the player to the full learner workspace width.
- Added optional Playback Stats with resolution, playback rate, buffer ahead, decoded/dropped frames and browser network hints when available.
- Added repeat-current-lesson and 10/20/30-minute sleep timer controls.
- Added Media Session integration for supported hardware/media play, pause, seek, previous and next controls.
- Added current-chapter and source-resolution overlays.
- Added learner-defined intro/outro markers with contextual Skip Intro and Next Lesson actions.
- Added 80/100/120/140% caption-size controls.
- Added speed, captions, repeat, theater and playback-stat actions to the command palette.
- Added volume arrows, captions, repeat, theater, playback stats, Home/End and expanded shortcut help.

### UI/UX
- Kept the course/dashboard shell light by default while preserving a black media stage for video contrast.
- Reduced visible player clutter by keeping notes/bookmarks in the lesson action row and sidebar instead of the video chrome.
- Improved compact control hit areas, auto-hide behavior, settings grouping, contextual overlays and mobile responsiveness.
- The full learner Watch view remains viewport-sized with internal scrolling only for long lesson/note/transcript lists.

## 6.0.0

### Full learner surfaces
- Added a fixed, no-document-scroll Learning Dashboard for the Ravin Moodle `میز کار` page.
- Added Continue Learning, course progress, recent activity, timeline summary, study time, notes and due-card metrics.
- Added a full Course Hub for course landing pages with searchable/collapsible sections and local partial watch progress.
- Light is now the default extension/page theme.

### Watch UX
- Changed the surrounding Watch interface from dark-first to light-first while keeping the video stage black.
- Added a compact lesson context bar under the player with watched percentage, speed-adjusted remaining time and estimated finish time.
- Moved previous/next lesson navigation to the lesson context bar to reduce header clutter.
- Added collapsible playlist sections and per-lesson watch-progress bars.
- Added a caption-based Transcript tab with search, clickable cues and active-cue following.
- Added buffering feedback.
- Added optional pause-on-hidden-tab behavior.
- Collapsed the volume slider until hover/focus to make the player controls less crowded.

### Settings/localization
- Added settings for full dashboard, full course hub, hidden-tab pause, transcript panel and finish-time display.
- Added Persian and English strings for all v6 features; custom language packs fall back safely for missing strings.
- Backup payload version is now 6.

## 5.0.0
- Rebuilt Watch Mode as a compact fixed-viewport player.
- Added custom SVG player controls, zoom, configurable skip intervals, marker sidebar and improved typography/RTL.

## 4.0.0
- Added Quick Capture, command palette, study tracking, end-of-lesson review, local flashcards, chapters and timeline annotations.
