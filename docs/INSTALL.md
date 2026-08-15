# Installation and sharing guide

## Chrome / Chromium / Brave / Edge

For direct GitHub sharing without a web-store release:

1. Download the latest release ZIP from the repository Releases page.
2. Extract it to a permanent folder.
3. Open `chrome://extensions` (or `edge://extensions`).
4. Enable **Developer mode**.
5. Click **Load unpacked**.
6. Select the extracted folder that contains `manifest.json`.
7. Open `https://training.ravinacademy.com/` and reload the page.

Do not delete or move the extracted folder while the unpacked extension is installed.

For public non-developer distribution, publish the extension through the Chrome Web Store or the appropriate Chromium browser store.

## Firefox

For temporary development/testing:

1. Extract the release ZIP.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…**.
4. Select `manifest.json`.
5. Reload Ravin Academy.

Temporary Firefox add-ons disappear after Firefox restarts.

For permanent sharing, submit/sign the extension through Mozilla Add-ons (AMO). The generated `.xpi` in `dist/` is intentionally unsigned until Mozilla signs it.

## First run

Persian is the default UI language and the extension opens in RTL mode. Click the extension icon to change settings or switch to English.

A short first-run card explains the floating note workspace. The floating **✎** button can be dragged anywhere on the page.

## Adding another language

Open extension settings → **Language** → enter the language name → **Copy translation prompt** → use it in ChatGPT → paste the returned JSON into the extension → **Validate & save language**.

See `LANGUAGE-PACKS.md` for details.

## Updating from an older version

Version 7 continues using the existing local storage keys for notes, custom languages, settings, and video positions. Existing v1/v2 notes should remain available when the same extension ID/profile is upgraded. Always export a full backup before replacing a production build.

After upgrading, reload any already-open Ravin lesson tabs so the v8 no-scroll watch workspace can initialize.
