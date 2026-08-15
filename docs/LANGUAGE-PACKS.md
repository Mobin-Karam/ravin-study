# Custom language packs

Ravin Study Companion 7.0 includes Persian and English. Persian is the default and uses RTL layout.

You can add another language without modifying JavaScript files.

## Recommended flow

1. Open the extension toolbar popup.
2. Open the **Language** tab.
3. Enter the language name, for example `Kurdish Sorani`.
4. Click **Copy translation prompt**.
5. Open ChatGPT and paste the prompt.
6. ChatGPT should return JSON only.
7. Copy that JSON.
8. Paste it into the extension's language JSON box.
9. Click **Validate & save language**.
10. The extension validates the pack, stores it locally, adds it to the language selector, and switches to it.

## Language-pack shape

```json
{
  "code": "ku",
  "name": "Kurdish Sorani",
  "nativeName": "کوردی سۆرانی",
  "direction": "rtl",
  "strings": {
    "app.name": "..."
  }
}
```

The generated prompt contains the complete required string list, including the current v8 watch-workspace, video-player, notes, review and settings strings. Do not manually remove keys. Placeholders such as `{{count}}`, `{{time}}`, `{{title}}`, and `{{file}}` must remain unchanged.

`direction` must be either `rtl` or `ltr`.

Custom language packs are saved in browser extension storage. They are included in the extension's full JSON backup but are not uploaded anywhere by the extension.

If a custom pack is missing a string, the interface falls back to English for that string instead of breaking the UI.
