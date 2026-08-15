# Privacy policy

Ravin Study Companion is designed to be local-first.

## Data stored locally

The extension may store the following in browser extension storage:

- Extension preferences, including interface language and RTL/LTR choice from the selected language pack.
- User-added custom language packs.
- Markdown notes, note titles, tags, pin state, and note relationships.
- Course/lesson identifiers and titles needed to associate notes with Ravin lessons.
- Video resume position, playback rate, volume, user-created video bookmarks, and optional watch-mode preferences.
- Small UI state such as the floating note-button position, panel state, note view, and focus mode.

## Network activity

The extension has no developer-operated backend and sends no analytics or telemetry. It runs only on `training.ravinacademy.com` and does not add third-party tracking requests.

The **Prefetch next lesson** option may ask the browser to prefetch the next Ravin lesson URL from the same Ravin Academy origin. The original Ravin website may perform its own normal network requests independently of this extension.

The custom-language workflow does **not** call ChatGPT automatically. The extension only generates a prompt and copies it when the user asks. The user manually opens ChatGPT, pastes the prompt, and then manually pastes the returned JSON back into the extension.

## Exports and clipboard

When the user clicks a Markdown/backup export button, the extension creates a local file. When the user chooses **Save current frame**, the extension locally draws the current HTML5 video frame to a canvas and downloads a PNG; it does not upload the frame. When the user clicks a copy button, text is copied to the clipboard using browser/page capabilities. These actions happen only after explicit user interaction.

## No sale or sharing

This project does not collect, sell, rent, or share personal data with the developer or third parties.
