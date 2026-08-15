(() => {
  "use strict";
  if (window.__RSE_V8_LOADED__) return;
  window.__RSE_V8_LOADED__ = true;

  const ext = typeof browser !== "undefined" ? browser : chrome;
  const usingBrowserPromises = typeof browser !== "undefined";
  const STORAGE = {
    settings: "rse.settings.v1",
    languages: "rse.languages.v1",
    notes: "rse.notes.v1",
    video: "rse.video.v1",
    ui: "rse.ui.v1",
    study: "rse.study.v1"
  };
  const DEFAULTS = {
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

  const state = {
    settings: { ...DEFAULTS },
    languages: {},
    notes: {},
    video: {},
    ui: {},
    study: { days: {}, flashcards: [] },
    lesson: null,
    defaultNoteKey: null,
    activeNoteKey: null,
    panel: null,
    editor: null,
    titleInput: null,
    tagsInput: null,
    preview: null,
    noteList: null,
    outline: null,
    backlinks: null,
    saveTimer: null,
    noteDirty: false,
    videoEl: null,
    videoTools: null,
    loop: { a: null, b: null },
    watch: null,
    autoNextTimer: null,
    sessionStartedAt: Date.now(),
    sessionTimer: null,
    studyTimer: null,
    studySaveTimer: null,
    quickCaptureType: "note",
    commandPalette: null,
    controlsHideTimer: null,
    playerChromeVisible: true,
    playerMenu: null,
    dashboard: null,
    courseHub: null,
    resumeFrom: 0,
    wasPlayingBeforeHidden: false,
    speedBoost: { active: false, previousRate: 1, timer: null, suppressClick: false },
    sleepTimer: null,
    sleepTimerEndsAt: 0,
    mediaSessionBound: false
  };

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

  const debounce = (fn, wait = 300) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  const t = (key, vars = {}) => window.RSEI18n.t(key, vars, state.settings.language || "fa", state.languages);
  const pack = () => window.RSEI18n.getPack(state.settings.language || "fa", state.languages);

  const html = (tag, attrs = {}, ...children) => {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (value == null) return;
      if (key === "class") el.className = value;
      else if (key === "text") el.textContent = value;
      else if (key === "html") el.innerHTML = value;
      else if (key === "style") el.setAttribute("style", value);
      else if (key.startsWith("data-") || key.startsWith("aria-") || key === "role" || key === "dir" || key === "lang") el.setAttribute(key, value);
      else if (key in el) el[key] = value;
      else el.setAttribute(key, value);
    });
    children.flat().filter(Boolean).forEach((child) => el.append(child));
    return el;
  };


  const ICONS = {
    play: '<path d="M8 5v14l11-7z"/>',
    pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>',
    back10: '<path d="M11 7 7 3v3.2A8 8 0 1 0 20 12h-2a6 6 0 1 1-10.2-4.3H11V7z"/><path d="M10.2 10.2h1.3v4.1h-1.3zM13.2 10.2h1.3c1.1 0 1.8.8 1.8 2.1 0 1.2-.7 2-1.8 2h-1.3v-4.1zm1.3 3c.4 0 .6-.3.6-.9 0-.7-.2-1-.6-1h-.1v1.9h.1z"/>',
    forward10: '<path d="m13 7 4-4v3.2A8 8 0 1 1 4 12h2a6 6 0 1 0 10.2-4.3H13V7z"/><path d="M8.1 10.2h1.3v4.1H8.1zM11.1 10.2h1.3c1.1 0 1.8.8 1.8 2.1 0 1.2-.7 2-1.8 2h-1.3v-4.1zm1.3 3c.4 0 .6-.3.6-.9 0-.7-.2-1-.6-1h-.1v1.9h.1z"/>',
    volume: '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16 9c1.4 1.4 1.4 4.6 0 6M18.7 6.7c2.9 2.9 2.9 7.7 0 10.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    volumeLow: '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="M16 9c1.4 1.4 1.4 4.6 0 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    mute: '<path d="M4 10v4h4l5 4V6L8 10H4z"/><path d="m17 9 4 6m0-6-4 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    pip: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="12" y="11" width="7" height="5" rx="1"/>',
    note: '<path d="M5 4h11l3 3v13H5z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10h8M8 14h6M15 4v4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    question: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.8 9a2.5 2.5 0 1 1 3.5 2.3c-.9.4-1.3.9-1.3 1.7M12 17h.01" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    bookmark: '<path d="M7 4h10v16l-5-3-5 3V4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    chapter: '<path d="M5 5h14M5 12h14M5 19h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="8" cy="5" r="1.5"/><circle cx="13" cy="12" r="1.5"/><circle cx="10" cy="19" r="1.5"/>',
    loop: '<path d="M7 7h9l-2-2m2 2-2 2M17 17H8l2 2m-2-2 2-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    frameBack: '<path d="M7 5v14M18 6l-8 6 8 6V6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    frameForward: '<path d="M17 5v14M6 6l8 6-8 6V6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M8 9h8v6H8z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    mirror: '<path d="M12 4v16M9 6 4 9v6l5 3V6zm6 0 5 3v6l-5 3V6z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    restart: '<path d="M6 8V4l-3 3 3 3V8a8 8 0 1 1-1.2 8.2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    captions: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 10H8a2 2 0 0 0 0 4h2M17 10h-2a2 2 0 0 0 0 4h2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    screenshot: '<path d="M5 8h3l1.2-2h5.6L16 8h3v10H5V8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    link: '<path d="M9.5 14.5 8 16a3 3 0 0 1-4.2-4.2l3-3A3 3 0 0 1 11 9M14.5 9.5 16 8a3 3 0 0 1 4.2 4.2l-3 3A3 3 0 0 1 13 15M8.5 15.5l7-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    help: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.8 9a2.5 2.5 0 1 1 3.5 2.3c-.9.4-1.3.9-1.3 1.7M12 17h.01" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    settings: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.4 1a8 8 0 0 0-1.8-1L14.4 3h-4.8l-.4 3.1a8 8 0 0 0-1.8 1l-2.4-1-2 3.4L5 11a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.4-1a8 8 0 0 0 1.8 1l.4 3.1h4.8l.4-3.1a8 8 0 0 0 1.8-1l2.4 1 2-3.4L18.9 13a7 7 0 0 0 .1-1z" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>',
    zoomIn: '<circle cx="10" cy="10" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m14 14 5 5M10 7v6M7 10h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    zoomOut: '<circle cx="10" cy="10" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m14 14 5 5M7 10h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    search: '<circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15 15 5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15 4v16" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    command: '<path d="m8 8-4 4 4 4M12 16h7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    exit: '<path d="M10 5H5v14h5M14 8l4 4-4 4M9 12h9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    chevronLeft: '<path d="m14 6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    chevronRight: '<path d="m10 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    check: '<path d="m5 12 4 4 10-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    timer: '<circle cx="12" cy="13" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9 3h6M12 6v2M12 13l3-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    speed: '<path d="M5 16a8 8 0 1 1 14 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="m12 13 4-4M7 17h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    repeat: '<path d="M7 7h9l-2-2m2 2-2 2M17 17H8l2 2m-2-2 2-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 9v6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    quality: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 14v-4h2v4m4 0v-4h2v4m-8-2h2m4 0h2" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
    theater: '<rect x="3" y="6" width="18" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 9h18M7 18v2m10-2v2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    stats: '<path d="M5 19V9m5 10V5m5 14v-7m4 7V3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
  };

  const icon = (name, className = "") => html("span", {
    class: `rse-icon${className ? ` ${className}` : ""}`,
    "aria-hidden": "true",
    "data-rse-icon": name,
    html: `<svg viewBox="0 0 24 24" focusable="false">${ICONS[name] || ICONS.more}</svg>`
  });

  const setIcon = (button, name) => {
    const slot = button?.querySelector?.(".rse-icon");
    if (!slot) return;
    slot.dataset.rseIcon = name;
    slot.innerHTML = `<svg viewBox="0 0 24 24" focusable="false">${ICONS[name] || ICONS.more}</svg>`;
  };

  const sanitizeFilename = (name) => String(name || "note")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ").trim().slice(0, 120) || "note";

  const downloadText = (name, content, type = "text/markdown;charset=utf-8") => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = html("a", { href: url, download: name });
    a.style.display = "none";
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1200);
  };

  const queryParam = (name, url = location.href) => {
    try { return new URL(url).searchParams.get(name); } catch { return null; }
  };

  const isDashboardPage = () => document.body?.id === "page-my-index" || /^\/my\/(?:index\.php)?$/.test(location.pathname);
  const isCourseLandingPage = () => location.pathname.includes("/course/view.php") && !location.pathname.includes("/mod/");

  const findCourseId = () => {
    if (location.pathname.includes("/course/view.php")) return queryParam("id") || "unknown";
    const bodyClass = document.body.className.match(/\bcourse-(\d+)\b/)?.[1];
    if (bodyClass) return bodyClass;
    const courseLink = [...document.querySelectorAll('a[href*="/course/view.php?id="]')].find((a) => queryParam("id", a.href));
    return courseLink ? queryParam("id", courseLink.href) : "unknown";
  };

  const lessonContext = () => {
    const courseId = findCourseId();
    const lessonId = queryParam("id") || document.body.className.match(/\bcmid-(\d+)\b/)?.[1] || "course";
    const activityName = document.querySelector("[data-region='activity-information']")?.getAttribute("data-activityname");
    const title = activityName
      || document.querySelector(".page-header-headings h1")?.textContent?.trim()
      || document.querySelector("#page-header h1")?.textContent?.trim()
      || document.querySelector("h1")?.textContent?.trim()
      || document.title.replace(/\s*\|.*$/, "").trim()
      || "Course notes";
    const crumbs = [...document.querySelectorAll(".breadcrumb-item")].map((el) => el.textContent.trim()).filter(Boolean);
    const currentIndexItem = document.querySelector("#course-index .courseindex-item.pageitem");
    const sectionNode = currentIndexItem?.closest(".courseindex-section")?.querySelector("[data-for='section_title']");
    const section = sectionNode?.textContent?.trim() || (crumbs.length >= 2 ? crumbs.at(-2) : "Course");
    const isResource = location.pathname.includes("/mod/resource/view.php");
    return { courseId, lessonId, title, section, url: location.href, isResource };
  };

  const lessonNoteKey = (ctx = state.lesson) => `${ctx.courseId}:${ctx.isResource ? ctx.lessonId : "course"}`;
  const courseNoteKey = () => `${state.lesson.courseId}:course`;
  const isCurrentCourseNote = (note) => String(note?.courseId) === String(state.lesson.courseId);

  const loadData = async () => {
    const data = await storageGet(Object.values(STORAGE));
    state.settings = { ...DEFAULTS, ...(data[STORAGE.settings] || {}) };
    state.languages = data[STORAGE.languages] || {};
    state.notes = data[STORAGE.notes] || {};
    state.video = data[STORAGE.video] || {};
    state.ui = data[STORAGE.ui] || {};
    state.study = data[STORAGE.study] || { days: {}, flashcards: [] };
    if (!state.study.days) state.study.days = {};
    if (!Array.isArray(state.study.flashcards)) state.study.flashcards = [];
  };

  const saveUI = () => storageSet({ [STORAGE.ui]: state.ui });
  const saveSettingsState = () => storageSet({ [STORAGE.settings]: state.settings });

  const toast = (message) => {
    let box = document.getElementById("rse-toast");
    if (!box) {
      box = html("div", { id: "rse-toast", class: "rse-toast", dir: pack().direction });
      document.body.append(box);
    }
    box.dir = pack().direction;
    box.textContent = message;
    box.classList.add("rse-toast-show");
    clearTimeout(box.__timer);
    box.__timer = setTimeout(() => box.classList.remove("rse-toast-show"), 1800);
  };

  const formatTime = (seconds) => {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const sec = s % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
  };

  const noteTemplate = (ctx) => [
    "---",
    `course: "Ravin ${ctx.courseId}"`,
    `lesson: "${String(ctx.title).replaceAll('"', '\\"')}"`,
    `section: "${String(ctx.section).replaceAll('"', '\\"')}"`,
    `source: "${ctx.url}"`,
    `created: "${new Date().toISOString()}"`,
    "tags:",
    "  - ravin",
    "  - cybersecurity",
    "---",
    "",
    `# ${ctx.title}`,
    "",
    `## ${t("notes.template.keyIdeas")}`,
    "",
    "- ",
    "",
    `## ${t("notes.template.commands")}`,
    "",
    "```bash",
    "",
    "```",
    "",
    `## ${t("notes.template.questions")}`,
    "",
    "- [ ] ",
    ""
  ].join("\n");

  const blankTemplate = (title) => [`# ${title || t("notes.untitled")}`, "", ""].join("\n");

  const ensureNote = (key = state.activeNoteKey, opts = {}) => {
    if (!state.notes[key]) {
      const lessonBased = key === state.defaultNoteKey || key === courseNoteKey();
      const title = opts.title || (key === courseNoteKey() ? `${state.lesson.section} — ${t("notes.coursePage")}` : state.lesson.title);
      state.notes[key] = {
        courseId: state.lesson.courseId,
        lessonId: lessonBased ? state.lesson.lessonId : null,
        title,
        section: state.lesson.section,
        url: lessonBased ? state.lesson.url : "",
        content: lessonBased ? noteTemplate({ ...state.lesson, title }) : blankTemplate(title),
        tags: lessonBased ? ["ravin", "cybersecurity"] : [],
        pinned: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
    }
    if (!Array.isArray(state.notes[key].tags)) state.notes[key].tags = [];
    return state.notes[key];
  };

  const createCustomNote = (title = t("notes.untitled")) => {
    const key = `custom:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
    state.notes[key] = {
      courseId: state.lesson.courseId,
      lessonId: null,
      title,
      section: state.lesson.section,
      url: "",
      content: blankTemplate(title),
      tags: [],
      pinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    storageSet({ [STORAGE.notes]: state.notes });
    return key;
  };

  const activeNote = () => ensureNote(state.activeNoteKey || state.defaultNoteKey);

  const saveActiveNote = async (silent = true) => {
    if (!state.activeNoteKey) return;
    const note = ensureNote(state.activeNoteKey);
    if (state.editor) note.content = state.editor.value;
    if (state.titleInput) note.title = state.titleInput.value.trim() || t("notes.untitled");
    if (state.tagsInput) note.tags = state.tagsInput.value.split(",").map((v) => v.trim()).filter(Boolean).slice(0, 30);
    note.updatedAt = Date.now();
    state.noteDirty = false;
    await storageSet({ [STORAGE.notes]: state.notes });
    updateSaveStatus();
    renderNoteList();
    renderOutlineAndBacklinks();
    if (!silent) toast(t("common.saved"));
  };
  const autosave = debounce(() => saveActiveNote(true), 450);

  const updateSaveStatus = () => {
    const status = document.getElementById("rse-save-status");
    if (!status) return;
    if (state.noteDirty) status.textContent = t("common.saving");
    else status.textContent = t("notes.savedLocally");
    updateNoteMetrics();
  };

  const updateNoteMetrics = () => {
    const metrics = document.getElementById("rse-note-metrics");
    if (!metrics || !state.editor) return;
    const words = state.editor.value.trim() ? state.editor.value.trim().split(/\s+/).length : 0;
    const minutes = Math.max(1, Math.ceil(words / 220));
    metrics.textContent = `${t("notes.words", { count: words })} · ${t("notes.readTime", { count: minutes })}`;
  };

  const switchNote = async (key) => {
    if (!key) return;
    if (state.editor && state.activeNoteKey) await saveActiveNote(true);
    state.activeNoteKey = key;
    state.ui.lastNoteKey = key;
    saveUI();
    const note = ensureNote(key);
    if (state.editor) state.editor.value = note.content || "";
    if (state.titleInput) state.titleInput.value = note.title || t("notes.untitled");
    if (state.tagsInput) state.tagsInput.value = (note.tags || []).join(", ");
    renderPreview();
    renderNoteList();
    renderOutlineAndBacklinks();
    updatePinButton();
    updateSaveStatus();
  };

  const renderPreview = () => {
    if (!state.preview || !state.editor) return;
    state.preview.innerHTML = window.RSEMarkdown.render(state.editor.value);
    state.preview.querySelectorAll("pre").forEach((pre) => {
      if (pre.querySelector(".rse-copy-code")) return;
      const btn = html("button", { type: "button", class: "rse-copy-code", text: t("notes.copyCode") });
      btn.addEventListener("click", async () => {
        const code = pre.querySelector("code")?.textContent || "";
        try { await navigator.clipboard.writeText(code); } catch {}
        toast(t("notes.codeCopied"));
      });
      pre.append(btn);
    });
  };

  const setNoteView = (mode) => {
    if (!state.panel) return;
    state.panel.dataset.view = mode;
    state.ui.noteView = mode;
    saveUI();
    state.panel.querySelectorAll("[data-rse-view]").forEach((btn) => btn.classList.toggle("active", btn.dataset.rseView === mode));
    if (mode !== "edit") renderPreview();
  };

  const selectedTextAction = (before, after = before, placeholder = "text", linePrefix = null) => {
    const ta = state.editor; if (!ta) return;
    const start = ta.selectionStart; const end = ta.selectionEnd; const selected = ta.value.slice(start, end) || placeholder;
    const replacement = linePrefix != null ? selected.split("\n").map((line) => `${linePrefix}${line}`).join("\n") : `${before}${selected}${after}`;
    ta.setRangeText(replacement, start, end, "end"); ta.focus(); ta.dispatchEvent(new Event("input", { bubbles: true }));
  };

  const insertTimestamp = () => {
    const time = formatTime(state.videoEl?.currentTime || 0);
    if (!state.editor) { openPanel(); setTimeout(insertTimestamp, 80); return; }
    state.editor.setRangeText(`- [${time}] `, state.editor.selectionStart, state.editor.selectionEnd, "end");
    state.editor.focus(); state.editor.dispatchEvent(new Event("input", { bubbles: true }));
  };

  const insertQuickBlock = (type) => {
    const map = {
      heading: "## Heading",
      todo: "- [ ] Task",
      callout: "> [!NOTE] Note\n> ",
      code: "```\n\n```",
      command: "```bash\ncommand\n```",
      table: "| Name | Value |\n| --- | --- |\n| Item | Value |",
      timestamp: `- [${formatTime(state.videoEl?.currentTime || 0)}] `,
      flashcard: "Question :: Answer",
      cornell: "## Cue / Question\n\n## Notes\n\n## Summary\n",
      lab: "> [!LAB] Lab\n> Goal:\n> Steps:\n> Result:",
      warning: "> [!WARNING] Warning\n> ",
      exam: "> [!EXAM] Exam point\n> ",
      definition: "> [!DEFINITION] Definition\n> Term: \n> Meaning:",
      question: "> [!QUESTION] Question\n> ",
      trylater: "- [ ] Try later: ",
      terminal: "```bash\n# command\n\n```",
      tool: "> [!TOOL] Tool\n> Name: \n> Purpose: \n> Example:",
      port: "> [!PORT] Port / Service\n> Port: \n> Protocol: \n> Service:",
      vulnerability: "> [!VULNERABILITY] Vulnerability\n> Impact: \n> Evidence: \n> Mitigation:"
    };
    if (state.ui.slashMode && state.editor) {
      const pos = state.editor.selectionStart;
      const lineStart = state.editor.value.lastIndexOf("\n", Math.max(0, pos - 1)) + 1;
      const prefix = state.editor.value.slice(lineStart, pos);
      if (/^\/[^\s]*$/.test(prefix)) state.editor.setRangeText("", lineStart, pos, "start");
      state.ui.slashMode = false;
    }
    const value = map[type]; if (!value || !state.editor) return;
    state.editor.setRangeText(`${value}\n`, state.editor.selectionStart, state.editor.selectionEnd, "end");
    state.editor.focus(); state.editor.dispatchEvent(new Event("input", { bubbles: true }));
    document.getElementById("rse-quick-menu")?.classList.remove("open");
  };

  const runToolbarAction = (action) => {
    const actions = {
      h1: () => selectedTextAction("# ", "", "Heading"),
      h2: () => selectedTextAction("## ", "", "Heading"),
      h3: () => selectedTextAction("### ", "", "Heading"),
      bold: () => selectedTextAction("**", "**", "bold"),
      italic: () => selectedTextAction("*", "*", "italic"),
      highlight: () => selectedTextAction("==", "==", "highlight"),
      strike: () => selectedTextAction("~~", "~~", "strikethrough"),
      code: () => selectedTextAction("`", "`", "code"),
      codeblock: () => selectedTextAction("```bash\n", "\n```", "command"),
      quote: () => selectedTextAction("", "", "quote", "> "),
      ul: () => selectedTextAction("", "", "item", "- "),
      ol: () => selectedTextAction("", "", "item", "1. "),
      task: () => selectedTextAction("", "", "task", "- [ ] "),
      link: () => selectedTextAction("[", "](https://example.com)", "link"),
      table: () => selectedTextAction("", "", "| Name | Value |\n| --- | --- |\n| Item | Value |"),
      wikilink: () => selectedTextAction("[[", "]]", "Related note"),
      timestamp: insertTimestamp
    };
    actions[action]?.();
  };

  const toolbarButton = (label, action, title) => html("button", { class: "rse-md-tool", type: "button", text: label, title, "data-action": action });
  const actionButton = (label, handler, primary = false) => {
    const btn = html("button", { class: `rse-action-btn${primary ? " primary" : ""}`, type: "button", text: label });
    btn.addEventListener("click", handler); return btn;
  };
  const iconButton = (label, title, handler, extraClass = "") => {
    const btn = html("button", { class: `rse-icon-btn ${extraClass}`.trim(), type: "button", text: label, title });
    btn.addEventListener("click", handler); return btn;
  };

  const exportCurrentMd = async () => {
    await saveActiveNote(true); const note = activeNote(); const file = `${sanitizeFilename(note.title)}.md`;
    downloadText(file, note.content || ""); toast(t("notes.downloaded", { file }));
  };
  const exportBackup = async () => {
    await saveActiveNote(true);
    const payload = { exportedAt: new Date().toISOString(), version: 6, notes: state.notes, settings: state.settings, languages: state.languages, video: state.video, study: state.study };
    downloadText(`ravin-study-backup-${new Date().toISOString().slice(0,10)}.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
  };
  const copyMarkdown = async () => {
    try { await navigator.clipboard.writeText(state.editor?.value || ""); toast(t("notes.copied")); }
    catch { state.editor?.select(); document.execCommand("copy"); toast(t("notes.copied")); }
  };
  const importMarkdown = (file) => {
    if (!file || !state.editor) return;
    const reader = new FileReader();
    reader.onload = () => { state.editor.value = String(reader.result || ""); state.editor.dispatchEvent(new Event("input", { bubbles: true })); toast(t("notes.imported", { file: file.name })); };
    reader.readAsText(file);
  };

  const notesForLibrary = () => Object.entries(state.notes)
    .filter(([, note]) => isCurrentCourseNote(note))
    .sort((a, b) => Number(b[1].pinned) - Number(a[1].pinned) || (b[1].updatedAt || 0) - (a[1].updatedAt || 0));

  const renderNoteList = () => {
    if (!state.noteList) return;
    const q = document.getElementById("rse-note-search")?.value?.trim().toLowerCase() || "";
    state.noteList.textContent = "";
    for (const [key, note] of notesForLibrary()) {
      const hay = `${note.title || ""} ${(note.tags || []).join(" ")} ${note.content || ""}`.toLowerCase();
      if (q && !hay.includes(q)) continue;
      const item = html("button", { class: `rse-note-list-item${key === state.activeNoteKey ? " active" : ""}`, type: "button", "data-note-key": key },
        html("span", { class: "rse-note-list-icon", text: note.pinned ? "★" : "◇" }),
        html("span", { class: "rse-note-list-copy" },
          html("strong", { text: note.title || t("notes.untitled") }),
          html("small", { text: (note.tags || []).slice(0, 3).map((v) => `#${v}`).join(" ") || note.section || "" })
        )
      );
      item.addEventListener("click", () => switchNote(key));
      state.noteList.append(item);
    }
  };

  const renderOutlineAndBacklinks = () => {
    if (!state.outline || !state.backlinks) return;
    const note = activeNote();
    state.outline.textContent = "";
    const lines = String(note.content || "").split("\n");
    const headings = lines.map((line, index) => ({ match: line.match(/^(#{1,4})\s+(.+)$/), index })).filter((x) => x.match);
    if (!headings.length) state.outline.append(html("p", { class: "rse-sidebar-empty", text: t("notes.noOutline") }));
    else headings.forEach(({ match, index }) => {
      const btn = html("button", { type: "button", class: `rse-outline-item level-${match[1].length}`, text: match[2] });
      btn.addEventListener("click", () => {
        if (!state.editor) return;
        const pos = lines.slice(0, index).reduce((sum, v) => sum + v.length + 1, 0);
        state.editor.focus(); state.editor.setSelectionRange(pos, pos + lines[index].length);
      });
      state.outline.append(btn);
    });

    state.backlinks.textContent = "";
    const target = String(note.title || "").toLowerCase();
    const links = notesForLibrary().filter(([key, other]) => key !== state.activeNoteKey && String(other.content || "").toLowerCase().includes(`[[${target}`));
    if (!links.length) state.backlinks.append(html("p", { class: "rse-sidebar-empty", text: t("notes.noBacklinks") }));
    else links.forEach(([key, other]) => {
      const btn = html("button", { type: "button", class: "rse-backlink-item", text: `↩ ${other.title || t("notes.untitled")}` });
      btn.addEventListener("click", () => switchNote(key)); state.backlinks.append(btn);
    });
  };

  const updatePinButton = () => {
    const btn = document.getElementById("rse-pin-note"); if (!btn) return;
    const pinned = !!activeNote().pinned; btn.textContent = pinned ? "★" : "☆"; btn.title = pinned ? t("notes.unpin") : t("notes.pin");
  };

  const togglePin = async () => {
    const note = activeNote(); note.pinned = !note.pinned; note.updatedAt = Date.now();
    await storageSet({ [STORAGE.notes]: state.notes }); updatePinButton(); renderNoteList();
  };

  const duplicateCurrentNote = async () => {
    await saveActiveNote(true); const source = activeNote(); const key = createCustomNote(`${source.title} copy`);
    state.notes[key] = { ...source, title: `${source.title} copy`, pinned: false, createdAt: Date.now(), updatedAt: Date.now() };
    await storageSet({ [STORAGE.notes]: state.notes }); switchNote(key);
  };

  const deleteCurrentNote = async () => {
    if (!confirm(t("notes.deleteConfirm"))) return;
    const key = state.activeNoteKey; delete state.notes[key]; await storageSet({ [STORAGE.notes]: state.notes });
    const fallback = state.defaultNoteKey; ensureNote(fallback); await switchNote(fallback);
  };

  const resolveWikiLink = async (title) => {
    const found = Object.entries(state.notes).find(([, note]) => isCurrentCourseNote(note) && String(note.title || "").trim().toLowerCase() === String(title).trim().toLowerCase());
    if (found) return switchNote(found[0]);
    const key = createCustomNote(title); await switchNote(key); toast(t("notes.wikiCreated", { title }));
  };

  const createQuickMenu = () => {
    const menu = html("div", { id: "rse-quick-menu", class: "rse-quick-menu" });
    const items = [
      ["heading", "#", "notes.quick.heading"], ["todo", "☐", "notes.quick.todo"], ["callout", "!", "notes.quick.callout"],
      ["command", ">_", "notes.quick.command"], ["code", "{}", "notes.quick.code"], ["table", "▦", "notes.quick.table"],
      ["timestamp", "⏱", "notes.quick.timestamp"], ["flashcard", "Q", "notes.quick.flashcard"], ["cornell", "C", "notes.quick.cornell"],
      ["lab", "⌬", "notes.quick.lab"], ["warning", "⚠", "notes.quick.warning"], ["exam", "◎", "notes.quick.exam"],
      ["definition", "D", "notes.quick.definition"], ["question", "?", "notes.quick.question"], ["trylater", "↻", "notes.quick.trylater"],
      ["terminal", ">_", "notes.quick.terminal"], ["tool", "⚙", "notes.quick.tool"], ["port", "#", "notes.quick.port"], ["vulnerability", "!", "notes.quick.vulnerability"]
    ];
    items.forEach(([type, icon, key]) => {
      const btn = html("button", { type: "button", class: "rse-quick-item" }, html("span", { text: icon }), html("strong", { text: t(key) }));
      btn.addEventListener("click", () => insertQuickBlock(type)); menu.append(btn);
    });
    return menu;
  };

  const createPanel = () => {
    if (state.panel || !state.settings.notesEnabled) return state.panel;
    ensureNote(state.activeNoteKey || state.defaultNoteKey);
    const direction = pack().direction;
    const panel = html("section", { id: "rse-note-panel", class: `rse-note-panel rse-font-${state.settings.noteFontSize}`, dir: direction, lang: pack().code, "aria-label": t("notes.title") });

    const sidebar = html("aside", { class: "rse-note-sidebar" },
      html("div", { class: "rse-note-sidebar-head" }, html("strong", { text: t("notes.library") }), iconButton("+", t("notes.newPage"), () => switchNote(createCustomNote()))),
      html("input", { id: "rse-note-search", class: "rse-note-search", type: "search", placeholder: t("notes.search"), "aria-label": t("notes.search") }),
      html("div", { class: "rse-note-scope-actions" },
        actionButton(t("notes.lessonPage"), () => switchNote(state.defaultNoteKey)),
        actionButton(t("notes.coursePage"), () => switchNote(courseNoteKey()))
      ),
      html("div", { id: "rse-note-list", class: "rse-note-list" }),
      html("div", { class: "rse-sidebar-section" }, html("div", { class: "rse-sidebar-section-title", text: t("notes.outline") }), html("div", { id: "rse-note-outline", class: "rse-note-outline" })),
      html("div", { class: "rse-sidebar-section" }, html("div", { class: "rse-sidebar-section-title", text: t("notes.backlinks") }), html("div", { id: "rse-note-backlinks", class: "rse-note-backlinks" }))
    );

    const close = iconButton("×", t("common.close"), closePanel);
    const dock = iconButton("⇥", t("settings.noteDockSide"), toggleDock);
    const fullscreen = iconButton("⛶", t("video.fullscreen"), () => { panel.classList.toggle("rse-note-fullscreen"); });
    const pin = iconButton("☆", t("notes.pin"), togglePin); pin.id = "rse-pin-note";
    const more = html("details", { class: "rse-note-more" },
      html("summary", { text: "•••", title: t("common.settings") }),
      html("div", { class: "rse-note-more-menu" },
        actionButton(t("notes.duplicate"), duplicateCurrentNote),
        actionButton(t("common.delete"), deleteCurrentNote)
      )
    );
    const titleInput = html("input", { id: "rse-note-title-input", class: "rse-note-title-input", type: "text", value: activeNote().title || t("notes.untitled"), "aria-label": t("notes.title") });
    const header = html("header", { class: "rse-note-header" },
      html("button", { id: "rse-library-toggle", class: "rse-icon-btn rse-library-toggle", type: "button", text: "☰", title: t("notes.library") }),
      titleInput,
      html("div", { class: "rse-note-header-actions" }, pin, more, fullscreen, dock, close)
    );

    const viewTabs = html("div", { class: "rse-note-tabs" },
      html("button", { type: "button", text: t("notes.edit"), "data-rse-view": "edit" }),
      html("button", { type: "button", text: t("notes.split"), "data-rse-view": "split" }),
      html("button", { type: "button", text: t("notes.preview"), "data-rse-view": "preview" })
    );
    viewTabs.addEventListener("click", (e) => { const btn = e.target.closest("[data-rse-view]"); if (btn) setNoteView(btn.dataset.rseView); });

    const tagsInput = html("input", { id: "rse-note-tags", class: "rse-note-tags", type: "text", value: (activeNote().tags || []).join(", "), placeholder: t("notes.tagsPlaceholder"), "aria-label": t("notes.tags") });
    const properties = html("div", { class: "rse-note-properties" }, html("span", { text: `${t("notes.tags")}:` }), tagsInput);

    const insertWrap = html("div", { class: "rse-insert-wrap" }, actionButton(`＋ ${t("notes.insert")}`, () => document.getElementById("rse-quick-menu")?.classList.toggle("open")), createQuickMenu());
    const toolbar = html("div", { class: "rse-md-toolbar", role: "toolbar", "aria-label": "Markdown" },
      insertWrap,
      toolbarButton("H1", "h1", "Heading 1"), toolbarButton("H2", "h2", "Heading 2"), toolbarButton("H3", "h3", "Heading 3"),
      toolbarButton("B", "bold", "Bold"), toolbarButton("I", "italic", "Italic"), toolbarButton("==", "highlight", "Highlight"), toolbarButton("S", "strike", "Strike"),
      toolbarButton("`", "code", "Inline code"), toolbarButton("```", "codeblock", "Code block"), toolbarButton("❝", "quote", "Quote"),
      toolbarButton("•", "ul", "List"), toolbarButton("1.", "ol", "Numbered list"), toolbarButton("☐", "task", "Task"), toolbarButton("↗", "link", "Link"),
      toolbarButton("▦", "table", "Table"), toolbarButton("[[ ]]", "wikilink", "Wikilink"), toolbarButton("⏱", "timestamp", t("notes.timestamp"))
    );
    toolbar.addEventListener("click", (e) => { const btn = e.target.closest("[data-action]"); if (btn) runToolbarAction(btn.dataset.action); });

    const editor = html("textarea", { id: "rse-note-editor", class: "rse-note-editor", value: activeNote().content || "", spellcheck: true, placeholder: t("notes.placeholder"), "aria-label": t("notes.title"), dir: "auto" });
    const preview = html("article", { id: "rse-note-preview", class: "rse-note-preview", dir: "auto" });
    const workspace = html("div", { class: "rse-note-workspace" }, html("div", { class: "rse-editor-pane" }, editor), html("div", { class: "rse-preview-pane" }, preview));

    const importInput = html("input", { type: "file", accept: ".md,.markdown,text/markdown,text/plain", class: "rse-hidden-input" });
    importInput.addEventListener("change", () => importMarkdown(importInput.files?.[0]));
    const footer = html("footer", { class: "rse-note-footer" },
      html("div", { class: "rse-note-footer-meta" }, html("span", { id: "rse-save-status", text: t("notes.savedLocally") }), html("span", { id: "rse-note-metrics" })),
      html("div", { class: "rse-note-footer-actions" },
        actionButton(t("notes.timestamp"), insertTimestamp), actionButton(t("notes.copyMd"), copyMarkdown), actionButton(t("notes.importMd"), () => importInput.click()), actionButton(t("notes.downloadMd"), exportCurrentMd, true), actionButton(t("notes.backup"), exportBackup)
      ), importInput
    );

    const main = html("div", { class: "rse-note-main" }, header, viewTabs, properties, toolbar, workspace, footer);
    panel.append(sidebar, main); document.body.append(panel);
    state.panel = panel; state.editor = editor; state.titleInput = titleInput; state.tagsInput = tagsInput; state.preview = preview;
    state.noteList = panel.querySelector("#rse-note-list"); state.outline = panel.querySelector("#rse-note-outline"); state.backlinks = panel.querySelector("#rse-note-backlinks");

    panel.querySelector("#rse-note-search").addEventListener("input", renderNoteList);
    panel.querySelector("#rse-library-toggle").addEventListener("click", () => {
      if (innerWidth <= 640) panel.classList.toggle("rse-mobile-library-open");
      else { panel.classList.toggle("rse-sidebar-collapsed"); state.ui.sidebarCollapsed = panel.classList.contains("rse-sidebar-collapsed"); saveUI(); }
    });
    titleInput.addEventListener("input", () => { state.noteDirty = true; activeNote().title = titleInput.value; updateSaveStatus(); renderNoteList(); autosave(); });
    tagsInput.addEventListener("input", () => { state.noteDirty = true; updateSaveStatus(); autosave(); });
    editor.addEventListener("input", () => {
      state.noteDirty = true; activeNote().content = editor.value; updateSaveStatus();
      if (panel.dataset.view !== "edit") renderPreview(); renderOutlineAndBacklinks(); autosave();
      const pos = editor.selectionStart;
      const lineStart = editor.value.lastIndexOf("\n", Math.max(0, pos - 1)) + 1;
      const prefix = editor.value.slice(lineStart, pos);
      const menu = document.getElementById("rse-quick-menu");
      if (/^\/[^\s]*$/.test(prefix)) {
        state.ui.slashMode = true;
        menu?.classList.add("open", "slash-open");
        const query = prefix.slice(1).toLowerCase();
        menu?.querySelectorAll(".rse-quick-item").forEach((item) => item.classList.toggle("rse-filter-hidden", query && !item.textContent.toLowerCase().includes(query)));
      } else if (state.ui.slashMode) {
        state.ui.slashMode = false;
        menu?.classList.remove("open", "slash-open");
        menu?.querySelectorAll(".rse-quick-item").forEach((item) => item.classList.remove("rse-filter-hidden"));
      }
    });
    editor.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveActiveNote(false); }
      if (e.key === "Tab") { e.preventDefault(); editor.setRangeText("  ", editor.selectionStart, editor.selectionEnd, "end"); editor.dispatchEvent(new Event("input", { bubbles: true })); }
    });
    preview.addEventListener("click", (e) => {
      const stamp = e.target.closest("[data-rse-time]");
      if (stamp && state.videoEl) { state.videoEl.currentTime = window.RSEMarkdown.timestampToSeconds(stamp.dataset.rseTime); state.videoEl.play().catch(() => {}); }
      const wiki = e.target.closest("[data-rse-wikilink]"); if (wiki) resolveWikiLink(wiki.dataset.rseWikilink);
    });

    const mode = state.ui.noteView || state.settings.defaultNoteView || "split"; setNoteView(mode);
    panel.classList.toggle("rse-docked", !!state.ui.docked);
    panel.classList.toggle("rse-dock-left", state.settings.dockSide === "left");
    panel.classList.toggle("rse-sidebar-collapsed", !!state.ui.sidebarCollapsed);
    renderPreview(); renderNoteList(); renderOutlineAndBacklinks(); updatePinButton(); updateSaveStatus();
    return panel;
  };

  function openPanel() {
    if (!state.settings.notesEnabled) return;
    const panel = createPanel(); panel.classList.add("rse-open"); state.ui.panelOpen = true;
    if (panel.classList.contains("rse-docked")) document.documentElement.classList.add("rse-notes-docked");
    if (state.settings.pauseWhileNoting && state.videoEl && !state.videoEl.paused) { state.ui.resumeAfterNotes = true; state.videoEl.pause(); }
    saveUI(); setTimeout(() => state.editor?.focus(), 60);
  }
  function closePanel() {
    if (!state.panel) return;
    state.panel.classList.remove("rse-open"); document.documentElement.classList.remove("rse-notes-docked"); state.ui.panelOpen = false;
    saveActiveNote(true); saveUI();
    if (state.settings.pauseWhileNoting && state.ui.resumeAfterNotes && state.videoEl) { state.videoEl.play().catch(() => {}); state.ui.resumeAfterNotes = false; }
  }
  function togglePanel() { state.panel?.classList.contains("rse-open") ? closePanel() : openPanel(); }
  function toggleDock() {
    const panel = createPanel(); const docked = !panel.classList.contains("rse-docked");
    panel.classList.toggle("rse-docked", docked); document.documentElement.classList.toggle("rse-notes-docked", docked && panel.classList.contains("rse-open"));
    state.ui.docked = docked; saveUI();
  }

  const createBubble = () => {
    if (!state.settings.notesEnabled || document.getElementById("rse-note-bubble") || isDashboardPage() || isCourseLandingPage()) return;
    const bubble = html("button", { id: "rse-note-bubble", class: "rse-note-bubble", type: "button", title: `${t("notes.open")} (N)`, "aria-label": t("notes.open"), dir: pack().direction }, html("span", { class: "rse-note-bubble-icon", text: "✎" }));
    const saved = state.ui.bubble;
    if (saved?.left != null && saved?.top != null) { bubble.style.left = `${saved.left}px`; bubble.style.top = `${saved.top}px`; bubble.style.right = "auto"; bubble.style.bottom = "auto"; }
    let dragging = false; let moved = false; let ox = 0; let oy = 0;
    bubble.addEventListener("pointerdown", (e) => { dragging = true; moved = false; bubble.setPointerCapture(e.pointerId); const rect = bubble.getBoundingClientRect(); ox = e.clientX - rect.left; oy = e.clientY - rect.top; bubble.classList.add("rse-dragging"); });
    bubble.addEventListener("pointermove", (e) => {
      if (!dragging) return; moved = true;
      const left = Math.max(8, Math.min(innerWidth - bubble.offsetWidth - 8, e.clientX - ox)); const top = Math.max(8, Math.min(innerHeight - bubble.offsetHeight - 8, e.clientY - oy));
      bubble.style.left = `${left}px`; bubble.style.top = `${top}px`; bubble.style.right = "auto"; bubble.style.bottom = "auto";
    });
    bubble.addEventListener("pointerup", () => { dragging = false; bubble.classList.remove("rse-dragging"); const rect = bubble.getBoundingClientRect(); state.ui.bubble = { left: Math.round(rect.left), top: Math.round(rect.top) }; saveUI(); if (!moved) togglePanel(); });
    document.body.append(bubble);
  };

  const courseIndexStats = () => {
    const items = [...document.querySelectorAll("#course-index [data-for='cm']")].filter((el) => el.querySelector("a.courseindex-link"));
    const relevant = items.filter((el) => /\/mod\/(resource|quiz|page|lesson|assign)\//.test(el.querySelector("a")?.href || ""));
    const completed = relevant.filter((el) => el.querySelector(".completion_complete,[data-for='cm_completion'][data-value='1']"));
    const incomplete = relevant.filter((el) => !el.querySelector(".completion_complete,[data-for='cm_completion'][data-value='1']"));
    return { total: relevant.length, completed: completed.length, incomplete };
  };

  const createCourseOverview = () => {
    if (!state.settings.courseOverview || !location.pathname.includes("/course/view.php") || document.getElementById("rse-course-overview")) return;
    const host = document.querySelector("#page-content #region-main") || document.querySelector("#page-content") || document.querySelector("main"); if (!host) return;
    const { total, completed, incomplete } = courseIndexStats(); const pct = total ? Math.round(completed / total * 100) : 0;
    const courseNotes = notesForLibrary().length; const nextHref = incomplete[0]?.querySelector("a.courseindex-link")?.href;
    const card = html("section", { id: "rse-course-overview", class: "rse-course-overview", dir: pack().direction },
      html("div", { class: "rse-course-hero" },
        html("div", {}, html("span", { class: "rse-eyebrow", text: t("course.eyebrow") }), html("h2", { text: t("course.title") }), html("p", { text: t("course.subtitle") })),
        html("div", { class: "rse-course-actions" }, nextHref ? navButton(t("course.continue"), nextHref, true) : null, actionButton(t("course.openNotes"), () => switchNote(courseNoteKey()).then(openPanel)), actionButton(t("course.focus"), toggleFocusMode))
      ),
      html("div", { class: "rse-dashboard-grid" },
        metricCard(`${pct}%`, t("course.progress"), "progress", pct),
        metricCard(String(Math.max(0, total - completed)), t("course.remaining", { count: Math.max(0, total - completed) })),
        metricCard(String(courseNotes), t("course.notes", { count: courseNotes })),
        metricCard(formatTime(todayStudySeconds()), t("course.today"))
      ),
      html("div", { class: "rse-progress-summary" }, html("span", { text: t("course.complete", { completed, total: total || "—" }) }), html("div", { class: "rse-progress-track" }, html("span", { class: "rse-progress-fill", style: `width:${pct}%` })))
    );
    host.prepend(card);
  };
  const metricCard = (value, label, type = "", pct = 0) => {
    const card = html("div", { class: `rse-metric-card ${type}` }, html("strong", { text: value }), html("span", { text: label }));
    if (type === "progress") card.append(html("div", { class: "rse-metric-ring", style: `--rse-pct:${pct}` }));
    return card;
  };

  const enhanceCourseIndex = () => {
    const index = document.querySelector("#courseindex-content"); if (!index || document.getElementById("rse-course-search")) return;
    const wrap = html("div", { id: "rse-course-search", class: "rse-course-search", dir: pack().direction });
    const input = html("input", { type: "search", placeholder: t("course.searchLessons"), "aria-label": t("course.searchLessons") });
    const count = html("span", { class: "rse-course-search-count" }); wrap.append(input, count); index.prepend(wrap);
    const items = [...index.querySelectorAll("[data-for='cm']")];
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase(); let visible = 0;
      items.forEach((item) => { const match = !q || item.textContent.toLowerCase().includes(q); item.classList.toggle("rse-filter-hidden", !match); if (match) visible += 1; });
      count.textContent = q ? t("course.searchFound", { count: visible }) : "";
    });
  };

  const parseDashboardCourses = () => [...document.querySelectorAll('[data-region="course-content"][data-course-id]')].map((card) => {
    const link = card.querySelector('a.coursename[href*="/course/view.php?id="], a[href*="/course/view.php?id="]');
    const name = card.querySelector('.coursename .multiline[title]')?.getAttribute('title')
      || card.querySelector('.coursename')?.textContent?.trim()
      || card.querySelector('.card-img-top .visually-hidden')?.textContent?.trim()
      || link?.textContent?.trim()
      || t('course.lessons');
    const progressEl = card.querySelector('.progress-bar[aria-valuenow]');
    const progress = Math.max(0, Math.min(100, Number(progressEl?.getAttribute('aria-valuenow') || 0)));
    return {
      id: card.getAttribute('data-course-id') || queryParam('id', link?.href || '') || '',
      title: name.replace(/\s+/g, ' ').trim(),
      href: link?.href || '#',
      category: card.querySelector('.categoryname')?.textContent?.trim() || '',
      progress
    };
  }).filter((course) => course.href && course.href !== '#');

  const parseDashboardRecent = () => {
    const roots = [...document.querySelectorAll('[data-region="recentlyaccesseditems-view-content"] [role="listitem"], .block_recentlyaccesseditems [role="listitem"]')];
    const seen = new Set();
    return roots.map((item) => {
      const link = item.querySelector('a[href]');
      if (!link || seen.has(link.href)) return null;
      seen.add(link.href);
      return {
        href: link.href,
        title: link.getAttribute('title') || item.querySelector('h4, .h6')?.textContent?.trim() || link.textContent?.trim() || '',
        subtitle: item.querySelector('small')?.textContent?.trim() || '',
        lessonId: queryParam('id', link.href) || '',
        isVideo: /\/mod\/resource\/view\.php/.test(link.href)
      };
    }).filter(Boolean).slice(0, 12);
  };

  const parseDashboardUpcoming = () => {
    const selectors = [
      '.block_timeline [data-region="event-list-content"]',
      '.block_timeline [data-region="event-list-container"] .list-group-item',
      '.block_timeline [data-region="event-list-container"] li'
    ];
    const seen = new Set();
    const list = [];
    for (const selector of selectors) {
      for (const item of document.querySelectorAll(selector)) {
        const link = item.querySelector?.('a[href]');
        const title = item.querySelector?.('h4,h5,.event-name,[data-region="event-name"]')?.textContent?.trim()
          || link?.textContent?.trim()
          || item.textContent?.trim()?.replace(/\s+/g, ' ');
        if (!title || title.length > 180) continue;
        const key = `${link?.href || ''}:${title}`;
        if (seen.has(key)) continue;
        seen.add(key);
        list.push({ title, href: link?.href || '', meta: item.querySelector?.('small,time,.text-muted')?.textContent?.trim() || '' });
        if (list.length >= 5) return list;
      }
    }
    return list;
  };

  const allDueFlashcards = () => (state.study.flashcards || []).filter((card) => Number(card.dueAt || 0) <= Date.now());

  const pickDashboardContinue = (courses, recent) => {
    const saved = Object.entries(state.video || {})
      .map(([key, value]) => ({ key, value: value || {}, courseId: key.split(':')[0], lessonId: key.split(':')[1] }))
      .filter((entry) => entry.lessonId && Number(entry.value.updatedAt || 0) > 0)
      .sort((a, b) => Number(b.value.updatedAt || 0) - Number(a.value.updatedAt || 0));
    for (const entry of saved) {
      const recentMatch = recent.find((item) => String(item.lessonId) === String(entry.lessonId));
      const course = courses.find((item) => String(item.id) === String(entry.courseId));
      if (recentMatch || course) {
        return {
          href: recentMatch?.href || `${location.origin}/mod/resource/view.php?id=${encodeURIComponent(entry.lessonId)}`,
          title: recentMatch?.title || t('dashboard.continueTitle'),
          subtitle: recentMatch?.subtitle || course?.title || '',
          course,
          watched: entry.value.duration > 0 ? Math.round((Number(entry.value.time || 0) / Number(entry.value.duration)) * 100) : 0,
          time: Number(entry.value.time || 0),
          duration: Number(entry.value.duration || 0)
        };
      }
    }
    const recentVideo = recent.find((item) => item.isVideo) || recent[0];
    if (!recentVideo) return null;
    return { href: recentVideo.href, title: recentVideo.title, subtitle: recentVideo.subtitle, course: null, watched: 0, time: 0, duration: 0 };
  };

  const compactLinkRow = (item, iconName = 'play') => {
    const row = html('a', { class: 'rse-dash-list-row', href: item.href || '#', title: item.title },
      icon(iconName),
      html('span', { class: 'rse-dash-list-copy' },
        html('strong', { text: item.title || '' }),
        item.subtitle || item.meta ? html('small', { text: item.subtitle || item.meta }) : null
      ),
      icon(pack().direction === 'rtl' ? 'chevronLeft' : 'chevronRight', 'rse-row-chevron')
    );
    if (!item.href) { row.removeAttribute('href'); row.setAttribute('aria-disabled', 'true'); }
    return row;
  };

  const destroyLearnerDashboard = () => {
    document.getElementById('rse-dashboard-shell')?.remove();
    state.dashboard = null;
    document.documentElement.classList.remove('rse-dashboard-active');
  };

  const createLearnerDashboard = () => {
    if (!state.settings.dashboardMode || !state.settings.redesign || !isDashboardPage() || document.getElementById('rse-dashboard-shell')) return false;
    const courses = parseDashboardCourses();
    const recent = parseDashboardRecent();
    if (!courses.length && !recent.length) return false;
    const upcoming = parseDashboardUpcoming();
    const resume = pickDashboardContinue(courses, recent);
    const due = allDueFlashcards().length;
    const noteCount = Object.keys(state.notes || {}).length;
    const today = formatTime(todayStudySeconds());

    const topSearch = html('input', { type: 'search', class: 'rse-dash-search', placeholder: t('dashboard.search'), 'aria-label': t('dashboard.search'), dir: 'auto' });
    const recentList = html('div', { class: 'rse-dash-list rse-dashboard-recent-list' });
    recent.slice(0, 6).forEach((item) => recentList.append(compactLinkRow(item, item.isVideo ? 'play' : 'link')));
    if (!recent.length) recentList.append(html('div', { class: 'rse-dash-empty', text: t('dashboard.noRecent') }));

    const upcomingList = html('div', { class: 'rse-dash-list' });
    upcoming.slice(0, 4).forEach((item) => upcomingList.append(compactLinkRow(item, 'chapter')));
    if (!upcoming.length) upcomingList.append(html('div', { class: 'rse-dash-empty', text: t('dashboard.noUpcoming') }));

    const courseGrid = html('div', { class: 'rse-dash-course-grid' });
    courses.slice(0, 4).forEach((course) => {
      const card = html('a', { class: 'rse-dash-course-card', href: course.href, 'data-rse-search-text': `${course.title} ${course.category}`.toLowerCase() },
        html('div', { class: 'rse-dash-course-accent', style: `--rse-course-seed:${Number(course.id || 1) % 6}` },
          html('span', { text: course.progress >= 100 ? '✓' : `${course.progress}%` })
        ),
        html('div', { class: 'rse-dash-course-copy' },
          html('strong', { text: course.title }),
          course.category ? html('small', { text: course.category }) : null,
          html('div', { class: 'rse-dash-progress-track' }, html('span', { style: `width:${course.progress}%` })),
          html('span', { class: 'rse-dash-progress-label', text: course.progress >= 100 ? t('dashboard.completed') : t('dashboard.progress', { count: course.progress }) })
        )
      );
      courseGrid.append(card);
    });

    const resumeCard = resume ? html('section', { class: 'rse-dash-continue' },
      html('div', { class: 'rse-dash-continue-copy' },
        html('span', { class: 'rse-dash-kicker', text: t('dashboard.continueTitle') }),
        html('h2', { text: resume.title }),
        html('p', { text: resume.subtitle || t('dashboard.continueHint') }),
        resume.duration ? html('div', { class: 'rse-dash-resume-meta' },
          html('span', { text: `${formatTime(resume.time)} / ${formatTime(resume.duration)}` }),
          html('span', { text: t('video.watched', { count: Math.min(100, resume.watched) }) })
        ) : null,
        html('a', { class: 'rse-dash-primary', href: resume.href }, icon('play'), html('span', { text: t('course.continue') }))
      ),
      html('div', { class: 'rse-dash-continue-visual' },
        html('div', { class: 'rse-dash-ring', style: `--rse-dash-pct:${Math.min(100, Math.max(0, resume.watched || resume.course?.progress || 0))}` },
          html('strong', { text: `${Math.min(100, Math.max(0, resume.watched || resume.course?.progress || 0))}%` })
        )
      )
    ) : html('section', { class: 'rse-dash-continue empty' }, html('h2', { text: t('dashboard.continueTitle') }), html('p', { text: t('dashboard.continueHint') }));

    const stats = html('div', { class: 'rse-dash-stats' },
      html('div', {}, icon('restart'), html('strong', { text: today }), html('span', { text: t('dashboard.studyTime') })),
      html('div', {}, icon('note'), html('strong', { text: String(noteCount) }), html('span', { text: t('dashboard.notes') })),
      html('div', {}, icon('bookmark'), html('strong', { text: String(due) }), html('span', { text: t('dashboard.cardsDue') }))
    );

    const shell = html('div', { id: 'rse-dashboard-shell', class: 'rse-dashboard-shell', dir: pack().direction },
      html('header', { class: 'rse-dashboard-topbar' },
        html('a', { class: 'rse-dashboard-brand', href: `${location.origin}/my/` }, html('span', { text: 'R+' }), html('strong', { text: t('app.name') })),
        html('div', { class: 'rse-dashboard-search-wrap' }, icon('search'), topSearch),
        html('div', { class: 'rse-dashboard-top-actions' },
          html('a', { class: 'rse-dash-icon-action', href: `${location.origin}/my/courses.php`, title: t('dashboard.allCourses'), 'aria-label': t('dashboard.allCourses') }, icon('chapter')),
          html('button', { class: 'rse-dash-icon-action', type: 'button', title: t('common.search'), 'aria-label': t('common.search') }, icon('command'))
        )
      ),
      html('main', { class: 'rse-dashboard-main' },
        html('section', { class: 'rse-dashboard-heading' },
          html('div', {}, html('span', { class: 'rse-dash-kicker', text: t('course.eyebrow') }), html('h1', { text: t('dashboard.title') }), html('p', { text: t('dashboard.subtitle') })),
          stats
        ),
        html('div', { class: 'rse-dashboard-grid' },
          html('div', { class: 'rse-dashboard-primary-column' },
            resumeCard,
            html('section', { class: 'rse-dash-panel rse-dash-courses-panel' },
              html('div', { class: 'rse-dash-panel-head' }, html('h3', { text: t('dashboard.myCourses') }), html('a', { href: `${location.origin}/my/courses.php`, text: t('dashboard.allCourses') })),
              courseGrid
            )
          ),
          html('aside', { class: 'rse-dashboard-side-column' },
            html('section', { class: 'rse-dash-panel rse-dash-recent-panel' }, html('div', { class: 'rse-dash-panel-head' }, html('h3', { text: t('dashboard.recent') })), recentList),
            html('section', { class: 'rse-dash-panel rse-dash-upcoming-panel' }, html('div', { class: 'rse-dash-panel-head' }, html('h3', { text: t('dashboard.upcoming') })), upcomingList)
          )
        )
      )
    );

    shell.querySelector('.rse-dashboard-top-actions button')?.addEventListener('click', showCommandPalette);
    topSearch.addEventListener('input', () => {
      const q = topSearch.value.trim().toLowerCase();
      shell.querySelectorAll('.rse-dash-course-card').forEach((card) => card.hidden = !!q && !String(card.dataset.rseSearchText || '').includes(q));
      shell.querySelectorAll('.rse-dashboard-recent-list .rse-dash-list-row').forEach((row) => row.hidden = !!q && !row.textContent.toLowerCase().includes(q));
    });

    document.body.append(shell);
    state.dashboard = { shell };
    document.documentElement.classList.add('rse-dashboard-active');
    return true;
  };

  const destroyCourseHub = () => {
    document.getElementById('rse-course-hub')?.remove();
    state.courseHub = null;
    document.documentElement.classList.remove('rse-course-hub-active');
  };

  const createCourseHub = () => {
    if (!state.settings.courseHubMode || !state.settings.redesign || !isCourseLandingPage() || document.getElementById('rse-course-hub')) return false;
    const sections = playlistData();
    if (!sections.length) return false;
    const { total, completed } = courseIndexStats();
    const pct = total ? Math.round((completed / total) * 100) : 0;
    const flat = sections.flatMap((section) => section.items.map((item) => ({ ...item, section: section.title })));
    const next = flat.find((item) => !item.complete) || flat[0];
    const courseName = document.querySelector('#page-header h1,.page-header-headings h1')?.textContent?.trim() || document.title.replace(/\s*\|.*$/, '').trim();
    const list = html('div', { class: 'rse-course-hub-list' });

    sections.forEach((section, index) => {
      const group = html('section', { class: 'rse-course-hub-section' },
        html('button', { type: 'button', class: 'rse-course-hub-section-head', 'aria-expanded': index < 2 ? 'true' : 'false' },
          html('span', {}, html('strong', { text: section.title }), html('small', { text: `${section.items.filter((x) => x.complete).length}/${section.items.length}` })),
          icon('chevronLeft')
        ),
        html('div', { class: 'rse-course-hub-section-items', hidden: index >= 2 })
      );
      const items = group.querySelector('.rse-course-hub-section-items');
      section.items.forEach((item) => {
        const saved = state.video[`${state.lesson.courseId}:${item.id}`] || {};
        const watched = saved.duration > 0 ? Math.min(100, Math.round((Number(saved.time || 0) / Number(saved.duration)) * 100)) : (item.complete ? 100 : 0);
        const row = html('a', { class: 'rse-course-hub-row', href: item.href },
          html('span', { class: `rse-course-hub-status${item.complete ? ' done' : ''}` }, item.complete ? icon('check') : icon('play')),
          html('span', { class: 'rse-course-hub-row-copy' }, html('strong', { text: item.title }), watched > 0 && watched < 100 ? html('div', { class: 'rse-course-hub-mini-progress' }, html('span', { style: `width:${watched}%` })) : null),
          html('small', { text: watched ? `${watched}%` : '' })
        );
        items.append(row);
      });
      const head = group.querySelector('.rse-course-hub-section-head');
      head.addEventListener('click', () => {
        const expanded = head.getAttribute('aria-expanded') === 'true';
        head.setAttribute('aria-expanded', String(!expanded));
        items.hidden = expanded;
        head.querySelector('.rse-icon')?.classList.toggle('rotated', !expanded);
      });
      list.append(group);
    });

    const search = html('input', { type: 'search', class: 'rse-course-hub-search', placeholder: t('course.searchLessons'), 'aria-label': t('course.searchLessons'), dir: 'auto' });
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      list.querySelectorAll('.rse-course-hub-row').forEach((row) => row.hidden = !!q && !row.textContent.toLowerCase().includes(q));
      if (q) list.querySelectorAll('.rse-course-hub-section-items').forEach((box) => box.hidden = false);
    });

    const shell = html('div', { id: 'rse-course-hub', class: 'rse-course-hub', dir: pack().direction },
      html('header', { class: 'rse-course-hub-topbar' },
        html('a', { class: 'rse-course-hub-back', href: `${location.origin}/my/`, title: t('courseHub.dashboard'), 'aria-label': t('courseHub.dashboard') }, icon(pack().direction === 'rtl' ? 'chevronRight' : 'chevronLeft')),
        html('div', { class: 'rse-course-hub-title' }, html('span', { text: t('courseHub.title') }), html('strong', { text: courseName })),
        html('div', { class: 'rse-course-hub-top-actions' },
          html('button', { type: 'button', class: 'rse-course-hub-icon', title: t('courseHub.courseNote'), 'aria-label': t('courseHub.courseNote') }, icon('note')),
          html('button', { type: 'button', class: 'rse-course-hub-icon', title: t('palette.title'), 'aria-label': t('palette.title') }, icon('command'))
        )
      ),
      html('main', { class: 'rse-course-hub-main' },
        html('section', { class: 'rse-course-hub-content' },
          html('div', { class: 'rse-course-hub-hero' },
            html('div', { class: 'rse-course-hub-hero-copy' },
              html('span', { class: 'rse-dash-kicker', text: t('course.eyebrow') }),
              html('h1', { text: courseName }),
              html('div', { class: 'rse-course-hub-meta' }, html('span', { text: t('courseHub.completed', { count: completed }) }), html('span', { text: t('courseHub.remaining', { count: Math.max(0, total - completed) }) })),
              next ? html('a', { class: 'rse-dash-primary', href: next.href }, icon('play'), html('span', { text: t('course.continue') })) : null
            ),
            html('div', { class: 'rse-course-hub-progress-ring', style: `--rse-dash-pct:${pct}` }, html('strong', { text: `${pct}%` }), html('small', { text: t('course.progress') }))
          ),
          html('section', { class: 'rse-course-hub-lessons' },
            html('div', { class: 'rse-course-hub-list-head' }, html('h2', { text: t('courseHub.sections') }), html('div', { class: 'rse-course-hub-search-wrap' }, icon('search'), search)),
            list
          )
        ),
        html('aside', { class: 'rse-course-hub-side' },
          html('section', { class: 'rse-course-hub-side-card' }, html('h3', { text: t('dashboard.today') }),
            html('div', { class: 'rse-course-hub-stat-grid' },
              html('div', {}, html('strong', { text: formatTime(todayStudySeconds()) }), html('span', { text: t('dashboard.studyTime') })),
              html('div', {}, html('strong', { text: String(notesForLibrary().length) }), html('span', { text: t('dashboard.notes') })),
              html('div', {}, html('strong', { text: String(dueFlashcards().length) }), html('span', { text: t('dashboard.cardsDue') }))
            )
          ),
          next ? html('section', { class: 'rse-course-hub-side-card next' }, html('span', { class: 'rse-dash-kicker', text: t('courseHub.nextLesson') }), html('strong', { text: next.title }), html('small', { text: next.section }), html('a', { href: next.href, text: t('course.continue') })) : null,
          html('section', { class: 'rse-course-hub-side-card tips' }, icon('note'), html('strong', { text: t('courseHub.courseNote') }), html('p', { text: t('course.subtitle') }), html('button', { type: 'button', class: 'rse-course-hub-note-button', text: t('course.openNotes') }))
        )
      )
    );

    const noteButtons = shell.querySelectorAll('.rse-course-hub-top-actions button:first-child,.rse-course-hub-note-button');
    noteButtons.forEach((button) => button.addEventListener('click', () => switchNote(courseNoteKey()).then(openPanel)));
    shell.querySelector('.rse-course-hub-top-actions button:last-child')?.addEventListener('click', showCommandPalette);
    document.body.append(shell);
    state.courseHub = { shell };
    document.documentElement.classList.add('rse-course-hub-active');
    return true;
  };

  const toggleFocusMode = () => {
    const next = !document.documentElement.classList.contains("rse-focus-mode"); document.documentElement.classList.toggle("rse-focus-mode", next); state.ui.focusMode = next; saveUI();
    const btn = document.getElementById("rse-focus-btn"); if (btn) btn.textContent = next ? t("lesson.exitFocus") : t("lesson.focus");
    toast(next ? t("toast.focusOn") : t("toast.focusOff"));
  };

  const createLessonBar = () => {
    if (!state.settings.stickyLessonBar || !state.lesson.isResource || document.getElementById("rse-lesson-bar")) return;
    const region = document.querySelector("#region-main"); if (!region) return;
    const prev = document.querySelector("#prev-activity-link")?.href; const next = document.querySelector("#next-activity-link")?.href;
    const focusBtn = actionButton(state.ui.focusMode ? t("lesson.exitFocus") : t("lesson.focus"), toggleFocusMode); focusBtn.id = "rse-focus-btn";
    const session = html("span", { id: "rse-session-time", class: "rse-session-time", title: t("lesson.session"), text: "00:00" });
    const bar = html("div", { id: "rse-lesson-bar", class: "rse-lesson-bar", dir: pack().direction },
      html("div", { class: "rse-lesson-meta" }, html("span", { class: "rse-eyebrow", text: state.lesson.section }), html("strong", { text: state.lesson.title }), session),
      html("div", { class: "rse-lesson-actions" }, navButton(t("lesson.previous"), prev), actionButton(t("lesson.notes"), openPanel, true), focusBtn, navButton(t("lesson.next"), next))
    );
    region.prepend(bar);
    clearInterval(state.sessionTimer); state.sessionTimer = setInterval(() => { const value = formatTime((Date.now() - state.sessionStartedAt) / 1000); const el = document.getElementById("rse-session-time"); const watchEl = document.getElementById("rse-watch-session"); if (el) el.textContent = value; if (watchEl) watchEl.textContent = value; }, 1000);
  };

  function navButton(label, href, primary = false) {
    const btn = html("a", { class: `rse-action-btn${primary ? " primary" : ""}${href ? "" : " disabled"}`, text: label, href: href || "#" });
    if (!href) btn.addEventListener("click", (e) => e.preventDefault()); return btn;
  }

  const prefetchNext = () => {
    if (!state.settings.prefetchNext) return; const href = document.querySelector("#next-activity-link")?.href;
    if (!href || document.head.querySelector("link[data-rse-prefetch]")?.href === href) return;
    const link = html("link", { rel: "prefetch", href }); link.dataset.rsePrefetch = "1"; document.head.append(link);
  };

  const videoStorageKey = () => `${state.lesson.courseId}:${state.lesson.lessonId}`;
  const videoState = () => {
    const key = videoStorageKey();
    if (!state.video[key]) state.video[key] = { time: 0, duration: 0, rate: 1, volume: 1, bookmarks: [], annotations: [], chapters: [], introEnd: null, outroStart: null, updatedAt: Date.now() };
    if (!Array.isArray(state.video[key].bookmarks)) state.video[key].bookmarks = [];
    if (!Array.isArray(state.video[key].annotations)) state.video[key].annotations = [];
    if (!Array.isArray(state.video[key].chapters)) state.video[key].chapters = [];
    if (!("introEnd" in state.video[key])) state.video[key].introEnd = null;
    if (!("outroStart" in state.video[key])) state.video[key].outroStart = null;
    return state.video[key];
  };

  const saveVideoProgress = debounce(async () => {
    if (!state.videoEl) return; const current = videoState(); const video = state.videoEl;
    if (state.settings.restoreVideo) current.time = video.ended ? 0 : video.currentTime;
    current.duration = Number.isFinite(video.duration) ? video.duration : 0; current.rate = video.playbackRate; current.volume = video.volume; current.updatedAt = Date.now();
    await storageSet({ [STORAGE.video]: state.video });
  }, 650);

  const restoreVideoProgress = (video) => {
    const saved = videoState();
    const apply = () => {
      if (state.settings.restoreVideo && saved.time > 5 && saved.time < (video.duration || Infinity) - 10) { video.currentTime = saved.time; state.resumeFrom = saved.time; }
      const desiredRate = state.settings.rememberSpeed ? (state.ui.playbackRate || saved.rate) : saved.rate;
      if (desiredRate >= .25 && desiredRate <= 3) video.playbackRate = desiredRate;
      if (saved.volume >= 0 && saved.volume <= 1) video.volume = saved.volume;
      updateVideoToolStatus();
    };
    video.readyState >= 1 ? apply() : video.addEventListener("loadedmetadata", apply, { once: true });
  };

  const updateVideoToolStatus = () => {
    if (!state.videoEl) return;
    const video = state.videoEl;
    const status = document.getElementById("rse-video-status");
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const current = Math.max(0, Number(video.currentTime) || 0);
    if (status) status.textContent = `${formatTime(current)} / ${duration ? formatTime(duration) : "0:00"}`;

    const speedValue = document.getElementById("rse-speed-value");
    if (speedValue) speedValue.textContent = `${video.playbackRate.toFixed(2).replace(/\.00$/, "").replace(/0$/, "")}×`;

    const seek = document.getElementById("rse-seek-range");
    if (seek && !seek.matches(":active")) {
      const progress = duration ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;
      seek.value = duration ? String(Math.round((current / duration) * 1000)) : "0";
      seek.style.setProperty("--rse-progress", `${progress}%`);
      let buffered = 0;
      try {
        if (duration && video.buffered?.length) buffered = Math.min(100, (video.buffered.end(video.buffered.length - 1) / duration) * 100);
      } catch {}
      seek.style.setProperty("--rse-buffered", `${buffered}%`);
    }

    const play = document.getElementById("rse-play-toggle");
    if (play) {
      setIcon(play, video.paused ? "play" : "pause");
      play.title = video.paused ? t("video.play") : t("video.pause");
      play.setAttribute("aria-label", play.title);
    }

    const volume = document.getElementById("rse-volume-range");
    if (volume && !volume.matches(":active")) volume.value = String(Math.round((video.muted ? 0 : video.volume) * 100));
    const mute = document.getElementById("rse-mute-toggle");
    if (mute) {
      const name = video.muted || video.volume === 0 ? "mute" : video.volume < .5 ? "volumeLow" : "volume";
      setIcon(mute, name);
      mute.title = video.muted ? t("video.unmute") : t("video.mute");
      mute.setAttribute("aria-label", mute.title);
    }

    const speed = document.getElementById("rse-speed-select");
    if (speed && String(speed.value) !== String(video.playbackRate)) speed.value = String(video.playbackRate);
    const speedChip = document.getElementById("rse-speed-chip");
    if (speedChip) speedChip.textContent = `${video.playbackRate.toFixed(2).replace(/\.00$/, "").replace(/0$/, "")}×`;

    const progressLabel = document.getElementById("rse-progress-percent");
    if (progressLabel) progressLabel.textContent = duration ? `${Math.round((current / duration) * 100)}%` : "0%";
    updateWatchLearningMeta();
    updatePlayerContextOverlay();
    updatePlaybackStats();
    updateMediaSession();
  };

  const updateWatchLearningMeta = () => {
    const video = state.videoEl;
    if (!video || !state.watch) return;
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    const current = Math.max(0, Number(video.currentTime) || 0);
    const watched = duration ? Math.min(100, Math.max(0, Math.round((current / duration) * 100))) : 0;
    const rate = Math.max(.25, Number(video.playbackRate) || 1);
    const remainingRealSeconds = duration ? Math.max(0, (duration - current) / rate) : 0;
    const watchedEl = document.getElementById("rse-watch-watched");
    const remainingEl = document.getElementById("rse-watch-remaining");
    const finishEl = document.getElementById("rse-watch-finish");
    if (watchedEl) watchedEl.textContent = t("video.watched", { count: watched });
    if (remainingEl) remainingEl.textContent = duration ? t("video.remaining", { time: formatTime(remainingRealSeconds) }) : t("video.remaining", { time: "—" });
    if (finishEl) {
      if (!duration || !state.settings.showFinishTime) finishEl.textContent = "";
      else {
        const finish = new Date(Date.now() + remainingRealSeconds * 1000);
        const code = pack().code || state.settings.language || "fa";
        const clock = finish.toLocaleTimeString(code, { hour: "2-digit", minute: "2-digit" });
        finishEl.textContent = t("video.finishAt", { time: clock });
      }
    }
    updateTranscriptActiveCue();
  };

  const seekVideo = (seconds) => {
    if (!state.videoEl) return;
    state.videoEl.currentTime = Math.max(0, Math.min(state.videoEl.duration || Infinity, state.videoEl.currentTime + seconds));
    updateVideoToolStatus();
  };

  const toggleVideoPlay = () => {
    if (!state.videoEl) return;
    state.videoEl.paused ? state.videoEl.play().catch(() => {}) : state.videoEl.pause();
  };

  const addVideoBookmark = async () => {
    if (!state.videoEl) return;
    const current = videoState(); const time = state.videoEl.currentTime;
    if (!current.bookmarks.some((b) => Math.abs(b.time - time) < 2)) current.bookmarks.push({ id: `${Date.now()}`, time, label: formatTime(time), createdAt: Date.now() });
    current.bookmarks.sort((a, b) => a.time - b.time);
    await storageSet({ [STORAGE.video]: state.video });
    renderVideoBookmarks(); renderWatchBookmarks(); renderWatchMarkers(); renderBookmarkMarkers();
    toast(t("video.bookmarkAdded", { time: formatTime(time) }));
  };

  const removeBookmark = async (bookmark) => {
    const list = videoState().bookmarks;
    const idx = list.findIndex((b) => b.id === bookmark.id);
    if (idx >= 0) list.splice(idx, 1);
    await storageSet({ [STORAGE.video]: state.video });
    renderVideoBookmarks(); renderWatchBookmarks(); renderWatchMarkers(); renderBookmarkMarkers();
  };

  const renderVideoBookmarks = () => {
    const box = document.getElementById("rse-video-bookmarks");
    if (!box) return;
    box.textContent = "";
    if (!state.settings.showBookmarks) { box.hidden = true; return; }
    box.hidden = false;
    const bookmarks = videoState().bookmarks;
    if (!bookmarks.length) return;
    box.append(html("span", { class: "rse-video-bookmark-label", text: t("video.bookmarks") }));
    bookmarks.slice(0, 8).forEach((bookmark) => {
      const chip = html("button", { type: "button", class: "rse-video-bookmark-chip", text: bookmark.label, title: `${t("video.bookmark")} · ${t("video.rightClickDelete")}` });
      chip.addEventListener("click", () => { if (state.videoEl) { state.videoEl.currentTime = bookmark.time; state.videoEl.play().catch(() => {}); } });
      chip.addEventListener("contextmenu", (e) => { e.preventDefault(); removeBookmark(bookmark); });
      box.append(chip);
    });
  };

  const renderWatchBookmarks = () => {
    const box = state.watch?.bookmarkList;
    if (!box) return;
    box.textContent = "";
    const bookmarks = videoState().bookmarks;
    if (!bookmarks.length) {
      box.append(html("div", { class: "rse-watch-empty", text: t("video.noBookmarks") }));
      return;
    }
    bookmarks.forEach((bookmark, index) => {
      const row = html("div", { class: "rse-watch-bookmark-row" },
        html("button", { type: "button", class: "rse-watch-bookmark-jump", text: bookmark.label, title: t("video.jumpBookmark") }),
        html("div", { class: "rse-watch-bookmark-copy" }, html("strong", { text: `${t("video.bookmark")} ${index + 1}` }), html("small", { text: formatTime(bookmark.time) })),
        html("button", { type: "button", class: "rse-watch-bookmark-delete", text: "×", title: t("common.delete") })
      );
      row.querySelector(".rse-watch-bookmark-jump").addEventListener("click", () => { state.videoEl.currentTime = bookmark.time; state.videoEl.play().catch(() => {}); });
      row.querySelector(".rse-watch-bookmark-delete").addEventListener("click", () => removeBookmark(bookmark));
      box.append(row);
    });
  };


  const removeAnnotation = async (annotation) => {
    const list = videoState().annotations;
    const idx = list.findIndex((item) => item.id === annotation.id);
    if (idx >= 0) list.splice(idx, 1);
    await storageSet({ [STORAGE.video]: state.video });
    renderWatchMarkers();
    renderBookmarkMarkers();
  };

  const markerTypeIcon = (type) => {
    if (type === "question") return "question";
    if (type === "important") return "bookmark";
    if (type === "review") return "restart";
    return "note";
  };

  const renderWatchMarkers = () => {
    const box = state.watch?.markerList;
    if (!box) return;
    box.textContent = "";
    const current = videoState();
    const items = [
      ...current.chapters.map((item) => ({ ...item, kind: "chapter", label: item.title })),
      ...current.bookmarks.map((item, index) => ({ ...item, kind: "bookmark", label: `${t("video.bookmark")} ${index + 1}` })),
      ...current.annotations.map((item) => ({ ...item, kind: "annotation", label: item.text }))
    ].sort((a, b) => a.time - b.time);

    if (!items.length) {
      box.append(html("div", { class: "rse-watch-empty", text: t("video.noMarkers") }));
      return;
    }

    items.forEach((item) => {
      const kindLabel = item.kind === "chapter" ? t("chapters.title") : item.kind === "bookmark" ? t("video.bookmark") : t(`capture.${item.type || "note"}`);
      const row = html("div", { class: `rse-marker-row type-${item.type || item.kind}` },
        html("button", { type: "button", class: "rse-marker-time", text: formatTime(item.time), title: t("video.jumpMarker") }),
        html("div", { class: "rse-marker-copy" },
          html("strong", { text: item.label || kindLabel }),
          html("small", { text: kindLabel })
        ),
        html("button", { type: "button", class: "rse-marker-remove", title: t("common.delete"), "aria-label": t("common.delete") }, icon("close"))
      );
      row.querySelector(".rse-marker-time").addEventListener("click", () => {
        if (!state.videoEl) return;
        state.videoEl.currentTime = item.time;
        state.videoEl.play().catch(() => {});
        updateVideoToolStatus();
      });
      row.querySelector(".rse-marker-remove").addEventListener("click", () => {
        if (item.kind === "chapter") removeChapter(item);
        else if (item.kind === "bookmark") removeBookmark(item);
        else removeAnnotation(item);
      });
      box.append(row);
    });
  };

  const renderBookmarkMarkers = () => {
    const box = document.getElementById("rse-bookmark-markers");
    if (!box || !state.videoEl || !Number.isFinite(state.videoEl.duration) || state.videoEl.duration <= 0) return;
    box.textContent = "";
    const duration = state.videoEl.duration;
    const addMarker = (time, cls, title, onClick) => {
      const marker = html("button", { type: "button", class: `rse-bookmark-marker ${cls}`, title, style: `left:${Math.min(100, Math.max(0, (time / duration) * 100))}%` });
      marker.addEventListener("click", (e) => { e.stopPropagation(); onClick?.(); }); box.append(marker);
    };
    videoState().chapters.forEach((chapter) => addMarker(chapter.time, "chapter", `${t("chapters.title")}: ${chapter.title} · ${formatTime(chapter.time)}`, () => { state.videoEl.currentTime = chapter.time; updateVideoToolStatus(); }));
    if (state.settings.timelineAnnotations) {
      videoState().annotations.forEach((annotation) => addMarker(annotation.time, `annotation ${annotation.type || "note"}`, `${t(`capture.${annotation.type || "note"}`)} · ${formatTime(annotation.time)} · ${annotation.text}`, () => { state.videoEl.currentTime = annotation.time; updateVideoToolStatus(); state.watch?.flashFeedback?.(formatTime(annotation.time), markerTypeIcon(annotation.type || "note")); }));
    }
    videoState().bookmarks.forEach((bookmark) => addMarker(bookmark.time, "bookmark", `${t("video.bookmark")} ${bookmark.label}`, () => { state.videoEl.currentTime = bookmark.time; updateVideoToolStatus(); }));
  };

  const setLoopPoint = (which) => {
    if (!state.videoEl) return;
    state.loop[which] = state.videoEl.currentTime;
    toast(t(which === "a" ? "video.loopA" : "video.loopB", { time: formatTime(state.loop[which]) }));
    updateLoopBadge();
  };
  const clearLoop = () => { state.loop = { a: null, b: null }; updateLoopBadge(); toast(t("video.loopCleared")); };
  const updateLoopBadge = () => {
    const badge = document.getElementById("rse-loop-status");
    if (!badge) return;
    badge.textContent = state.loop.a != null || state.loop.b != null ? `A ${state.loop.a != null ? formatTime(state.loop.a) : "—"} · B ${state.loop.b != null ? formatTime(state.loop.b) : "—"}` : "";
  };

  const captureVideoFrame = async () => {
    if (!state.videoEl || !state.settings.screenshotEnabled) return;
    const video = state.videoEl;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 1280; canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("capture failed");
      const url = URL.createObjectURL(blob);
      const a = html("a", { href: url, download: `${sanitizeFilename(state.lesson.title)}-${formatTime(video.currentTime).replaceAll(":", "-")}.png` });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast(t("video.screenshotSaved"));
    } catch { toast(t("video.screenshotFailed")); }
  };

  const stepFrame = (direction) => {
    if (!state.videoEl || !state.settings.frameStepEnabled) return;
    state.videoEl.pause();
    state.videoEl.currentTime = Math.max(0, Math.min(state.videoEl.duration || Infinity, state.videoEl.currentTime + direction * (1 / 25)));
    updateVideoToolStatus();
  };

  const toggleVideoFit = () => {
    const root = document.documentElement;
    const next = !root.classList.contains("rse-video-cover");
    root.classList.toggle("rse-video-cover", next);
    toast(next ? t("video.fitCover") : t("video.fitContain"));
  };

  const toggleMirror = () => {
    const root = document.documentElement;
    const next = !root.classList.contains("rse-video-mirror");
    root.classList.toggle("rse-video-mirror", next);
    toast(next ? t("video.mirrorOn") : t("video.mirrorOff"));
  };


  const applyVideoTransform = () => {
    const zoom = Math.min(2, Math.max(1, Number(state.ui.videoZoom || 1)));
    document.documentElement.style.setProperty("--rse-video-zoom", String(zoom));
    const label = document.getElementById("rse-video-zoom-label");
    if (label) label.textContent = `${Math.round(zoom * 100)}%`;
  };

  const adjustVideoZoom = (delta) => {
    const current = Number(state.ui.videoZoom || 1);
    state.ui.videoZoom = Math.min(2, Math.max(1, Math.round((current + delta) * 10) / 10));
    applyVideoTransform();
    saveUI();
    toast(t("video.zoomValue", { value: Math.round(state.ui.videoZoom * 100) }));
  };

  const resetVideoZoom = () => {
    state.ui.videoZoom = 1;
    applyVideoTransform();
    saveUI();
    toast(t("video.zoomReset"));
  };

  const jumpChapter = (direction) => {
    if (!state.videoEl) return;
    const chapters = [...videoState().chapters].sort((a, b) => a.time - b.time);
    if (!chapters.length) { toast(t("chapters.empty")); return; }
    const now = state.videoEl.currentTime;
    let target;
    if (direction > 0) target = chapters.find((chapter) => chapter.time > now + 1);
    else target = [...chapters].reverse().find((chapter) => chapter.time < now - 1);
    if (!target) target = direction > 0 ? chapters[0] : chapters.at(-1);
    state.videoEl.currentTime = target.time;
    updateVideoToolStatus();
    toast(`${target.title} · ${formatTime(target.time)}`);
  };

  const showPlayerChrome = (force = false) => {
    const shell = state.watch?.shell;
    if (!shell) return;
    state.playerChromeVisible = true;
    shell.classList.add("rse-player-active");
    clearTimeout(state.controlsHideTimer);
    if (!force && state.settings.autoHideControls && state.videoEl && !state.videoEl.paused) {
      state.controlsHideTimer = setTimeout(() => {
        if (!state.videoEl?.paused && !state.playerMenu?.classList.contains("open")) {
          state.playerChromeVisible = false;
          shell.classList.remove("rse-player-active");
        }
      }, 2400);
    }
  };

  const keepPlayerChrome = () => showPlayerChrome(true);

  const closePlayerMenu = () => {
    if (!state.playerMenu) return;
    state.playerMenu.classList.remove("open");
    state.playerMenu.hidden = true;
    state.playerMenu.querySelectorAll(".rse-player-submenu").forEach((menu) => { menu.hidden = true; });
    showPlayerChrome();
  };

  const togglePlayerMenu = () => {
    if (!state.playerMenu) return;
    const opening = state.playerMenu.hidden;
    if (opening) {
      const stageRect = state.watch?.stage?.getBoundingClientRect?.();
      const triggerRect = state.playerMenu.closest(".rse-player-more-wrap")?.getBoundingClientRect?.();
      const stageWidth = Math.max(0, stageRect?.width || window.innerWidth || 0);
      const leftRoom = triggerRect && stageRect ? Math.max(0, triggerRect.right - stageRect.left - 8) : stageWidth - 24;
      const safeWidth = Math.max(220, Math.min(404, stageWidth - 16, leftRoom));
      const verticalRoom = triggerRect && stageRect ? Math.max(0, triggerRect.top - stageRect.top - 12) : (window.innerHeight || 720) - 170;
      const safeHeight = Math.max(240, Math.min(520, verticalRoom));
      state.playerMenu.style.setProperty("--rse-player-menu-width", `${safeWidth}px`);
      state.playerMenu.style.setProperty("--rse-player-menu-height", `${safeHeight}px`);
    }
    state.playerMenu.hidden = !opening;
    state.playerMenu.classList.toggle("open", opening);
    if (opening) keepPlayerChrome(); else showPlayerChrome();
  };

  const playerButton = (iconName, handler, title, opts = {}) => {
    const btn = html("button", {
      class: `rse-player-icon-btn${opts.className ? ` ${opts.className}` : ""}`,
      id: opts.id || null,
      type: "button",
      title,
      "aria-label": title,
      "data-tooltip": title
    }, icon(iconName));
    if (opts.label) btn.append(html("span", { class: "rse-player-button-label", text: opts.label }));
    btn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      handler?.(event);
      showPlayerChrome();
    });
    return btn;
  };

  const copyTimestampLink = async () => {
    if (!state.videoEl) return;
    const url = new URL(location.href);
    url.hash = `t=${Math.floor(state.videoEl.currentTime)}`;
    try { await navigator.clipboard.writeText(url.toString()); toast(t("video.linkCopied")); } catch { toast(t("video.copyFailed")); }
  };

  const restartVideo = () => {
    if (!state.videoEl) return;
    state.videoEl.currentTime = 0;
    state.videoEl.play().catch(() => {});
    updateVideoToolStatus();
  };

  const toggleCaptions = () => {
    if (!state.videoEl) return;
    const tracks = [...(state.videoEl.textTracks || [])].filter((track) => ["captions", "subtitles"].includes(track.kind));
    if (!tracks.length) { toast(t("video.noCaptions")); return; }
    const showing = tracks.some((track) => track.mode === "showing");
    tracks.forEach((track, index) => { track.mode = !showing && index === 0 ? "showing" : "disabled"; });
    toast(!showing ? t("video.captionsOn") : t("video.captionsOff"));
  };

  const setPlaybackRate = (value, announce = true) => {
    if (!state.videoEl) return;
    const rate = Math.min(3, Math.max(.25, Number(value) || 1));
    state.videoEl.playbackRate = rate;
    state.ui.playbackRate = rate;
    saveUI();
    updateVideoToolStatus();
    if (announce) state.watch?.flashFeedback?.(t("video.speedChanged", { value: rate.toFixed(2).replace(/\.00$/, "").replace(/0$/, "") }), "speed");
  };

  const currentChapterAt = (time = state.videoEl?.currentTime || 0) => {
    const chapters = [...videoState().chapters].sort((a, b) => a.time - b.time);
    let current = null;
    for (const chapter of chapters) {
      if (chapter.time <= time + .15) current = chapter;
      else break;
    }
    return current;
  };

  const videoQualityLabel = () => {
    const h = Number(state.videoEl?.videoHeight || 0);
    if (h >= 2160) return "4K";
    if (h >= 1440) return "1440p";
    if (h >= 1080) return "1080p";
    if (h >= 720) return "720p";
    if (h >= 480) return "480p";
    if (h > 0) return `${h}p`;
    return "AUTO";
  };

  const applyCaptionSize = () => {
    const size = ["80", "100", "120", "140"].includes(String(state.settings.captionSize)) ? String(state.settings.captionSize) : "100";
    document.documentElement.dataset.rseCaptionSize = size;
    const label = document.getElementById("rse-caption-size-value");
    if (label) label.textContent = `${size}%`;
  };

  const setCaptionSize = (value) => {
    state.settings.captionSize = String(value);
    applyCaptionSize();
    saveSettingsState();
    toast(t("video.captionSizeChanged", { value: state.settings.captionSize }));
  };

  const toggleRepeatLesson = () => {
    state.settings.repeatLesson = !state.settings.repeatLesson;
    saveSettingsState();
    updateVideoToolStatus();
    toast(state.settings.repeatLesson ? t("video.repeatOn") : t("video.repeatOff"));
  };

  const toggleCinemaMode = () => {
    const active = !document.documentElement.classList.contains("rse-cinema-mode");
    document.documentElement.classList.toggle("rse-cinema-mode", active);
    state.ui.cinemaMode = active;
    saveUI();
    toast(`${t("video.theater")} · ${active ? t("common.on") : t("common.off")}`);
  };

  const updatePlaybackStats = () => {
    const overlay = document.getElementById("rse-playback-stats");
    const video = state.videoEl;
    if (!overlay || overlay.hidden || !video) return;
    let quality = null;
    try { quality = video.getVideoPlaybackQuality?.() || null; } catch {}
    let bufferAhead = 0;
    try {
      if (video.buffered?.length) bufferAhead = Math.max(0, video.buffered.end(video.buffered.length - 1) - video.currentTime);
    } catch {}
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const rows = [
      [t("video.statsResolution"), video.videoWidth && video.videoHeight ? `${video.videoWidth}×${video.videoHeight}` : videoQualityLabel()],
      [t("video.statsPlayback"), `${Number(video.playbackRate || 1).toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}×`],
      [t("video.statsBuffer"), `${bufferAhead.toFixed(1)}s`],
      [t("video.statsFrames"), quality ? `${quality.totalVideoFrames || 0}` : "—"],
      [t("video.statsDropped"), quality ? `${quality.droppedVideoFrames || 0}` : "—"],
      [t("video.statsNetwork"), connection ? [connection.effectiveType, connection.downlink ? `${connection.downlink}Mbps` : ""].filter(Boolean).join(" · ") : "—"]
    ];
    overlay.textContent = "";
    overlay.append(html("strong", { text: t("video.statsTitle") }));
    rows.forEach(([label, value]) => overlay.append(html("div", { class: "rse-stat-row" }, html("span", { text: label }), html("b", { text: value, dir: "ltr" }))));
  };

  const togglePlaybackStats = () => {
    let overlay = document.getElementById("rse-playback-stats");
    if (!overlay && state.watch?.stage) {
      overlay = html("div", { id: "rse-playback-stats", class: "rse-playback-stats", hidden: true, dir: pack().direction });
      state.watch.stage.append(overlay);
    }
    if (!overlay) return;
    overlay.hidden = !overlay.hidden;
    state.ui.showPlaybackStats = !overlay.hidden;
    saveUI();
    updatePlaybackStats();
  };

  const clearSleepTimer = (announce = true) => {
    clearTimeout(state.sleepTimer);
    state.sleepTimer = null;
    state.sleepTimerEndsAt = 0;
    const el = document.getElementById("rse-sleep-status");
    if (el) el.textContent = "";
    if (announce) toast(t("video.sleepTimerOff"));
  };

  const setSleepTimer = (minutes) => {
    clearSleepTimer(false);
    const value = Number(minutes);
    if (!Number.isFinite(value) || value <= 0) { toast(t("video.sleepTimerOff")); return; }
    state.sleepTimerEndsAt = Date.now() + value * 60000;
    state.sleepTimer = setTimeout(() => {
      state.videoEl?.pause();
      state.watch?.flashFeedback?.(t("video.sleepTimerDone"), "timer");
      clearSleepTimer(false);
    }, value * 60000);
    toast(t("video.sleepTimerSet", { count: value }));
    updateVideoToolStatus();
  };

  const setIntroEnd = async () => {
    if (!state.videoEl) return;
    videoState().introEnd = Math.max(0, state.videoEl.currentTime);
    await storageSet({ [STORAGE.video]: state.video });
    updateVideoToolStatus();
    toast(t("video.introMarked", { time: formatTime(videoState().introEnd) }));
  };

  const setOutroStart = async () => {
    if (!state.videoEl) return;
    videoState().outroStart = Math.max(0, state.videoEl.currentTime);
    await storageSet({ [STORAGE.video]: state.video });
    updateVideoToolStatus();
    toast(t("video.outroMarked", { time: formatTime(videoState().outroStart) }));
  };

  const clearSkipSegments = async () => {
    const current = videoState();
    current.introEnd = null;
    current.outroStart = null;
    await storageSet({ [STORAGE.video]: state.video });
    updateVideoToolStatus();
    toast(t("video.segmentsCleared"));
  };

  const updatePlayerContextOverlay = () => {
    const video = state.videoEl;
    if (!video) return;
    const chapter = currentChapterAt(video.currentTime);
    const chapterEl = document.getElementById("rse-current-chapter");
    if (chapterEl) {
      chapterEl.textContent = chapter?.title || state.lesson.section || "";
      chapterEl.hidden = !state.settings.currentChapterOverlay || !chapterEl.textContent;
    }
    const quality = document.getElementById("rse-quality-badge");
    if (quality) quality.textContent = videoQualityLabel();
    const repeat = document.getElementById("rse-repeat-status");
    if (repeat) {
      repeat.textContent = state.settings.repeatLesson ? t("video.repeatOnShort") : "";
      repeat.hidden = !state.settings.repeatLesson;
    }
    const sleep = document.getElementById("rse-sleep-status");
    if (sleep) {
      if (state.sleepTimerEndsAt > Date.now()) {
        const mins = Math.max(1, Math.ceil((state.sleepTimerEndsAt - Date.now()) / 60000));
        sleep.textContent = t("video.sleepShort", { count: mins });
      } else sleep.textContent = "";
    }
    const skipBtn = document.getElementById("rse-skip-segment");
    if (skipBtn) {
      const current = videoState();
      const intro = Number(current.introEnd);
      const outro = Number(current.outroStart);
      const canSkipIntro = Number.isFinite(intro) && intro > 1 && video.currentTime < intro - .5;
      const inOutro = Number.isFinite(outro) && outro > 0 && video.currentTime >= outro && !video.ended;
      skipBtn.hidden = !(canSkipIntro || inOutro);
      skipBtn.dataset.mode = canSkipIntro ? "intro" : inOutro ? "outro" : "";
      skipBtn.textContent = canSkipIntro ? t("video.skipIntro") : t("video.nextLesson");
    }
  };

  const bindMediaSession = (video, prevHref, nextHref) => {
    if (!state.settings.mediaSession || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: state.lesson.title,
        artist: state.lesson.section || t("app.name"),
        album: t("app.name")
      });
      const safe = (name, handler) => { try { navigator.mediaSession.setActionHandler(name, handler); } catch {} };
      safe("play", () => video.play().catch(() => {}));
      safe("pause", () => video.pause());
      safe("seekbackward", (details) => seekVideo(-(details.seekOffset || Math.max(5, Number(state.settings.skipSeconds) || 10))));
      safe("seekforward", (details) => seekVideo(details.seekOffset || Math.max(5, Number(state.settings.skipSeconds) || 10)));
      safe("seekto", (details) => { if (Number.isFinite(details.seekTime)) video.currentTime = details.seekTime; });
      safe("previoustrack", prevHref ? () => { location.href = prevHref; } : null);
      safe("nexttrack", nextHref ? () => { location.href = nextHref; } : null);
      state.mediaSessionBound = true;
    } catch {}
  };

  const updateMediaSession = () => {
    if (!state.settings.mediaSession || !("mediaSession" in navigator) || !state.videoEl) return;
    try {
      navigator.mediaSession.playbackState = state.videoEl.paused ? "paused" : "playing";
      if (Number.isFinite(state.videoEl.duration) && state.videoEl.duration > 0 && Number.isFinite(state.videoEl.currentTime)) {
        navigator.mediaSession.setPositionState({ duration: state.videoEl.duration, playbackRate: state.videoEl.playbackRate || 1, position: Math.min(state.videoEl.duration, Math.max(0, state.videoEl.currentTime)) });
      }
    } catch {}
  };

  const bindHoldToSpeed = (stage, video) => {
    if (!state.settings.holdToSpeed || !stage || !video) return;
    let sx = 0, sy = 0, pointerId = null;
    const cancelPending = () => { clearTimeout(state.speedBoost.timer); state.speedBoost.timer = null; };
    const finish = () => {
      cancelPending();
      if (state.speedBoost.active) {
        const previous = state.speedBoost.previousRate || 1;
        state.speedBoost.active = false;
        video.playbackRate = previous;
        state.ui.playbackRate = previous;
        state.speedBoost.suppressClick = true;
        setTimeout(() => { state.speedBoost.suppressClick = false; }, 160);
        updateVideoToolStatus();
        state.watch?.flashFeedback?.(t("video.speedBoostOff"), "speed");
      }
      pointerId = null;
    };
    stage.addEventListener("pointerdown", (event) => {
      if (!state.settings.holdToSpeed) return;
      if (event.button != null && event.button !== 0) return;
      if (event.target.closest(".rse-player-overlay,.rse-center-play,button,a,input,select,textarea,.rse-skip-segment")) return;
      sx = event.clientX; sy = event.clientY; pointerId = event.pointerId;
      cancelPending();
      state.speedBoost.timer = setTimeout(() => {
        if (pointerId !== event.pointerId || video.paused) return;
        state.speedBoost.previousRate = video.playbackRate || 1;
        state.speedBoost.active = true;
        const boost = Math.min(3, Math.max(1.25, Number(state.settings.speedBoostRate) || 2));
        video.playbackRate = boost;
        state.watch?.flashFeedback?.(t("video.speedBoost", { value: boost }), "speed");
        updateVideoToolStatus();
      }, 420);
    });
    stage.addEventListener("pointermove", (event) => {
      if (pointerId !== event.pointerId || state.speedBoost.active) return;
      if (Math.hypot(event.clientX - sx, event.clientY - sy) > 12) cancelPending();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((name) => stage.addEventListener(name, finish));
  };

  const showVideoShortcutHelp = () => {
    document.getElementById("rse-video-help")?.remove();
    const entries = [
      ["Space / K", t("video.helpPlay")], ["J / L", t("video.helpSeek")], ["← / →", t("video.helpFineSeek")],
      ["↑ / ↓", t("video.helpVolume")], ["[ / ] · < / >", t("video.helpSpeed")], ["C", t("video.helpCaptions")],
      ["R", t("video.helpRepeat")], ["B", t("video.helpBookmark")], ["N", t("video.helpQuickNote")],
      ["Q", t("video.helpQuestion")], ["Shift+N", t("video.helpNotes")], ["Ctrl/⌘+K", t("video.helpPalette")],
      ["S", t("video.helpScreenshot")], [", / .", t("video.helpFrame")], ["Home / End", t("video.helpHomeEnd")],
      ["F", t("video.helpFullscreen")], ["P", t("video.helpPip")], ["0–9", t("video.helpPercent")],
      ["Shift+T", t("video.helpTheater")], ["I", t("video.helpStats")],
      ["+ / -", t("video.zoom")], ["Alt + ← / →", t("chapters.title")], ["Hold", t("video.helpHoldSpeed")]
    ];
    const modal = html("div", { id: "rse-video-help", class: "rse-video-help", dir: pack().direction },
      html("div", { class: "rse-video-help-card" },
        html("div", { class: "rse-video-help-head" }, html("strong", { text: t("shortcuts.title") }), html("button", { type: "button", text: "×", title: t("common.close") })),
        html("div", { class: "rse-video-help-grid" }, ...entries.map(([key, label]) => html("div", { class: "rse-video-help-row" }, html("kbd", { text: key }), html("span", { text: label }))))
      )
    );
    modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest(".rse-video-help-head button")) modal.remove(); });
    (state.watch?.shell || document.body).append(modal);
  };

  const dayKey = (date = new Date()) => {
    const y = date.getFullYear(); const m = String(date.getMonth() + 1).padStart(2, "0"); const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const ensureStudyDay = () => {
    const key = dayKey();
    if (!state.study.days[key]) state.study.days[key] = { seconds: 0, lessons: {}, notes: 0, cards: 0 };
    if (!state.study.days[key].lessons) state.study.days[key].lessons = {};
    return state.study.days[key];
  };

  const saveStudy = debounce(() => storageSet({ [STORAGE.study]: state.study }), 1200);

  const todayStudySeconds = () => Number(ensureStudyDay().seconds || 0);

  const startStudyTracking = (video) => {
    clearInterval(state.studyTimer);
    if (!state.settings.studyTracking || !video) return;
    state.studyTimer = setInterval(() => {
      if (document.hidden || video.paused || video.ended || video.readyState < 2) return;
      const day = ensureStudyDay();
      day.seconds = Number(day.seconds || 0) + 5;
      day.lessons[state.lesson.lessonId] = Number(day.lessons[state.lesson.lessonId] || 0) + 5;
      saveStudy();
      const today = document.getElementById("rse-today-study");
      if (today) today.textContent = t("course.todayValue", { time: formatTime(day.seconds) });
    }, 5000);
  };

  const annotationPrefix = (type, time, text) => {
    const stamp = `[${formatTime(time)}]`;
    if (type === "question") return `> [!QUESTION] ${stamp} ${text}`;
    if (type === "important") return `> [!IMPORTANT] ${stamp} ${text}`;
    if (type === "review") return `- [ ] ${stamp} ${t("review.revisit")}: ${text}`;
    return `- ${stamp} ${text}`;
  };

  const addTimelineAnnotation = async (type, text, time = state.videoEl?.currentTime || 0) => {
    const clean = String(text || "").trim();
    if (!clean) return;
    const current = videoState();
    current.annotations.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2,6)}`, type, text: clean, time, createdAt: Date.now() });
    current.annotations.sort((a, b) => a.time - b.time);
    const note = ensureNote(state.defaultNoteKey);
    note.content = `${String(note.content || "").replace(/\s+$/, "")}\n\n${annotationPrefix(type, time, clean)}\n`;
    note.updatedAt = Date.now();
    state.notes[state.defaultNoteKey] = note;
    const day = ensureStudyDay(); day.notes = Number(day.notes || 0) + 1;
    await storageSet({ [STORAGE.video]: state.video, [STORAGE.notes]: state.notes, [STORAGE.study]: state.study });
    if (state.activeNoteKey === state.defaultNoteKey && state.editor) { state.editor.value = note.content; renderPreview(); renderOutlineAndBacklinks(); }
    renderWatchMarkers(); renderBookmarkMarkers();
    toast(t("capture.saved"));
  };

  const showQuickCapture = (initialType = "note") => {
    if (!state.settings.quickCapture || !state.settings.notesEnabled) { openPanel(); return; }
    document.getElementById("rse-quick-capture")?.remove();
    state.quickCaptureType = initialType;
    const types = [
      ["note", "✎", "capture.note"], ["question", "?", "capture.question"], ["important", "!", "capture.important"], ["review", "↻", "capture.review"]
    ];
    const input = html("textarea", { class: "rse-capture-input", rows: 2, placeholder: t("capture.placeholder"), dir: "auto" });
    const typeRow = html("div", { class: "rse-capture-types" }, ...types.map(([type, icon, key]) => html("button", { type: "button", class: type === initialType ? "active" : "", "data-capture-type": type, title: t(key) }, html("span", { text: icon }), html("small", { text: t(key) }))));
    const box = html("div", { id: "rse-quick-capture", class: "rse-quick-capture", dir: pack().direction },
      html("div", { class: "rse-capture-card" },
        html("div", { class: "rse-capture-head" }, html("div", {}, html("strong", { text: t("capture.title") }), html("span", { text: `${formatTime(state.videoEl?.currentTime || 0)} · ${state.lesson.title}` })), html("button", { type: "button", class: "rse-capture-close", text: "×", title: t("common.close") })),
        typeRow, input,
        html("div", { class: "rse-capture-actions" }, html("span", { text: t("capture.hint") }), html("button", { type: "button", class: "rse-action-btn", "data-capture-full": "1", text: t("notes.openWorkspace") }), html("button", { type: "button", class: "rse-action-btn primary", "data-capture-save": "1", text: t("common.save") }))
      )
    );
    const save = async () => {
      const value = input.value.trim(); if (!value) return;
      await addTimelineAnnotation(state.quickCaptureType, value);
      box.remove(); state.videoEl?.focus?.();
    };
    typeRow.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-capture-type]"); if (!btn) return;
      state.quickCaptureType = btn.dataset.captureType;
      typeRow.querySelectorAll("button").forEach((el) => el.classList.toggle("active", el === btn));
    });
    box.querySelector(".rse-capture-close").addEventListener("click", () => box.remove());
    box.querySelector("[data-capture-full]").addEventListener("click", () => { box.remove(); openPanel(); });
    box.querySelector("[data-capture-save]").addEventListener("click", save);
    box.addEventListener("click", (e) => { if (e.target === box) box.remove(); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); box.remove(); }
      else if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); save(); }
    });
    (state.watch?.shell || document.body).append(box);
    setTimeout(() => input.focus(), 25);
  };

  const addChapter = async (title, time = state.videoEl?.currentTime || 0) => {
    const clean = String(title || "").trim() || t("chapters.untitled");
    const current = videoState();
    current.chapters.push({ id: `${Date.now()}`, time, title: clean, createdAt: Date.now() });
    current.chapters.sort((a, b) => a.time - b.time);
    await storageSet({ [STORAGE.video]: state.video });
    renderWatchChapters(); renderWatchMarkers(); renderBookmarkMarkers(); updatePlayerContextOverlay();
    toast(t("chapters.added", { time: formatTime(time) }));
  };

  const removeChapter = async (chapter) => {
    const list = videoState().chapters; const idx = list.findIndex((item) => item.id === chapter.id);
    if (idx >= 0) list.splice(idx, 1);
    await storageSet({ [STORAGE.video]: state.video }); renderWatchChapters(); renderWatchMarkers(); renderBookmarkMarkers(); updatePlayerContextOverlay();
  };

  const renderWatchChapters = () => {
    const box = state.watch?.chapterList; if (!box) return;
    box.textContent = "";
    const chapters = videoState().chapters;
    if (!chapters.length) { box.append(html("div", { class: "rse-watch-empty", text: t("chapters.empty") })); return; }
    chapters.forEach((chapter) => {
      const row = html("div", { class: "rse-chapter-row" },
        html("button", { type: "button", class: "rse-chapter-jump", text: formatTime(chapter.time) }),
        html("button", { type: "button", class: "rse-chapter-title", text: chapter.title }),
        html("button", { type: "button", class: "rse-chapter-delete", text: "×", title: t("common.delete") })
      );
      row.querySelector(".rse-chapter-jump").addEventListener("click", () => { state.videoEl.currentTime = chapter.time; state.videoEl.play().catch(() => {}); });
      row.querySelector(".rse-chapter-title").addEventListener("click", () => { state.videoEl.currentTime = chapter.time; });
      row.querySelector(".rse-chapter-delete").addEventListener("click", () => removeChapter(chapter));
      box.append(row);
    });
  };

  const addFlashcard = async (question, answer, time = state.videoEl?.currentTime || 0) => {
    const q = String(question || "").trim(); const a = String(answer || "").trim(); if (!q || !a) return;
    state.study.flashcards.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2,6)}`, courseId: state.lesson.courseId, lessonId: state.lesson.lessonId, lessonTitle: state.lesson.title, time, question: q, answer: a, createdAt: Date.now(), dueAt: Date.now(), reps: 0, intervalDays: 0, ease: 2.5 });
    ensureStudyDay().cards = Number(ensureStudyDay().cards || 0) + 1;
    await storageSet({ [STORAGE.study]: state.study });
    toast(t("flashcards.created"));
  };

  const dueFlashcards = () => state.study.flashcards.filter((card) => String(card.courseId) === String(state.lesson.courseId) && Number(card.dueAt || 0) <= Date.now());

  const gradeFlashcard = async (card, grade) => {
    const days = grade === "again" ? 0 : grade === "hard" ? Math.max(1, card.intervalDays || 1) : grade === "easy" ? Math.max(4, Math.round((card.intervalDays || 1) * 3)) : Math.max(2, Math.round((card.intervalDays || 1) * 2));
    card.reps = Number(card.reps || 0) + 1; card.intervalDays = days; card.ease = Math.max(1.3, Number(card.ease || 2.5) + (grade === "easy" ? .15 : grade === "again" ? -.2 : grade === "hard" ? -.08 : .03));
    card.dueAt = Date.now() + days * 86400000;
    await storageSet({ [STORAGE.study]: state.study });
  };

  const showFlashcardReview = () => {
    document.getElementById("rse-card-review")?.remove();
    const queue = dueFlashcards();
    if (!queue.length) { toast(t("flashcards.noneDue")); return; }
    let index = 0; let revealed = false;
    const modal = html("div", { id: "rse-card-review", class: "rse-card-review", dir: pack().direction }, html("div", { class: "rse-card-review-card" }));
    const cardBox = modal.firstElementChild;
    const draw = () => {
      if (index >= queue.length) { modal.remove(); toast(t("flashcards.done")); return; }
      const card = queue[index]; revealed = false; cardBox.textContent = "";
      const answer = html("div", { class: "rse-card-answer", text: card.answer, hidden: true });
      const grades = html("div", { class: "rse-card-grades", hidden: true },
        ...[["again","flashcards.again"],["hard","flashcards.hard"],["good","flashcards.good"],["easy","flashcards.easy"]].map(([grade,key]) => html("button", { type: "button", class: `rse-card-grade ${grade}`, "data-grade": grade, text: t(key) }))
      );
      cardBox.append(
        html("div", { class: "rse-card-review-head" }, html("span", { text: `${index + 1}/${queue.length}` }), html("button", { type: "button", class: "rse-card-close", text: "×" })),
        html("small", { class: "rse-card-source", text: `${card.lessonTitle} · ${formatTime(card.time)}` }),
        html("div", { class: "rse-card-question", text: card.question }), answer,
        html("button", { type: "button", class: "rse-card-reveal primary", text: t("flashcards.showAnswer") }), grades
      );
      cardBox.querySelector(".rse-card-close").addEventListener("click", () => modal.remove());
      cardBox.querySelector(".rse-card-reveal").addEventListener("click", () => { revealed = true; answer.hidden = false; grades.hidden = false; cardBox.querySelector(".rse-card-reveal").hidden = true; });
      grades.addEventListener("click", async (e) => { const btn = e.target.closest("[data-grade]"); if (!btn || !revealed) return; await gradeFlashcard(card, btn.dataset.grade); index += 1; draw(); });
    };
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });
    (state.watch?.shell || document.body).append(modal); draw();
  };

  const showEndLessonReview = () => {
    if (!state.settings.endLessonReview || document.getElementById("rse-end-review")) return;
    clearInterval(state.autoNextTimer);
    const nextHref = document.querySelector("#next-activity-link")?.href;
    const summary = html("textarea", { rows: 3, placeholder: t("review.summaryPlaceholder"), dir: "auto" });
    const q = html("input", { type: "text", placeholder: t("review.cardQuestion"), dir: "auto" });
    const a = html("input", { type: "text", placeholder: t("review.cardAnswer"), dir: "auto" });
    const modal = html("div", { id: "rse-end-review", class: "rse-end-review", dir: pack().direction },
      html("div", { class: "rse-end-review-card" },
        html("div", { class: "rse-review-kicker", text: t("review.complete") }),
        html("h2", { text: state.lesson.title }),
        html("p", { text: t("review.prompt") }),
        html("label", { class: "rse-review-field" }, html("span", { text: t("review.summary") }), summary),
        html("div", { class: "rse-review-card-fields" }, q, a),
        html("div", { class: "rse-review-actions" },
          html("button", { type: "button", class: "rse-action-btn", "data-review": "notes", text: t("review.openNotes") }),
          html("button", { type: "button", class: "rse-action-btn", "data-review": "revisit", text: t("review.markRevisit") }),
          html("button", { type: "button", class: "rse-action-btn", "data-review": "card", text: t("review.createCard") }),
          nextHref ? html("a", { class: "rse-action-btn primary", href: nextHref, text: t("lesson.next") }) : null,
          html("button", { type: "button", class: "rse-review-close", text: "×", title: t("common.close") })
        )
      )
    );
    modal.addEventListener("click", async (e) => {
      const action = e.target.closest("[data-review]")?.dataset.review;
      if (e.target === modal || e.target.closest(".rse-review-close")) { modal.remove(); return; }
      if (action === "notes") { const value = summary.value.trim(); if (value) await addTimelineAnnotation("important", `${t("review.summary")}: ${value}`, Math.max(0, (state.videoEl?.duration || 0) - 1)); modal.remove(); openPanel(); }
      if (action === "revisit") { await addTimelineAnnotation("review", summary.value.trim() || t("review.revisit"), Math.max(0, (state.videoEl?.duration || 0) - 1)); }
      if (action === "card") { await addFlashcard(q.value, a.value, Math.max(0, (state.videoEl?.duration || 0) - 1)); q.value = ""; a.value = ""; }
    });
    (state.watch?.shell || document.body).append(modal);
  };

  const commandActions = () => {
    const base = [
      { icon: "▶", title: t("palette.playPause"), keywords: "play pause", run: toggleVideoPlay },
      { icon: "✎", title: t("palette.quickNote"), keywords: "note timestamp", run: () => showQuickCapture("note") },
      { icon: "?", title: t("palette.question"), keywords: "question", run: () => showQuickCapture("question") },
      { icon: "★", title: t("video.bookmark"), keywords: "bookmark", run: addVideoBookmark },
      { icon: "§", title: t("chapters.add"), keywords: "chapter", run: () => { const name = prompt(t("chapters.prompt"), ""); if (name != null) addChapter(name); } },
      { icon: "▤", title: t("notes.openWorkspace"), keywords: "notes workspace obsidian", run: openPanel },
      { icon: "🃏", title: t("flashcards.review"), keywords: "flashcards review", run: showFlashcardReview },
      { icon: "☷", title: t("video.togglePlaylist"), keywords: "playlist sidebar", run: () => { const hidden = document.documentElement.classList.toggle("rse-watch-sidebar-hidden"); state.ui.watchSidebarHidden = hidden; saveUI(); } },
      { icon: "⚙", title: t("video.playerSettings"), keywords: "settings player quality speed captions", run: togglePlayerMenu },
      { icon: "CC", title: t("video.captions"), keywords: "captions subtitles cc", run: toggleCaptions },
      { icon: "↻", title: t("video.repeatLesson"), keywords: "repeat loop lesson", run: toggleRepeatLesson },
      { icon: "▭", title: t("video.theater"), keywords: "theater cinema layout", run: toggleCinemaMode },
      { icon: "▥", title: t("video.statsTitle"), keywords: "stats nerds resolution dropped frames buffer", run: togglePlaybackStats },
      { icon: "1×", title: `${t("video.speed")} · 1×`, keywords: "speed playback normal", run: () => setPlaybackRate(1) },
      { icon: "1.5×", title: `${t("video.speed")} · 1.5×`, keywords: "speed playback fast", run: () => setPlaybackRate(1.5) },
      { icon: "2×", title: `${t("video.speed")} · 2×`, keywords: "speed playback faster boost", run: () => setPlaybackRate(2) },
      { icon: "⛶", title: t("video.fullscreen"), keywords: "fullscreen", run: () => (state.watch?.shell || state.videoEl?.closest(".video-js"))?.requestFullscreen?.() }
    ];
    const lessons = playlistData().flatMap((section) => section.items.map((item) => ({ icon: item.complete ? "✓" : "○", title: item.title, subtitle: section.title, keywords: `lesson ${section.title}`, href: item.href })));
    return [...base, ...lessons];
  };

  const showCommandPalette = () => {
    if (!state.settings.commandPalette) return;
    document.getElementById("rse-command-palette")?.remove();
    const input = html("input", { type: "search", class: "rse-palette-search", placeholder: t("palette.placeholder"), "aria-label": t("palette.placeholder") });
    const list = html("div", { class: "rse-palette-list" });
    const modal = html("div", { id: "rse-command-palette", class: "rse-command-palette", dir: pack().direction },
      html("div", { class: "rse-palette-card" }, html("div", { class: "rse-palette-head" }, html("span", { text: "⌘K" }), input, html("button", { type: "button", class: "rse-palette-close", text: "×" })), list, html("div", { class: "rse-palette-foot", text: t("palette.hint") }))
    );
    let actions = commandActions(); let selected = 0;
    const draw = () => {
      const query = input.value.trim().toLowerCase();
      const visible = actions.filter((action) => !query || `${action.title} ${action.subtitle || ""} ${action.keywords || ""}`.toLowerCase().includes(query)).slice(0, 16);
      if (selected >= visible.length) selected = 0;
      list.textContent = "";
      visible.forEach((action, index) => {
        const row = html(action.href ? "a" : "button", { class: `rse-palette-item${index === selected ? " selected" : ""}`, href: action.href || null, type: action.href ? null : "button", "data-index": String(index) }, html("span", { class: "rse-palette-icon", text: action.icon }), html("span", { class: "rse-palette-copy" }, html("strong", { text: action.title }), action.subtitle ? html("small", { text: action.subtitle }) : null));
        if (!action.href) row.addEventListener("click", () => { modal.remove(); action.run?.(); });
        list.append(row);
      });
      modal.__visible = visible;
    };
    input.addEventListener("input", () => { selected = 0; draw(); });
    input.addEventListener("keydown", (e) => {
      const visible = modal.__visible || [];
      if (e.key === "ArrowDown") { e.preventDefault(); selected = Math.min(visible.length - 1, selected + 1); draw(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); selected = Math.max(0, selected - 1); draw(); }
      else if (e.key === "Enter" && visible[selected]) { e.preventDefault(); const action = visible[selected]; modal.remove(); if (action.href) location.href = action.href; else action.run?.(); }
      else if (e.key === "Escape") { modal.remove(); }
    });
    modal.querySelector(".rse-palette-close").addEventListener("click", () => modal.remove());
    modal.addEventListener("click", (e) => { if (e.target === modal) modal.remove(); });
    (state.watch?.shell || document.body).append(modal); draw(); setTimeout(() => input.focus(), 20);
  };

  const addQuickTimestampNote = async () => { showQuickCapture("note"); };

  const playlistData = () => [...document.querySelectorAll("#course-index .courseindex-section")].map((section) => ({
    title: section.querySelector("[data-for='section_title']")?.textContent?.trim() || t("course.lessons"),
    items: [...section.querySelectorAll("[data-for='cm']")].map((item) => {
      const link = item.querySelector("a.courseindex-link");
      if (!link || !/\/mod\/resource\/view\.php/.test(link.href)) return null;
      return {
        title: link.textContent.trim(), href: link.href,
        id: queryParam("id", link.href),
        complete: !!item.querySelector(".completion_complete,[data-for='cm_completion'][data-value='1']")
      };
    }).filter(Boolean)
  })).filter((section) => section.items.length);

  const renderWatchPlaylist = () => {
    const box = state.watch?.playlistList;
    if (!box) return;
    box.textContent = "";
    const sections = playlistData();
    sections.forEach((section, sectionIndex) => {
      const hasCurrent = section.items.some((item) => String(item.id) === String(state.lesson.lessonId));
      const collapsedByDefault = !hasCurrent && sectionIndex > 0;
      const itemsBox = html("div", { class: "rse-watch-playlist-items", hidden: collapsedByDefault });
      const sectionHead = html("button", {
        type: "button",
        class: "rse-watch-playlist-section-head",
        "aria-expanded": String(!collapsedByDefault),
        title: collapsedByDefault ? t("video.expandSection") : t("video.collapseSection")
      },
        html("span", { class: "rse-watch-section-copy" },
          html("strong", { text: section.title }),
          html("small", { text: `${section.items.filter((x) => x.complete).length}/${section.items.length}` })
        ),
        icon(pack().direction === "rtl" ? "chevronLeft" : "chevronRight", "rse-section-chevron")
      );
      sectionHead.addEventListener("click", () => {
        const expanded = sectionHead.getAttribute("aria-expanded") === "true";
        sectionHead.setAttribute("aria-expanded", String(!expanded));
        sectionHead.title = expanded ? t("video.expandSection") : t("video.collapseSection");
        itemsBox.hidden = expanded;
      });
      const group = html("section", { class: `rse-watch-playlist-group${hasCurrent ? " current-section" : ""}` }, sectionHead, itemsBox);
      section.items.forEach((item) => {
        const current = String(item.id) === String(state.lesson.lessonId);
        const saved = state.video[`${state.lesson.courseId}:${item.id}`] || {};
        const localProgress = saved.duration > 0 ? Math.min(100, Math.max(0, Math.round((Number(saved.time || 0) / Number(saved.duration)) * 100))) : (item.complete ? 100 : 0);
        const link = html("a", { class: `rse-watch-playlist-item${current ? " current" : ""}`, href: item.href, title: item.title },
          html("span", { class: `rse-watch-play-status${item.complete ? " done" : ""}` }, item.complete ? icon("check") : html("span", { class: "rse-status-dot" })),
          html("span", { class: "rse-watch-play-title-wrap" },
            html("span", { class: "rse-watch-play-title", text: item.title }),
            localProgress > 0 && localProgress < 100 ? html("span", { class: "rse-watch-item-progress" }, html("span", { style: `width:${localProgress}%` })) : null
          ),
          current ? html("span", { class: "rse-watch-now", text: t("video.nowPlaying") }) : localProgress > 0 ? html("small", { class: "rse-watch-item-percent", text: `${localProgress}%` }) : null
        );
        link.addEventListener("mouseenter", () => { const prefetch = html("link", { rel: "prefetch", href: item.href }); prefetch.dataset.rseHoverPrefetch = "1"; document.head.append(prefetch); setTimeout(() => prefetch.remove(), 4000); }, { once: true });
        itemsBox.append(link);
      });
      box.append(group);
    });
  };

  const transcriptTracks = () => {
    const video = state.videoEl;
    if (!video?.textTracks) return [];
    return [...video.textTracks].filter((track) => /subtitles|captions/i.test(track.kind || ""));
  };

  const renderTranscript = () => {
    const box = state.watch?.transcriptList;
    if (!box) return;
    box.textContent = "";
    const tracks = transcriptTracks();
    if (!tracks.length) {
      box.append(html("div", { class: "rse-transcript-empty" }, icon("captions"), html("p", { text: t("video.transcriptUnavailable") })));
      return;
    }
    const track = tracks.find((x) => x.mode === "showing") || tracks[0];
    try { if (track.mode === "disabled") track.mode = "hidden"; } catch {}
    const draw = () => {
      box.textContent = "";
      const cues = track.cues ? [...track.cues] : [];
      const query = state.watch?.transcriptSearch?.value?.trim().toLowerCase() || "";
      const filtered = cues.filter((cue) => !query || String(cue.text || "").toLowerCase().includes(query));
      if (!filtered.length) {
        box.append(html("div", { class: "rse-transcript-empty compact" }, html("p", { text: query ? t("course.searchFound", { count: 0 }) : t("video.transcriptUnavailable") })));
        return;
      }
      filtered.forEach((cue) => {
        const row = html("button", { type: "button", class: "rse-transcript-row", "data-cue-start": String(cue.startTime) },
          html("span", { class: "rse-transcript-time", text: formatTime(cue.startTime) }),
          html("span", { class: "rse-transcript-text", text: cue.text || "" })
        );
        row.addEventListener("click", () => {
          if (!state.videoEl) return;
          state.videoEl.currentTime = cue.startTime;
          state.videoEl.play().catch(() => {});
          updateVideoToolStatus();
        });
        box.append(row);
      });
    };
    if (track.cues?.length) draw();
    else setTimeout(draw, 300);
    state.watch.transcriptDraw = draw;
  };

  const updateTranscriptActiveCue = () => {
    if (!state.watch?.transcriptList || !state.videoEl) return;
    const now = Number(state.videoEl.currentTime || 0);
    let active = null;
    const rows = [...state.watch.transcriptList.querySelectorAll(".rse-transcript-row")];
    rows.forEach((row, index) => {
      const start = Number(row.dataset.cueStart || 0);
      const nextStart = Number(rows[index + 1]?.dataset.cueStart || Infinity);
      const isActive = now >= start && now < nextStart;
      row.classList.toggle("active", isActive);
      if (isActive) active = row;
    });
    if (active && state.ui.watchTab === "transcript" && state.watch.lastTranscriptActive !== active) {
      state.watch.lastTranscriptActive = active;
      active.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  };

  const switchWatchTab = (name) => {
    if (!state.watch) return;
    state.watch.sidebar.querySelectorAll("[data-rse-watch-tab]").forEach((btn) => btn.classList.toggle("active", btn.dataset.rseWatchTab === name));
    state.watch.sidebar.querySelectorAll("[data-rse-watch-pane]").forEach((pane) => pane.hidden = pane.dataset.rseWatchPane !== name);
    state.ui.watchTab = name; saveUI();
    if (name === "transcript") { renderTranscript(); updateTranscriptActiveCue(); }
  };

  const buildWatchSidebar = () => {
    if (!state.watch) return;
    const sidebar = state.watch.sidebar;
    sidebar.textContent = "";

    const tabButton = (name, iconName, label, shortcut = "") => html("button", {
      type: "button",
      class: name === "playlist" ? "active" : "",
      "data-rse-watch-tab": name,
      title: shortcut ? `${label} · ${shortcut}` : label,
      "aria-label": label
    }, icon(iconName), html("span", { text: label }));

    const tabs = html("div", { class: "rse-watch-tabs", dir: pack().direction },
      tabButton("playlist", "chapter", t("video.playlist")),
      tabButton("notes", "note", t("lesson.notes"), "N"),
      state.settings.transcriptPanel ? tabButton("transcript", "captions", t("video.transcript")) : null,
      tabButton("markers", "bookmark", t("video.markers"), "B"),
      tabButton("review", "restart", t("flashcards.review"))
    );

    const playlistPane = html("div", { class: "rse-watch-pane", "data-rse-watch-pane": "playlist" });
    const search = html("input", { type: "search", class: "rse-watch-search", placeholder: t("course.searchLessons"), "aria-label": t("course.searchLessons"), dir: "auto" });
    const searchWrap = html("div", { class: "rse-watch-search-wrap" }, icon("search"), search);
    const playlistList = html("div", { class: "rse-watch-playlist" });
    playlistPane.append(searchWrap, playlistList);

    const notesPane = html("div", { class: "rse-watch-pane rse-watch-notes-pane", "data-rse-watch-pane": "notes", hidden: true },
      html("div", { class: "rse-sidebar-section-head" },
        html("div", {}, html("strong", { text: t("notes.quickCapture") }), html("small", { text: t("notes.quickCaptureHelpShort") })),
        html("kbd", { text: "N" })
      ),
      html("div", { class: "rse-sidebar-note-actions" },
        html("button", { type: "button", class: "rse-side-action primary", "data-quick-type": "note" }, icon("note"), html("span", { text: t("capture.note") })),
        html("button", { type: "button", class: "rse-side-action", "data-quick-type": "question" }, icon("question"), html("span", { text: t("capture.question") })),
        html("button", { type: "button", class: "rse-side-action", "data-quick-type": "important" }, icon("bookmark"), html("span", { text: t("capture.important") })),
        html("button", { type: "button", class: "rse-side-action", "data-open-notes": "1" }, icon("panel"), html("span", { text: t("notes.openWorkspace") }))
      ),
      html("div", { class: "rse-sidebar-tip" }, icon("command"), html("span", { text: t("notes.sidebarTip") }))
    );

    const transcriptPane = html("div", { class: "rse-watch-pane rse-watch-transcript-pane", "data-rse-watch-pane": "transcript", hidden: true },
      html("div", { class: "rse-watch-search-wrap" }, icon("search"), html("input", { type: "search", class: "rse-watch-search rse-transcript-search", placeholder: t("video.transcriptSearch"), "aria-label": t("video.transcriptSearch"), dir: "auto" })),
      html("div", { class: "rse-transcript-list" })
    );

    const markersPane = html("div", { class: "rse-watch-pane", "data-rse-watch-pane": "markers", hidden: true },
      html("div", { class: "rse-marker-toolbar" },
        html("div", { class: "rse-chapter-add", hidden: !state.settings.chapterTools },
          html("input", { type: "text", class: "rse-chapter-input", placeholder: t("chapters.prompt"), dir: "auto" }),
          html("button", { type: "button", class: "rse-marker-add", title: t("chapters.add"), "aria-label": t("chapters.add") }, icon("chapter"))
        ),
        html("button", { type: "button", class: "rse-marker-add", hidden: !state.settings.showBookmarks, "data-add-bookmark": "1", title: t("video.bookmark"), "aria-label": t("video.bookmark") }, icon("bookmark"))
      ),
      html("div", { class: "rse-watch-marker-list" })
    );

    const reviewPane = html("div", { class: "rse-watch-pane", "data-rse-watch-pane": "review", hidden: true },
      html("div", { class: "rse-review-side-card" },
        html("div", { class: "rse-watch-pane-title" },
          html("strong", { text: t("flashcards.review") }),
          html("span", { class: "rse-due-badge", text: String(dueFlashcards().length) })
        ),
        html("p", { text: t("flashcards.sideHelp") }),
        html("button", { type: "button", class: "rse-side-action primary wide", "data-review-cards": "1" }, icon("restart"), html("span", { text: t("flashcards.startReview") })),
        html("button", { type: "button", class: "rse-side-action wide", "data-create-card": "1" }, icon("note"), html("span", { text: t("flashcards.create") }))
      )
    );

    sidebar.append(tabs, playlistPane, notesPane, ...(state.settings.transcriptPanel ? [transcriptPane] : []), markersPane, reviewPane);
    state.watch.playlistList = playlistList;
    state.watch.transcriptList = transcriptPane.querySelector(".rse-transcript-list");
    state.watch.transcriptSearch = transcriptPane.querySelector(".rse-transcript-search");
    state.watch.markerList = markersPane.querySelector(".rse-watch-marker-list");
    state.watch.bookmarkList = null;
    state.watch.chapterList = null;

    tabs.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-rse-watch-tab]");
      if (btn) switchWatchTab(btn.dataset.rseWatchTab);
    });

    search.addEventListener("input", () => {
      const q = search.value.trim().toLocaleLowerCase();
      playlistList.querySelectorAll(".rse-watch-playlist-item").forEach((item) => {
        item.classList.toggle("rse-filter-hidden", !!q && !item.textContent.toLocaleLowerCase().includes(q));
      });
    });

    state.watch.transcriptSearch?.addEventListener("input", () => state.watch?.transcriptDraw?.());

    notesPane.addEventListener("click", (event) => {
      const type = event.target.closest("[data-quick-type]")?.dataset.quickType;
      if (type) showQuickCapture(type);
      if (event.target.closest("[data-open-notes]")) openPanel();
    });

    const chapterInput = markersPane.querySelector(".rse-chapter-input");
    if (state.settings.chapterTools && chapterInput) {
      const saveChapter = () => {
        const value = chapterInput.value.trim();
        if (!value) { chapterInput.focus(); return; }
        addChapter(value);
        chapterInput.value = "";
        chapterInput.focus();
      };
      markersPane.querySelector(".rse-chapter-add .rse-marker-add")?.addEventListener("click", saveChapter);
      chapterInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") { event.preventDefault(); saveChapter(); }
      });
    }
    markersPane.querySelector("[data-add-bookmark]")?.addEventListener("click", addVideoBookmark);

    reviewPane.querySelector("[data-review-cards]").addEventListener("click", showFlashcardReview);
    reviewPane.querySelector("[data-create-card]").addEventListener("click", () => showEndLessonReview());

    renderWatchPlaylist();
    renderWatchMarkers();
    if (state.settings.transcriptPanel) renderTranscript();

    const validTabs = ["playlist", "notes", ...(state.settings.transcriptPanel ? ["transcript"] : []), "markers", "review"];
    switchWatchTab(validTabs.includes(state.ui.watchTab) ? state.ui.watchTab : "playlist");
  };

  const destroyWatchShell = (sessionDisable = false) => {
    if (!state.watch) return;
    const { shell, placeholder, content, tools } = state.watch;
    if (placeholder?.parentNode && content) {
      placeholder.parentNode.insertBefore(content, placeholder.nextSibling);
      if (tools && content.firstChild !== tools) content.insertBefore(tools, content.firstChild);
      placeholder.remove();
    }
    shell?.remove();
    clearTimeout(state.controlsHideTimer);
    clearInterval(state.autoNextTimer);
    state.autoNextTimer = null;
    document.getElementById("rse-up-next")?.remove();
    state.watch = null;
    state.playerMenu = null;
    document.documentElement.classList.remove("rse-watch-active", "rse-watch-sidebar-hidden", "rse-resizing");
    if (sessionDisable) { state.ui.watchSessionDisabled = true; toast(t("video.standardView")); }
  };

  const createWatchShell = (video, player, host, tools) => {
    if (!state.settings.watchMode || state.ui.watchSessionDisabled || !state.lesson.isResource || state.watch || document.getElementById("rse-watch-shell")) return;
    const content = host.closest(".resourcecontent") || host;
    if (!content?.parentNode) return;

    const placeholder = document.createComment("rse-watch-placeholder");
    content.parentNode.insertBefore(placeholder, content);

    const courseUrl = `https://training.ravinacademy.com/course/view.php?id=${encodeURIComponent(state.lesson.courseId)}`;
    const prev = document.querySelector("#prev-activity-link")?.href;
    const next = document.querySelector("#next-activity-link")?.href;
    const flatPlaylist = playlistData().flatMap((section) => section.items);
    const currentIndex = flatPlaylist.findIndex((item) => String(item.id) === String(state.lesson.lessonId));
    const lessonPosition = currentIndex >= 0 ? `${currentIndex + 1}/${flatPlaylist.length}` : "";

    const sidebar = html("aside", { class: "rse-watch-sidebar", dir: pack().direction, "aria-label": t("video.studyPanel") });
    const stage = html("div", { class: "rse-watch-stage", tabindex: "0", "aria-label": state.lesson.title });
    const feedback = html("div", { id: "rse-player-feedback", class: "rse-player-feedback", "aria-live": "polite" });
    const seekGestureBack = html("div", { class: "rse-seek-gesture back", "aria-hidden": "true" }, icon("back10"), html("span"));
    const seekGestureForward = html("div", { class: "rse-seek-gesture forward", "aria-hidden": "true" }, icon("forward10"), html("span"));
    const centerPlay = html("button", { type: "button", class: "rse-center-play", title: t("video.play"), "aria-label": t("video.play") }, icon("play"));
    const buffering = html("div", { class: "rse-buffering-indicator", "aria-live": "polite" }, html("span", { class: "rse-buffer-spinner" }), html("span", { text: t("video.buffering") }));
    const topOverlay = html("div", { class: "rse-player-top-overlay", dir: pack().direction },
      html("div", { class: "rse-player-top-copy" },
        html("strong", { text: state.lesson.title }),
        html("span", { id: "rse-current-chapter", class: "rse-current-chapter", text: state.lesson.section })
      ),
      html("div", { class: "rse-player-top-badges", dir: "ltr" },
        html("span", { id: "rse-repeat-status", class: "rse-player-status-pill", hidden: true }),
        html("span", { id: "rse-sleep-status", class: "rse-player-status-pill" }),
        html("span", { id: "rse-quality-badge", class: "rse-quality-badge", text: "AUTO" })
      )
    );
    const skipSegment = html("button", { id: "rse-skip-segment", class: "rse-skip-segment", type: "button", hidden: true });

    const headerTitle = html("div", { class: "rse-watch-header-title", dir: pack().direction },
      html("div", { class: "rse-watch-breadcrumb" },
        html("span", { text: state.lesson.section }),
        lessonPosition ? html("span", { class: "rse-header-position", text: lessonPosition }) : null
      ),
      html("strong", { text: state.lesson.title })
    );

    const iconHeaderButton = (iconName, title, action, extra = "") => {
      const btn = html("button", { type: "button", class: `rse-watch-header-btn${extra ? ` ${extra}` : ""}`, title, "aria-label": title }, icon(iconName));
      btn.addEventListener("click", action);
      return btn;
    };

    const navBackIcon = pack().direction === "rtl" ? "chevronRight" : "chevronLeft";
    const navNextIcon = pack().direction === "rtl" ? "chevronLeft" : "chevronRight";

    const lessonInfo = html("section", { class: "rse-watch-lesson-info", dir: pack().direction },
      html("div", { class: "rse-watch-lesson-copy" },
        html("strong", { text: state.lesson.title }),
        html("div", { class: "rse-watch-learning-meta" },
          html("span", { id: "rse-watch-watched", text: t("video.watched", { count: 0 }) }),
          html("span", { id: "rse-watch-remaining", text: t("video.remaining", { time: "—" }) }),
          state.settings.showFinishTime ? html("span", { id: "rse-watch-finish", text: "" }) : null
        )
      ),
      html("div", { class: "rse-watch-lesson-actions" },
        prev ? html("a", { class: "rse-watch-lesson-action", href: prev, title: t("lesson.previous") }, icon(navBackIcon), html("span", { text: t("lesson.previous") })) : null,
        html("button", { type: "button", class: "rse-watch-lesson-action", "data-rse-quick-note": "1" }, icon("note"), html("span", { text: t("capture.note") })),
        state.settings.showBookmarks ? html("button", { type: "button", class: "rse-watch-lesson-action", "data-rse-quick-bookmark": "1" }, icon("bookmark"), html("span", { text: t("video.bookmark") })) : null,
        next ? html("a", { class: "rse-watch-lesson-action primary", href: next, title: t("lesson.next") }, html("span", { text: t("lesson.next") }), icon(navNextIcon)) : null
      )
    );

    const shell = html("div", { id: "rse-watch-shell", class: `rse-watch-shell rse-player-active${state.settings.ambientPlayer ? " rse-ambient-player" : ""}`, dir: pack().direction },
      html("header", { class: "rse-watch-header" },
        html("div", { class: "rse-watch-header-start" },
          html("a", { class: "rse-watch-course-back", href: courseUrl, title: t("video.backToCourse"), "aria-label": t("video.backToCourse") }, icon(navBackIcon)),
          html("a", { class: "rse-watch-brand", href: courseUrl, title: t("video.backToCourse") },
            html("span", { text: "R+" }),
            html("strong", { text: t("app.name") })
          )
        ),
        headerTitle,
        html("div", { class: "rse-watch-header-actions" },
          html("span", { id: "rse-today-study", class: "rse-today-study", text: t("course.todayValue", { time: formatTime(todayStudySeconds()) }) }),
          iconHeaderButton("command", t("palette.title"), showCommandPalette, "rse-palette-trigger"),
          iconHeaderButton("note", t("lesson.notes"), openPanel),
          iconHeaderButton("theater", t("video.theater"), toggleCinemaMode),
          iconHeaderButton("panel", t("video.togglePlaylist"), () => {
            const hidden = document.documentElement.classList.toggle("rse-watch-sidebar-hidden");
            state.ui.watchSidebarHidden = hidden;
            saveUI();
          }),
          iconHeaderButton("exit", t("video.exitWatchMode"), () => destroyWatchShell(true))
        )
      ),
      html("div", { class: `rse-watch-body${state.settings.playlistSidebar ? "" : " no-sidebar"}` },
        html("main", { class: "rse-watch-main" }, stage, lessonInfo),
        html("div", { class: "rse-watch-resizer", role: "separator", "aria-label": t("video.resizeSidebar"), tabindex: "0" }),
        sidebar
      )
    );

    document.body.append(shell);
    stage.append(content, topOverlay, feedback, seekGestureBack, seekGestureForward, centerPlay, buffering, skipSegment, tools);
    state.watch = { shell, placeholder, content, tools, stage, sidebar, feedback, seekGestureBack, seekGestureForward, centerPlay, buffering, topOverlay, skipSegment, lessonInfo };
    document.documentElement.classList.add("rse-watch-active");
    const compactWatchViewport = window.matchMedia?.("(max-width: 700px)")?.matches;
    if (!state.settings.playlistSidebar || state.ui.watchSidebarHidden || compactWatchViewport) document.documentElement.classList.add("rse-watch-sidebar-hidden");
    if (state.ui.watchSidebarWidth) shell.style.setProperty("--rse-watch-side", `${state.ui.watchSidebarWidth}px`);
    applyVideoTransform();
    buildWatchSidebar();
    lessonInfo.querySelector("[data-rse-quick-note]")?.addEventListener("click", () => showQuickCapture("note"));
    lessonInfo.querySelector("[data-rse-quick-bookmark]")?.addEventListener("click", addVideoBookmark);
    skipSegment.addEventListener("click", () => {
      const mode = skipSegment.dataset.mode;
      if (mode === "intro" && Number.isFinite(Number(videoState().introEnd))) {
        video.currentTime = Math.min(video.duration || Infinity, Number(videoState().introEnd) + .05);
        state.watch?.flashFeedback?.(t("video.introSkipped"), "forward10");
      } else if (mode === "outro") {
        const href = document.querySelector("#next-activity-link")?.href;
        if (href) location.href = href;
      }
      updateVideoToolStatus();
    });
    applyCaptionSize();
    if (state.ui.cinemaMode) document.documentElement.classList.add("rse-cinema-mode");
    if (state.ui.showPlaybackStats) {
      const stats = html("div", { id: "rse-playback-stats", class: "rse-playback-stats", dir: pack().direction });
      stage.append(stats);
      updatePlaybackStats();
    }
    bindMediaSession(video, prev, next);
    bindHoldToSpeed(stage, video);

    const resizeHandle = shell.querySelector(".rse-watch-resizer");
    let resizing = false;
    const applySidebarWidth = (clientX) => {
      if (document.documentElement.classList.contains("rse-watch-sidebar-hidden")) return;
      const rect = shell.getBoundingClientRect();
      const raw = rect.right - clientX;
      const width = Math.round(Math.max(280, Math.min(500, raw)));
      shell.style.setProperty("--rse-watch-side", `${width}px`);
      state.ui.watchSidebarWidth = width;
    };
    resizeHandle.addEventListener("pointerdown", (event) => {
      resizing = true;
      resizeHandle.setPointerCapture?.(event.pointerId);
      document.documentElement.classList.add("rse-resizing");
    });
    resizeHandle.addEventListener("pointermove", (event) => { if (resizing) applySidebarWidth(event.clientX); });
    const finishResize = () => {
      if (!resizing) return;
      resizing = false;
      document.documentElement.classList.remove("rse-resizing");
      saveUI();
    };
    resizeHandle.addEventListener("pointerup", finishResize);
    resizeHandle.addEventListener("pointercancel", finishResize);
    resizeHandle.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const current = Number(state.ui.watchSidebarWidth || 340);
      const delta = event.key === "ArrowLeft" ? 20 : -20;
      const width = Math.max(280, Math.min(500, current + delta));
      state.ui.watchSidebarWidth = width;
      shell.style.setProperty("--rse-watch-side", `${width}px`);
      saveUI();
    });

    const flashFeedback = (message, iconName = "") => {
      feedback.textContent = "";
      if (iconName) feedback.append(icon(iconName));
      feedback.append(html("span", { text: message }));
      feedback.classList.add("show");
      clearTimeout(feedback.__timer);
      feedback.__timer = setTimeout(() => feedback.classList.remove("show"), 650);
    };
    state.watch.flashFeedback = flashFeedback;
    state.watch.showSeekGesture = (direction, count) => {
      const node = direction === "back" ? seekGestureBack : seekGestureForward;
      const label = node?.querySelector("span:not(.rse-icon)");
      if (!node || !label) return;
      label.textContent = `${direction === "back" ? "−" : "+"}${count}s`;
      node.classList.remove("show");
      void node.offsetWidth;
      node.classList.add("show");
      clearTimeout(node.__timer);
      node.__timer = setTimeout(() => node.classList.remove("show"), 520);
    };
    if (state.resumeFrom > 5) {
      const resumeAt = state.resumeFrom;
      state.resumeFrom = 0;
      setTimeout(() => flashFeedback(t("video.resumeAt", { time: formatTime(resumeAt) }), "play"), 180);
    }

    video.addEventListener("waiting", () => buffering.classList.add("show"));
    video.addEventListener("stalled", () => buffering.classList.add("show"));
    ["playing", "canplay", "pause", "ended"].forEach((name) => video.addEventListener(name, () => buffering.classList.remove("show")));

    const stagePointer = (event) => {
      if (event.target.closest(".rse-player-overlay,.rse-center-play,.vjs-control-bar,.vjs-big-play-button")) return;
      showPlayerChrome();
    };
    stage.addEventListener("pointermove", stagePointer);
    stage.addEventListener("pointerenter", () => showPlayerChrome());
    stage.addEventListener("pointerleave", () => {
      if (state.settings.autoHideControls && !video.paused && !state.playerMenu?.classList.contains("open")) {
        clearTimeout(state.controlsHideTimer);
        state.controlsHideTimer = setTimeout(() => shell.classList.remove("rse-player-active"), 700);
      }
    });

    centerPlay.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleVideoPlay();
      showPlayerChrome();
    });

    if (state.settings.singleClickPlay) {
      stage.addEventListener("click", (event) => {
        if (state.speedBoost.suppressClick) { event.preventDefault(); event.stopPropagation(); return; }
        if (event.detail > 1) return;
        if (event.target.closest(".rse-player-overlay,.rse-center-play,.vjs-big-play-button,button,a,input,select,textarea")) return;
        if (!event.target.closest(".video-js,.mediaplugin_videojs,.resourcecontent,.rse-watch-stage")) return;
        toggleVideoPlay();
        showPlayerChrome();
      });
    }

    if (state.settings.doubleClickSeek) {
      stage.addEventListener("dblclick", (event) => {
        if (event.target.closest(".rse-player-overlay,button,a,input,select,textarea")) return;
        const rect = stage.getBoundingClientRect();
        const x = (event.clientX - rect.left) / Math.max(1, rect.width);
        event.preventDefault();
        event.stopPropagation();
        const skip = Math.max(5, Number(state.settings.skipSeconds) || 10);
        if (x < .35) {
          seekVideo(-skip);
          state.watch?.showSeekGesture?.("back", skip);
        } else if (x > .65) {
          seekVideo(skip);
          state.watch?.showSeekGesture?.("forward", skip);
        } else {
          const action = document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen?.();
          action?.catch?.(() => {});
        }
      }, true);
    }

    video.addEventListener("play", () => {
      centerPlay.classList.add("hidden");
      showPlayerChrome();
    });
    video.addEventListener("pause", () => {
      centerPlay.classList.remove("hidden");
      keepPlayerChrome();
    });
    video.addEventListener("ended", () => {
      centerPlay.classList.remove("hidden");
      keepPlayerChrome();
    });
    centerPlay.classList.toggle("hidden", !video.paused);

    shell.addEventListener("click", (event) => {
      if (state.playerMenu && !state.playerMenu.hidden && !event.target.closest(".rse-player-menu,.rse-more-trigger")) closePlayerMenu();
    });
    showPlayerChrome();
  };

  const clearUpNext = () => {
    clearInterval(state.autoNextTimer);
    state.autoNextTimer = null;
    document.getElementById("rse-up-next")?.remove();
  };

  const showUpNextOverlay = () => {
    clearUpNext();
    const stage = state.watch?.stage;
    const video = state.videoEl;
    if (!stage || !video) {
      if (state.settings.endLessonReview) showEndLessonReview();
      return;
    }

    const nextLink = document.querySelector("#next-activity-link");
    const nextHref = nextLink?.href || "";
    const nextTitle = nextLink?.textContent?.trim() || t("lesson.next");
    const countdown = html("span", { class: "rse-up-next-countdown", text: state.settings.autoplayNext && nextHref ? t("video.autoplayIn", { count: 5 }) : t("video.autoplayOff") });
    const autoplay = html("button", {
      type: "button",
      class: "rse-up-next-autoplay",
      "aria-pressed": String(!!state.settings.autoplayNext)
    }, html("span", { class: "rse-up-next-toggle-dot" }), html("span", { text: t("settings.autoplayNext") }));

    const card = html("div", { id: "rse-up-next", class: "rse-up-next", dir: pack().direction },
      html("div", { class: "rse-up-next-card" },
        html("span", { class: "rse-up-next-kicker", text: t("video.lessonFinished") }),
        html("h3", { text: state.lesson.title }),
        nextHref ? html("div", { class: "rse-up-next-next" },
          html("span", { text: t("video.upNext") }),
          html("strong", { text: nextTitle }),
          countdown
        ) : null,
        html("div", { class: "rse-up-next-actions" },
          html("button", { type: "button", class: "rse-up-next-btn", "data-up-next": "replay" }, icon("restart"), html("span", { text: t("video.replay") })),
          state.settings.endLessonReview ? html("button", { type: "button", class: "rse-up-next-btn", "data-up-next": "review" }, icon("note"), html("span", { text: t("video.reviewLesson") })) : null,
          nextHref ? html("a", { class: "rse-up-next-btn primary", href: nextHref }, html("span", { text: t("video.playNextNow") }), icon(pack().direction === "rtl" ? "chevronLeft" : "chevronRight")) : null
        ),
        nextHref ? autoplay : null
      )
    );

    card.addEventListener("click", (event) => {
      const action = event.target.closest("[data-up-next]")?.dataset.upNext;
      if (action === "replay") {
        event.preventDefault();
        clearUpNext();
        video.currentTime = 0;
        video.play().catch(() => {});
      } else if (action === "review") {
        event.preventDefault();
        clearUpNext();
        showEndLessonReview();
      }
    });
    autoplay?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      state.settings.autoplayNext = !state.settings.autoplayNext;
      autoplay.setAttribute("aria-pressed", String(state.settings.autoplayNext));
      saveSettingsState();
      clearInterval(state.autoNextTimer);
      state.autoNextTimer = null;
      if (!state.settings.autoplayNext) countdown.textContent = t("video.autoplayOff");
      else startCountdown();
    });

    stage.append(card);

    const startCountdown = () => {
      if (!state.settings.autoplayNext || !nextHref) return;
      let remaining = 5;
      const tick = () => {
        countdown.textContent = t("video.autoplayIn", { count: remaining });
        if (remaining <= 0) {
          clearInterval(state.autoNextTimer);
          state.autoNextTimer = null;
          location.href = nextHref;
          return;
        }
        remaining -= 1;
      };
      tick();
      state.autoNextTimer = setInterval(tick, 1000);
    };
    startCountdown();
  };

  const scheduleAutoNext = () => showUpNextOverlay();

  const videoButton = (label, handler, title = label, id = "") => {
    const btn = html("button", { class: "rse-video-btn", id: id || null, type: "button", text: label, title, "aria-label": title });
    btn.addEventListener("click", handler); return btn;
  };

  const enhanceVideo = (video) => {
    if (!state.settings.videoEnabled || video.dataset.rseEnhanced === "1") return;
    video.dataset.rseEnhanced = "1";
    state.videoEl = video;
    restoreVideoProgress(video);
    applyCaptionSize();

    if (!window.__RSE_V8_VISIBILITY_BOUND__) {
      window.__RSE_V8_VISIBILITY_BOUND__ = true;
      document.addEventListener("visibilitychange", () => {
        if (!state.settings.pauseOnHidden || !state.videoEl) return;
        if (document.hidden && !state.videoEl.paused && !state.videoEl.ended) {
          state.wasPlayingBeforeHidden = true;
          state.videoEl.pause();
        } else if (!document.hidden && state.wasPlayingBeforeHidden) {
          state.wasPlayingBeforeHidden = false;
          state.watch?.flashFeedback?.(t("video.pausedHidden"), "pause");
        }
      });
    }

    const player = video.closest(".video-js") || video.parentElement;
    const host = player?.closest(".mediaplugin_videojs") || player?.parentElement;
    if (!host) return;

    const speeds = [.25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3];
    const getSkip = () => Math.max(5, Number(state.settings.skipSeconds) || 10);

    const speed = html("select", {
      id: "rse-speed-select",
      class: "rse-settings-select",
      title: t("video.speed"),
      "aria-label": t("video.speed"),
      dir: "ltr"
    });
    speeds.forEach((value) => speed.append(html("option", { value: String(value), text: `${value}×` })));
    speed.value = String(video.playbackRate || 1);
    speed.addEventListener("change", () => setPlaybackRate(Number(speed.value), false));

    const skipSelect = html("select", { class: "rse-settings-select compact", dir: "ltr", title: t("settings.skipSeconds") });
    [5,10,15,30].forEach((value) => skipSelect.append(html("option", { value: String(value), text: `${value}s` })));
    skipSelect.value = String(state.settings.skipSeconds || "10");
    skipSelect.addEventListener("change", () => {
      state.settings.skipSeconds = skipSelect.value;
      saveSettingsState();
      toast(t("video.skipChanged", { count: skipSelect.value }));
    });

    const seek = html("input", {
      id: "rse-seek-range",
      class: "rse-seek-range",
      type: "range",
      min: "0",
      max: "1000",
      step: "1",
      value: "0",
      "aria-label": t("video.seek")
    });
    const seekTooltip = html("div", { id: "rse-seek-tooltip", class: "rse-seek-tooltip", text: "0:00" });
    seek.addEventListener("input", () => {
      if (Number.isFinite(video.duration)) video.currentTime = video.duration * (Number(seek.value) / 1000);
      updateVideoToolStatus();
    });
    if (state.settings.hoverTimePreview) {
      seek.addEventListener("pointermove", (event) => {
        if (!Number.isFinite(video.duration) || video.duration <= 0) return;
        const rect = seek.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)));
        seekTooltip.textContent = formatTime(video.duration * ratio);
        seekTooltip.style.left = `${ratio * 100}%`;
        seekTooltip.classList.add("show");
      });
      seek.addEventListener("pointerleave", () => seekTooltip.classList.remove("show"));
    }

    const volume = html("input", {
      id: "rse-volume-range",
      class: "rse-volume-range",
      type: "range",
      min: "0",
      max: "100",
      step: "1",
      value: String(Math.round(video.volume * 100)),
      "aria-label": t("video.volume")
    });
    volume.addEventListener("input", () => {
      video.muted = false;
      video.volume = Number(volume.value) / 100;
      updateVideoToolStatus();
      saveVideoProgress();
    });

    const menu = html("div", { class: "rse-player-menu rse-player-settings-menu", hidden: true, dir: pack().direction });
    state.playerMenu = menu;

    const menuAction = (iconName, label, handler, opts = {}) => {
      const btn = html("button", {
        type: "button",
        class: `rse-player-menu-item${opts.danger ? " danger" : ""}${opts.wide ? " wide" : ""}`,
        title: label,
        "aria-label": label
      }, icon(iconName), html("span", { text: label }), opts.meta ? html("small", { text: opts.meta }) : null);
      btn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        handler?.();
        if (!opts.keepOpen) closePlayerMenu();
      });
      return btn;
    };

    const toggleRow = (label, getter, setter) => {
      const button = html("button", { type: "button", class: "rse-modern-toggle", "aria-pressed": String(!!getter()) }, html("span", { class: "rse-modern-toggle-dot" }));
      const update = () => button.setAttribute("aria-pressed", String(!!getter()));
      button.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); setter(!getter()); update(); });
      return html("div", { class: "rse-player-setting-row" }, html("span", { text: label }), button);
    };

    const speedPresets = html("div", { class: "rse-speed-presets", dir: "ltr" },
      ...[1,1.25,1.5,2].map((value) => {
        const btn = html("button", { type: "button", text: `${value}×`, class: "rse-preset-chip" });
        btn.addEventListener("click", (event) => { event.stopPropagation(); setPlaybackRate(value); });
        return btn;
      })
    );

    const captionSizes = html("div", { class: "rse-caption-size-row", dir: "ltr" },
      ...[80,100,120,140].map((value) => {
        const btn = html("button", { type: "button", class: `rse-preset-chip${String(state.settings.captionSize) === String(value) ? " active" : ""}`, text: `${value}%` });
        btn.addEventListener("click", (event) => {
          event.stopPropagation();
          setCaptionSize(value);
          captionSizes.querySelectorAll("button").forEach((el) => el.classList.toggle("active", el === btn));
        });
        return btn;
      })
    );

    const sleepPresets = html("div", { class: "rse-sleep-presets", dir: "ltr" },
      ...[10,20,30].map((value) => {
        const btn = html("button", { type: "button", class: "rse-preset-chip", text: `${value}m` });
        btn.addEventListener("click", (event) => { event.stopPropagation(); setSleepTimer(value); });
        return btn;
      }),
      (() => {
        const btn = html("button", { type: "button", class: "rse-preset-chip", text: "Off" });
        btn.addEventListener("click", (event) => { event.stopPropagation(); clearSleepTimer(); });
        return btn;
      })()
    );

    const zoomRow = html("div", { class: "rse-player-menu-row rse-zoom-row" },
      html("span", { class: "rse-menu-row-label", text: t("video.zoom") }),
      html("div", { class: "rse-menu-row-actions" },
        playerButton("zoomOut", () => adjustVideoZoom(-.1), t("video.zoomOut"), { className: "rse-menu-mini" }),
        html("button", { id: "rse-video-zoom-label", type: "button", class: "rse-zoom-reset", text: `${Math.round(Number(state.ui.videoZoom || 1) * 100)}%`, title: t("video.zoomReset") }),
        playerButton("zoomIn", () => adjustVideoZoom(.1), t("video.zoomIn"), { className: "rse-menu-mini" })
      )
    );
    zoomRow.querySelector(".rse-zoom-reset").addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); resetVideoZoom(); });

    const loopRow = html("div", { class: "rse-player-menu-row" },
      html("span", { class: "rse-menu-row-label", text: t("video.loop") }),
      html("div", { class: "rse-menu-row-actions" },
        html("button", { type: "button", class: "rse-menu-chip", text: "A", title: t("video.loopStart") }),
        html("button", { type: "button", class: "rse-menu-chip", text: "B", title: t("video.loopEnd") }),
        html("button", { type: "button", class: "rse-menu-chip", text: "×", title: t("video.loopClear") })
      )
    );
    const loopButtons = loopRow.querySelectorAll(".rse-menu-chip");
    loopButtons[0].addEventListener("click", (event) => { event.stopPropagation(); setLoopPoint("a"); });
    loopButtons[1].addEventListener("click", (event) => { event.stopPropagation(); setLoopPoint("b"); });
    loopButtons[2].addEventListener("click", (event) => { event.stopPropagation(); clearLoop(); });

    const infoRow = html("div", { class: "rse-player-video-info" },
      html("div", {}, icon("quality"), html("span", { text: t("video.sourceQuality") })),
      html("strong", { id: "rse-menu-quality", text: videoQualityLabel(), dir: "ltr" })
    );

    const settingsTabs = html("div", { class: "rse-player-settings-tabs", role: "tablist", "aria-label": t("video.playerSettings") });
    const settingsBody = html("div", { class: "rse-player-settings-pages" });
    const makeSettingsPage = (name, label, ...children) => {
      const button = html("button", {
        type: "button",
        class: `rse-player-settings-tab${name === "playback" ? " active" : ""}`,
        role: "tab",
        "aria-selected": String(name === "playback"),
        "data-settings-tab": name,
        text: label
      });
      const page = html("section", {
        class: `rse-player-settings-page${name === "playback" ? " active" : ""}`,
        role: "tabpanel",
        "data-settings-page": name,
        hidden: name !== "playback"
      }, ...children.filter(Boolean));
      settingsTabs.append(button);
      settingsBody.append(page);
      return { button, page };
    };

    const playbackPage = makeSettingsPage("playback", t("video.settingsPlayback"),
      infoRow,
      html("div", { class: "rse-player-setting-row" }, html("span", { text: t("video.speed") }), speed),
      html("div", { class: "rse-player-setting-row stacked" }, html("span", { text: t("video.speedPresets") }), speedPresets),
      html("div", { class: "rse-player-setting-row" }, html("span", { text: t("settings.skipSeconds") }), skipSelect),
      toggleRow(t("video.repeatLesson"), () => state.settings.repeatLesson, (value) => { state.settings.repeatLesson = value; saveSettingsState(); updateVideoToolStatus(); toast(value ? t("video.repeatOn") : t("video.repeatOff")); }),
      toggleRow(t("settings.autoplayNext"), () => state.settings.autoplayNext, (value) => { state.settings.autoplayNext = value; saveSettingsState(); }),
      toggleRow(t("settings.holdToSpeed"), () => state.settings.holdToSpeed, (value) => { state.settings.holdToSpeed = value; saveSettingsState(); }),
      state.settings.sleepTimerEnabled ? html("div", { class: "rse-player-setting-row stacked" }, html("span", { text: t("video.sleepTimer") }), sleepPresets) : null
    );

    const viewActions = html("div", { class: "rse-player-menu-grid compact-actions" },
      menuAction("theater", t("video.theater"), toggleCinemaMode),
      menuAction("pip", t("video.pip"), async () => { try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else if (video.requestPictureInPicture) await video.requestPictureInPicture(); } catch { toast(t("video.pipUnavailable")); } }),
      menuAction("fit", t("video.fitMode"), toggleVideoFit, { keepOpen: true }),
      menuAction("mirror", t("video.mirror"), toggleMirror, { keepOpen: true }),
      menuAction("stats", t("video.statsTitle"), togglePlaybackStats, { keepOpen: true })
    );
    const viewPage = makeSettingsPage("view", t("video.settingsView"),
      html("div", { class: "rse-player-setting-row stacked" }, html("span", { text: t("video.captionSize") }), captionSizes),
      zoomRow,
      html("div", { class: "rse-player-menu-section-label", text: t("video.displayTools") }),
      viewActions
    );

    const studyActions = html("div", { class: "rse-player-menu-grid compact-actions" },
      state.settings.chapterTools ? menuAction("chapter", t("chapters.add"), () => { const title = prompt(t("chapters.prompt"), ""); if (title != null) addChapter(title); }) : null,
      state.settings.showBookmarks ? menuAction("bookmark", t("video.bookmark"), addVideoBookmark) : null,
      state.settings.screenshotEnabled ? menuAction("screenshot", t("video.screenshot"), captureVideoFrame) : null,
      menuAction("link", t("video.copyTimestampLink"), copyTimestampLink)
    );
    const studyPage = makeSettingsPage("study", t("video.settingsStudy"),
      studyActions,
      loopRow,
      html("div", { class: "rse-player-menu-row rse-segment-tools" },
        html("span", { class: "rse-menu-row-label", text: t("video.skipSegments") }),
        html("div", { class: "rse-menu-row-actions" },
          html("button", { type: "button", class: "rse-menu-chip", text: t("video.markIntroEnd") }),
          html("button", { type: "button", class: "rse-menu-chip", text: t("video.markOutroStart") }),
          html("button", { type: "button", class: "rse-menu-chip", text: "×", title: t("video.clearSegments") })
        )
      ),
      html("div", { class: "rse-player-menu-row", hidden: !state.settings.chapterTools },
        html("span", { class: "rse-menu-row-label", text: t("chapters.title") }),
        html("div", { class: "rse-menu-row-actions" },
          playerButton("chevronLeft", () => jumpChapter(-1), t("video.previousChapter"), { className: "rse-menu-mini" }),
          playerButton("chevronRight", () => jumpChapter(1), t("video.nextChapter"), { className: "rse-menu-mini" })
        )
      )
    );

    const advancedActions = html("div", { class: "rse-player-menu-grid compact-actions" },
      state.settings.frameStepEnabled ? menuAction("frameBack", t("video.frameBack"), () => stepFrame(-1), { keepOpen: true }) : null,
      state.settings.frameStepEnabled ? menuAction("frameForward", t("video.frameForward"), () => stepFrame(1), { keepOpen: true }) : null,
      menuAction("restart", t("video.restart"), restartVideo),
      menuAction("help", t("shortcuts.title"), showVideoShortcutHelp)
    );
    const advancedPage = makeSettingsPage("advanced", t("video.settingsAdvanced"),
      advancedActions,
      html("div", { class: "rse-player-menu-note", text: t("video.advancedHelp") })
    );

    const activateSettingsTab = (name) => {
      settingsTabs.querySelectorAll("[data-settings-tab]").forEach((button) => {
        const active = button.dataset.settingsTab === name;
        button.classList.toggle("active", active);
        button.setAttribute("aria-selected", String(active));
      });
      settingsBody.querySelectorAll("[data-settings-page]").forEach((page) => {
        const active = page.dataset.settingsPage === name;
        page.classList.toggle("active", active);
        page.hidden = !active;
      });
      state.ui.playerSettingsTab = name;
      saveUI();
    };
    settingsTabs.addEventListener("click", (event) => {
      const button = event.target.closest("[data-settings-tab]");
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      activateSettingsTab(button.dataset.settingsTab);
    });

    menu.append(
      html("div", { class: "rse-player-menu-title modern" },
        html("div", {}, html("strong", { text: t("video.playerSettings") }), html("small", { text: t("video.playerSettingsHelp") })),
        html("button", { type: "button", class: "rse-menu-close", title: t("common.close"), "aria-label": t("common.close") }, icon("close"))
      ),
      settingsTabs,
      settingsBody
    );
    const rememberedSettingsTab = ["playback", "view", "study", "advanced"].includes(state.ui.playerSettingsTab) ? state.ui.playerSettingsTab : "playback";
    activateSettingsTab(rememberedSettingsTab);
    menu.querySelector(".rse-menu-close")?.addEventListener("click", (event) => { event.stopPropagation(); closePlayerMenu(); });
    const segmentButtons = menu.querySelectorAll(".rse-segment-tools .rse-menu-chip");
    segmentButtons[0]?.addEventListener("click", (event) => { event.stopPropagation(); setIntroEnd(); });
    segmentButtons[1]?.addEventListener("click", (event) => { event.stopPropagation(); setOutroStart(); });
    segmentButtons[2]?.addEventListener("click", (event) => { event.stopPropagation(); clearSkipSegments(); });

    const moreWrap = html("div", { class: "rse-player-more-wrap" },
      playerButton("settings", togglePlayerMenu, t("video.playerSettings"), { className: "rse-more-trigger" }),
      menu
    );

    const speedChip = html("button", { id: "rse-speed-chip", class: "rse-speed-chip", type: "button", text: `${video.playbackRate || 1}×`, title: t("video.speed"), "aria-label": t("video.speed") });
    speedChip.addEventListener("click", (event) => { event.stopPropagation(); togglePlayerMenu(); });

    const tools = html("div", { id: "rse-video-tools", class: "rse-video-tools rse-player-overlay", dir: "ltr" },
      html("div", { class: "rse-seek-wrap" },
        seek,
        html("div", { id: "rse-bookmark-markers", class: "rse-bookmark-markers" }),
        seekTooltip
      ),
      html("div", { class: "rse-player-row" },
        html("div", { class: "rse-player-left" },
          playerButton("play", toggleVideoPlay, t("video.play"), { id: "rse-play-toggle", className: "primary" }),
          playerButton("back10", () => { const skip = getSkip(); seekVideo(-skip); state.watch?.flashFeedback?.(t("video.seekBackValue", { count: skip }), "back10"); }, t("video.backValue", { count: getSkip() })),
          playerButton("forward10", () => { const skip = getSkip(); seekVideo(skip); state.watch?.flashFeedback?.(t("video.seekForwardValue", { count: skip }), "forward10"); }, t("video.forwardValue", { count: getSkip() })),
          html("span", { id: "rse-video-status", class: "rse-video-status", text: "0:00 / 0:00" }),
          html("span", { id: "rse-progress-percent", class: "rse-progress-percent", text: "0%" })
        ),
        html("div", { class: "rse-player-right" },
          html("div", { class: "rse-volume-cluster" },
            playerButton("volume", () => { video.muted = !video.muted; updateVideoToolStatus(); }, t("video.mute"), { id: "rse-mute-toggle" }),
            volume
          ),
          speedChip,
          playerButton("captions", toggleCaptions, t("video.captions"), { className: "rse-captions-trigger" }),
          moreWrap,
          playerButton("pip", async () => { try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else if (video.requestPictureInPicture) await video.requestPictureInPicture(); } catch { toast(t("video.pipUnavailable")); } }, t("video.pip"), { className: "rse-pip-trigger" }),
          playerButton("fullscreen", async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else await (state.watch?.stage || player).requestFullscreen?.(); } catch {} }, t("video.fullscreen"))
        )
      ),
      html("div", { class: "rse-player-subrow" },
        html("span", { id: "rse-loop-status", class: "rse-loop-status" })
      )
    );

    host.parentElement?.insertBefore(tools, host);
    state.videoTools = tools;

    const onVideoEvent = (event) => {
      if (event.type === "timeupdate" && state.loop.a != null && state.loop.b != null && state.loop.b > state.loop.a && video.currentTime >= state.loop.b) video.currentTime = state.loop.a;
      if (event.type === "ended") {
        if (state.settings.repeatLesson) {
          video.currentTime = 0;
          video.play().catch(() => {});
          state.watch?.flashFeedback?.(t("video.repeating"), "repeat");
        } else showUpNextOverlay();
      }
      if (event.type === "play") {
        clearUpNext();
        showPlayerChrome();
      }
      if (event.type === "pause" || event.type === "ended") keepPlayerChrome();
      updateVideoToolStatus();
      saveVideoProgress();
      if (event.type === "loadedmetadata") {
        const q = document.getElementById("rse-menu-quality");
        if (q) q.textContent = videoQualityLabel();
      }
    };
    ["timeupdate", "ratechange", "volumechange", "pause", "ended", "play", "loadedmetadata", "progress", "durationchange"].forEach((eventName) => video.addEventListener(eventName, onVideoEvent));
    video.textTracks?.addEventListener?.("addtrack", () => setTimeout(renderTranscript, 120));
    video.addEventListener("loadedmetadata", () => setTimeout(renderTranscript, 120));

    const hashTime = location.hash.match(/(?:^#|[&#])t=(\d+)/)?.[1];
    if (hashTime) {
      const jump = () => {
        const value = Number(hashTime);
        if (Number.isFinite(value) && value >= 0 && value < (video.duration || Infinity)) video.currentTime = value;
        updateVideoToolStatus();
      };
      video.readyState >= 1 ? jump() : video.addEventListener("loadedmetadata", jump, { once: true });
    }

    applyVideoTransform();
    applyCaptionSize();
    updateVideoToolStatus();
    renderVideoBookmarks();
    renderBookmarkMarkers();
    startStudyTracking(video);
    setTimeout(() => createWatchShell(video, player, host, tools), 30);
  };

  const findAndEnhanceVideo = () => { const video = document.querySelector(".video-js video, video.vjs-tech, .resourcecontent video, video"); if (video) enhanceVideo(video); };

  const globalShortcuts = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !e.altKey) {
      e.preventDefault();
      showCommandPalette();
      return;
    }

    if (e.key === "Escape") {
      const palette = document.getElementById("rse-command-palette");
      const capture = document.getElementById("rse-quick-capture");
      const help = document.getElementById("rse-video-help");
      const review = document.getElementById("rse-end-review");
      const cardReview = document.getElementById("rse-card-review");
      const upNext = document.getElementById("rse-up-next");
      if (state.playerMenu && !state.playerMenu.hidden) { e.preventDefault(); closePlayerMenu(); return; }
      if (palette || capture || help || review || cardReview || upNext) {
        e.preventDefault();
        if (upNext) clearUpNext();
        palette?.remove(); capture?.remove(); help?.remove(); review?.remove(); cardReview?.remove();
        state.videoEl?.focus?.();
        return;
      }
    }

    if (e.target?.matches?.("input,textarea,select,[contenteditable='true']")) return;
    const key = e.key.toLowerCase();

    if (key === "n") {
      e.preventDefault();
      e.shiftKey ? togglePanel() : showQuickCapture("note");
      return;
    }
    if (key === "q") {
      e.preventDefault();
      showQuickCapture("question");
      return;
    }
    if (key === "t" && state.videoEl && !e.shiftKey) {
      e.preventDefault();
      showQuickCapture("note");
      return;
    }
    if (!state.videoEl || !state.settings.videoEnabled) return;

    const video = state.videoEl;
    const prevent = () => e.preventDefault();
    const skip = Math.max(5, Number(state.settings.skipSeconds) || 10);

    if (key === " " || key === "k") {
      prevent();
      toggleVideoPlay();
    } else if (key === "j") {
      prevent();
      seekVideo(-skip);
      state.watch?.flashFeedback?.(t("video.seekBackValue", { count: skip }), "back10");
    } else if (key === "l") {
      prevent();
      seekVideo(skip);
      state.watch?.flashFeedback?.(t("video.seekForwardValue", { count: skip }), "forward10");
    } else if (e.key === "ArrowLeft" && e.altKey) {
      prevent();
      jumpChapter(-1);
    } else if (e.key === "ArrowRight" && e.altKey) {
      prevent();
      jumpChapter(1);
    } else if (e.key === "ArrowLeft") {
      prevent();
      seekVideo(-(e.shiftKey ? 15 : 5));
    } else if (e.key === "ArrowRight") {
      prevent();
      seekVideo(e.shiftKey ? 15 : 5);
    } else if (e.key === "ArrowUp") {
      prevent();
      video.muted = false;
      video.volume = Math.min(1, Math.round((video.volume + .05) * 20) / 20);
      updateVideoToolStatus();
      state.watch?.flashFeedback?.(t("video.volumeValue", { count: Math.round(video.volume * 100) }), "volume");
    } else if (e.key === "ArrowDown") {
      prevent();
      video.volume = Math.max(0, Math.round((video.volume - .05) * 20) / 20);
      if (video.volume === 0) video.muted = true;
      updateVideoToolStatus();
      state.watch?.flashFeedback?.(t("video.volumeValue", { count: Math.round(video.volume * 100) }), "volumeLow");
    } else if (key === "m") {
      prevent();
      video.muted = !video.muted;
      updateVideoToolStatus();
    } else if (key === "f") {
      prevent();
      const target = state.watch?.stage || video.closest(".video-js") || video;
      const action = document.fullscreenElement ? document.exitFullscreen() : target.requestFullscreen?.();
      action?.catch?.(() => {});
    } else if (key === "p") {
      prevent();
      if (document.pictureInPictureElement) document.exitPictureInPicture?.().catch(() => {});
      else video.requestPictureInPicture?.().catch(() => {});
    } else if (key === "c") {
      prevent();
      toggleCaptions();
    } else if (key === "r") {
      prevent();
      toggleRepeatLesson();
    } else if (key === "t" && e.shiftKey) {
      prevent();
      toggleCinemaMode();
    } else if (key === "i") {
      prevent();
      togglePlaybackStats();
    } else if (key === "b") {
      prevent();
      addVideoBookmark();
    } else if (key === "s" && state.settings.screenshotEnabled) {
      prevent();
      captureVideoFrame();
    } else if (e.key === "," && state.settings.frameStepEnabled) {
      prevent();
      stepFrame(-1);
    } else if (e.key === "." && state.settings.frameStepEnabled) {
      prevent();
      stepFrame(1);
    } else if (e.key === "[" || e.key === "<") {
      prevent();
      setPlaybackRate(Math.max(.25, Math.round((video.playbackRate - .25) * 4) / 4));
    } else if (e.key === "]" || e.key === ">") {
      prevent();
      setPlaybackRate(Math.min(3, Math.round((video.playbackRate + .25) * 4) / 4));
    } else if (key === "=" || key === "+") {
      prevent();
      adjustVideoZoom(.1);
    } else if (key === "-") {
      prevent();
      adjustVideoZoom(-.1);
    } else if (key === "0" && (e.ctrlKey || e.metaKey)) {
      prevent();
      resetVideoZoom();
    } else if (key === "home") {
      prevent();
      video.currentTime = 0;
      updateVideoToolStatus();
    } else if (key === "end" && Number.isFinite(video.duration)) {
      prevent();
      video.currentTime = Math.max(0, video.duration - .25);
      updateVideoToolStatus();
    } else if (/^[0-9]$/.test(e.key) && Number.isFinite(video.duration)) {
      prevent();
      video.currentTime = video.duration * (Number(e.key) / 10);
      updateVideoToolStatus();
    }

    showPlayerChrome();
  };

  const applyTheme = () => {
    const theme = state.settings.theme || "light";
    if (document.body && theme === "light") document.body.dataset.bsTheme = "light";
    if (document.body && theme === "dark") document.body.dataset.bsTheme = "dark";
    const dark = theme === "dark" || (theme === "auto" && (document.body?.dataset.bsTheme === "dark" || matchMedia("(prefers-color-scheme: dark)").matches));
    document.documentElement.classList.toggle("rse-dark", dark);
    document.documentElement.classList.toggle("rse-light", !dark);
  };
  const applyRedesign = () => {
    document.documentElement.classList.toggle("rse-enhanced", !!state.settings.redesign);
    document.documentElement.classList.toggle("rse-compact-index", !!state.settings.compactIndex);
    document.documentElement.classList.toggle("rse-interface-rtl", pack().direction === "rtl");
    document.documentElement.classList.toggle("rse-interface-ltr", pack().direction !== "rtl");
    if (state.ui.focusMode) document.documentElement.classList.add("rse-focus-mode");
  };

  const showOnboarding = () => {
    if (state.ui.onboardingDone || document.getElementById("rse-onboarding")) return;
    const modal = html("div", { id: "rse-onboarding", class: "rse-onboarding", dir: pack().direction },
      html("div", { class: "rse-onboarding-card" }, html("div", { class: "rse-onboarding-mark", text: "R+" }), html("h2", { text: t("onboarding.title") }), html("p", { text: t("onboarding.body") }), actionButton(t("onboarding.start"), () => { modal.remove(); state.ui.onboardingDone = true; saveUI(); }, true))
    );
    document.body.append(modal);
  };

  const removeInjectedUI = () => {
    if (state.watch) destroyWatchShell(false);
    destroyLearnerDashboard();
    destroyCourseHub();
    clearInterval(state.autoNextTimer);
    ["rse-note-bubble","rse-note-panel","rse-course-overview","rse-course-search","rse-lesson-bar","rse-video-tools","rse-onboarding","rse-toast","rse-auto-next","rse-dashboard-shell","rse-course-hub","rse-playback-stats"].forEach((id) => document.getElementById(id)?.remove());
    document.documentElement.classList.remove("rse-cinema-mode");
    state.panel = state.editor = state.titleInput = state.tagsInput = state.preview = state.noteList = state.outline = state.backlinks = null;
    document.documentElement.classList.remove("rse-notes-docked", "rse-watch-active", "rse-watch-sidebar-hidden", "rse-video-cover", "rse-video-mirror", "rse-resizing", "rse-dashboard-active", "rse-course-hub-active");
    document.documentElement.style.removeProperty("--rse-video-zoom");
    state.playerMenu = null; clearTimeout(state.controlsHideTimer);
    clearTimeout(state.speedBoost.timer); state.speedBoost.timer = null; state.speedBoost.active = false; state.speedBoost.suppressClick = false;
    if (state.sleepTimer) clearSleepTimer(false);
  };

  const rebuildInjectedUI = () => {
    const shouldOpen = state.ui.panelOpen;
    removeInjectedUI();
    const video = document.querySelector("video[data-rse-enhanced='1']"); if (video) delete video.dataset.rseEnhanced;
    applyTheme(); applyRedesign();
    if (!state.settings.enabled) return;
    const dashboardMade = createLearnerDashboard();
    const courseHubMade = createCourseHub();
    if (!dashboardMade && !courseHubMade) {
      createBubble(); enhanceCourseIndex(); createCourseOverview(); createLessonBar(); prefetchNext(); findAndEnhanceVideo();
    }
    if (shouldOpen && state.settings.notesEnabled && !dashboardMade) setTimeout(openPanel, 50);
  };

  const observeDynamicContent = () => {
    const observer = new MutationObserver(debounce(() => {
      if (!state.settings.enabled) return;
      if (isDashboardPage()) { createLearnerDashboard(); return; }
      if (isCourseLandingPage()) { createCourseHub(); return; }
      if (state.settings.videoEnabled) findAndEnhanceVideo();
      enhanceCourseIndex();
    }, 250));
    observer.observe(document.documentElement, { childList: true, subtree: true });
  };

  const listenForChanges = () => {
    ext.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      let rebuild = false;
      if (changes[STORAGE.settings]) { state.settings = { ...DEFAULTS, ...(changes[STORAGE.settings].newValue || {}) }; rebuild = true; }
      if (changes[STORAGE.languages]) { state.languages = changes[STORAGE.languages].newValue || {}; rebuild = true; }
      if (changes[STORAGE.notes] && !state.noteDirty) { state.notes = changes[STORAGE.notes].newValue || {}; renderNoteList(); }
      if (rebuild) rebuildInjectedUI();
    });
  };

  const init = async () => {
    try {
      await loadData(); state.lesson = lessonContext(); state.defaultNoteKey = lessonNoteKey(state.lesson);
      ensureNote(state.defaultNoteKey); ensureNote(courseNoteKey());
      state.activeNoteKey = state.ui.lastNoteKey && state.notes[state.ui.lastNoteKey] && isCurrentCourseNote(state.notes[state.ui.lastNoteKey]) ? state.ui.lastNoteKey : state.defaultNoteKey;
      applyTheme(); applyRedesign();
      if (!state.settings.enabled) return;
      const dashboardMade = createLearnerDashboard();
      const courseHubMade = createCourseHub();
      if (!dashboardMade && !courseHubMade) {
        createBubble(); enhanceCourseIndex(); createCourseOverview(); createLessonBar(); prefetchNext(); findAndEnhanceVideo();
      }
      observeDynamicContent(); listenForChanges();
      document.addEventListener("keydown", globalShortcuts, true);
      window.addEventListener("beforeunload", () => { if (state.editor) { const note = activeNote(); note.content = state.editor.value; note.title = state.titleInput?.value || note.title; note.updatedAt = Date.now(); storageSet({ [STORAGE.notes]: state.notes }); } if (state.videoEl) saveVideoProgress(); });
      if (state.settings.reopenNotes && state.ui.panelOpen && !dashboardMade) setTimeout(openPanel, 220);
      setTimeout(showOnboarding, 700);
    } catch (error) { console.error("[Ravin Study Companion] initialization failed", error); }
  };

  init();
})();
