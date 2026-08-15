(() => {
  "use strict";
  const ext = typeof browser !== "undefined" ? browser : chrome;
  const usingBrowserPromises = typeof browser !== "undefined";
  const SETTINGS_KEY = "rse.settings.v1";
  const LANGUAGES_KEY = "rse.languages.v1";
  const NOTES_KEY = "rse.notes.v1";
  const UI_KEY = "rse.ui.v1";
  const VIDEO_KEY = "rse.video.v1";
  const STUDY_KEY = "rse.study.v1";

  const defaults = {
    enabled: true,
    redesign: true,
    courseOverview: true,
    dashboardMode: true,
    courseHubMode: true,
    compactIndex: true,
    stickyLessonBar: true,
    notesEnabled: true,
    reopenNotes: true,
    pauseWhileNoting: false,
    defaultNoteView: "split",
    dockSide: "right",
    noteFontSize: "medium",
    videoEnabled: true,
    restoreVideo: true,
    prefetchNext: true,
    rememberSpeed: true,
    showBookmarks: true,
    watchMode: true,
    playlistSidebar: true,
    autoplayNext: false,
    doubleClickSeek: true,
    screenshotEnabled: true,
    frameStepEnabled: true,
    quickCapture: true,
    commandPalette: true,
    timelineAnnotations: true,
    chapterTools: true,
    endLessonReview: true,
    studyTracking: true,
    compactPlayer: true,
    autoHideControls: true,
    singleClickPlay: true,
    hoverTimePreview: true,
    pauseOnHidden: true,
    transcriptPanel: true,
    showFinishTime: true,
    holdToSpeed: true,
    speedBoostRate: "2",
    repeatLesson: false,
    mediaSession: true,
    currentChapterOverlay: true,
    captionSize: "100",
    sleepTimerEnabled: true,
    ambientPlayer: true,
    skipSeconds: "10",
    theme: "light",
    language: "fa"
  };

  let settings = { ...defaults };
  let customLanguages = {};
  let notes = {};

  const storageGet = async (keys) => {
    if (usingBrowserPromises) return ext.storage.local.get(keys);
    return new Promise((resolve, reject) => ext.storage.local.get(keys, (result) => {
      const err = chrome.runtime.lastError;
      if (err) reject(err); else resolve(result);
    }));
  };
  const storageSet = async (items) => {
    if (usingBrowserPromises) return ext.storage.local.set(items);
    return new Promise((resolve, reject) => ext.storage.local.set(items, () => {
      const err = chrome.runtime.lastError;
      if (err) reject(err); else resolve();
    }));
  };
  const storageRemove = async (keys) => {
    if (usingBrowserPromises) return ext.storage.local.remove(keys);
    return new Promise((resolve, reject) => ext.storage.local.remove(keys, () => {
      const err = chrome.runtime.lastError;
      if (err) reject(err); else resolve();
    }));
  };

  const t = (key, vars = {}) => window.RSEI18n.t(key, vars, settings.language || "fa", customLanguages);
  const currentPack = () => window.RSEI18n.getPack(settings.language || "fa", customLanguages);

  const localize = () => {
    const pack = currentPack();
    document.documentElement.lang = pack.code || settings.language || "fa";
    document.documentElement.dir = pack.direction || "rtl";
    const theme = settings.theme || "light";
    const dark = theme === "dark" || (theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("rse-popup-dark", dark);
    document.documentElement.classList.toggle("rse-popup-light", !dark);
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  };

  const showSaved = () => {
    const el = document.getElementById("save-indicator");
    el.textContent = t("common.saved");
    clearTimeout(el.__timer);
    el.__timer = setTimeout(() => { el.textContent = ""; }, 1200);
  };

  const saveSettings = async () => {
    await storageSet({ [SETTINGS_KEY]: settings });
    showSaved();
  };

  const populateLanguageSelect = () => {
    const select = document.getElementById("language-select");
    if (!select) return;
    const selected = settings.language || "fa";
    select.textContent = "";

    const builtinGroup = document.createElement("optgroup");
    builtinGroup.label = t("language.builtin");
    Object.values(window.RSEI18n.BUILTIN).forEach((pack) => {
      const option = document.createElement("option");
      option.value = pack.code;
      option.textContent = `${pack.nativeName} — ${pack.name}`;
      builtinGroup.append(option);
    });
    select.append(builtinGroup);

    const customPacks = Object.values(customLanguages || {});
    if (customPacks.length) {
      const customGroup = document.createElement("optgroup");
      customGroup.label = t("language.custom");
      customPacks.sort((a, b) => a.nativeName.localeCompare(b.nativeName)).forEach((pack) => {
        const option = document.createElement("option");
        option.value = pack.code;
        option.textContent = `${pack.nativeName} — ${pack.name}`;
        customGroup.append(option);
      });
      select.append(customGroup);
    }
    select.value = selected in window.RSEI18n.BUILTIN || customLanguages[selected] ? selected : "fa";
  };

  const downloadText = (name, content, type = "application/json;charset=utf-8") => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const bindTabs = () => {
    document.querySelector(".tabs").addEventListener("click", (event) => {
      const tab = event.target.closest("[data-tab]");
      if (!tab) return;
      document.querySelectorAll(".tab").forEach((el) => el.classList.toggle("active", el === tab));
      document.querySelectorAll(".tab-panel").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === tab.dataset.tab));
    });
  };

  const bindSettings = () => {
    document.querySelectorAll("[data-setting]").forEach((input) => {
      const key = input.dataset.setting;
      if (input.id === "language-select") return;
      if (input.type === "checkbox") input.checked = !!settings[key];
      else input.value = settings[key] ?? defaults[key] ?? "";
      input.addEventListener("change", async () => {
        settings[key] = input.type === "checkbox" ? input.checked : input.value;
        await saveSettings();
        if (key === "theme") localize();
      });
    });

    const languageSelect = document.getElementById("language-select");
    languageSelect.addEventListener("change", async () => {
      settings.language = languageSelect.value;
      await saveSettings();
      localize();
      populateLanguageSelect();
      bindSettingLabelsOnly();
    });
  };

  const bindSettingLabelsOnly = () => {
    document.querySelectorAll("[data-setting]").forEach((input) => {
      const key = input.dataset.setting;
      if (input.id === "language-select") return;
      if (input.type === "checkbox") input.checked = !!settings[key];
      else input.value = settings[key] ?? defaults[key] ?? "";
    });
  };

  const setLanguageStatus = (message, type = "") => {
    const box = document.getElementById("language-status");
    box.textContent = message;
    box.className = `status-box${type ? ` ${type}` : ""}`;
  };

  const bindLanguageTools = () => {
    document.getElementById("copy-language-prompt").addEventListener("click", async () => {
      const languageName = document.getElementById("language-name").value.trim();
      if (!languageName) {
        setLanguageStatus(t("language.missingName"), "error");
        return;
      }
      const prompt = window.RSEI18n.makePrompt(languageName);
      try {
        await navigator.clipboard.writeText(prompt);
        setLanguageStatus(t("language.promptCopied"), "success");
      } catch {
        const ta = document.getElementById("language-json");
        ta.value = prompt;
        ta.focus();
        ta.select();
        document.execCommand("copy");
        ta.value = "";
        setLanguageStatus(t("language.promptCopied"), "success");
      }
    });

    document.getElementById("save-language-pack").addEventListener("click", async () => {
      try {
        const raw = JSON.parse(document.getElementById("language-json").value.trim());
        const pack = window.RSEI18n.normalizePack(raw);
        customLanguages[pack.code] = pack;
        settings.language = pack.code;
        await storageSet({ [LANGUAGES_KEY]: customLanguages, [SETTINGS_KEY]: settings });
        populateLanguageSelect();
        localize();
        setLanguageStatus(`${t("language.savedPack")} · ${pack.nativeName} · ${pack.direction === "rtl" ? t("language.directionRtl") : t("language.directionLtr")}`, "success");
      } catch (error) {
        setLanguageStatus(`${t("language.invalidPack")}: ${error.message}`, "error");
      }
    });

    document.getElementById("delete-language-pack").addEventListener("click", async () => {
      const code = settings.language;
      if (!customLanguages[code]) return;
      delete customLanguages[code];
      settings.language = "fa";
      await storageSet({ [LANGUAGES_KEY]: customLanguages, [SETTINGS_KEY]: settings });
      populateLanguageSelect();
      localize();
      setLanguageStatus(t("common.done"), "success");
    });
  };

  const bindDataTools = () => {
    document.getElementById("note-count").textContent = String(Object.keys(notes).length);
    document.getElementById("export-backup").addEventListener("click", async () => {
      const all = await storageGet([SETTINGS_KEY, LANGUAGES_KEY, NOTES_KEY, UI_KEY, VIDEO_KEY, STUDY_KEY]);
      const payload = { exportedAt: new Date().toISOString(), version: 7, ...all };
      downloadText(`ravin-study-companion-backup-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(payload, null, 2));
    });
    document.getElementById("export-all-md").addEventListener("click", () => {
      const content = Object.values(notes)
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
        .map((note) => `<!-- ${note.title || "Untitled"} -->\n\n${note.content || ""}`)
        .join("\n\n---\n\n");
      downloadText(`ravin-all-notes-${new Date().toISOString().slice(0,10)}.md`, content, "text/markdown;charset=utf-8");
    });
    document.getElementById("reset-ui").addEventListener("click", async () => {
      await storageRemove(UI_KEY);
      showSaved();
    });
  };

  const init = async () => {
    const data = await storageGet([SETTINGS_KEY, LANGUAGES_KEY, NOTES_KEY]);
    settings = { ...defaults, ...(data[SETTINGS_KEY] || {}) };
    customLanguages = data[LANGUAGES_KEY] || {};
    notes = data[NOTES_KEY] || {};
    localize();
    populateLanguageSelect();
    bindTabs();
    bindSettings();
    bindLanguageTools();
    bindDataTools();
  };

  init().catch((error) => console.error("[Ravin Study Companion popup]", error));
})();
