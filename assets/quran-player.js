// Full Holy Quran Audio Player (55+ live-synced Sheikhs) & Written Mushaf Reader
import { BUILT_IN_RECITERS } from "./reciters-catalog.js";
import { SURAHS_META } from "./surahs-data.js";
import {
  db,
  collection,
  onSnapshot,
  esc,
  safeImgSrc
} from "./portal-core.js";

const STORAGE_KEY = "dar_alarqam_quran_state_v1";
const TEXT_CACHE_PREFIX = "dar_alarqam_mushaf_s_";
const TAFSIR_CACHE_PREFIX = "dar_alarqam_tafsir_s_";

const audio = new Audio();
audio.preload = "metadata";

const memoryTextCache = new Map();
const memoryTafsirCache = new Map();

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveState(partial) {
  try {
    const next = { ...loadSavedState(), ...partial };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function toArabicDigits(num) {
  return String(num).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

function normalizeArabic(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

function safeAudioUrl(serverUrl, surahIndex) {
  const base = String(serverUrl || "").trim();
  if (!base || !(base.startsWith("https://") || base.startsWith("http://"))) return "";
  const normalized = base.endsWith("/") ? base : base + "/";
  const padded = String(surahIndex).padStart(3, "0");
  return `${normalized}${padded}.mp3`;
}

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const s = Math.floor(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function mergeRecitersWithCloud(cloudDocs) {
  const byDoc = new Map();
  const byEntry = new Map();
  const byKey = new Map();
  const docs = Array.isArray(cloudDocs) ? cloudDocs : [];

  for (const d of docs) {
    if (d.docId) byDoc.set(String(d.docId), d);
    if (d.id) byDoc.set(String(d.id), d);
    if (d.entryId) byEntry.set(String(d.entryId), d);
    if (d.sheikhKey) byKey.set(String(d.sheikhKey), d);
  }

  const matchedIds = new Set();
  const merged = [];

  for (const base of BUILT_IN_RECITERS) {
    const ov =
      byDoc.get(base.docId) ||
      byEntry.get(base.entryId) ||
      byKey.get(base.sheikhKey) ||
      null;
    if (ov) {
      if (ov.id) matchedIds.add(String(ov.id));
      if (ov.docId) matchedIds.add(String(ov.docId));
    }
    if (ov && ov.isDeleted === true) continue;

    const photoCleared = Boolean(ov && ov.photoCleared === true);
    const photoBase64 = ov && !photoCleared ? String(ov.photoBase64 || "") : "";
    const rawPhotoUrl = photoCleared
      ? ""
      : String((ov && ov.photoUrl) || base.photoUrl || "");

    merged.push({
      docId: base.docId,
      entryId: base.entryId,
      sheikhKey: base.sheikhKey,
      name: String((ov && ov.name) || base.name),
      subtitle: String((ov && ov.subtitle) || base.subtitle || "مرتل"),
      serverUrl: String((ov && ov.serverUrl) || base.serverUrl || ""),
      photoUrl: rawPhotoUrl,
      photoBase64,
      isCustom: false,
      hasCloudOverride: Boolean(ov)
    });
  }

  for (const d of docs) {
    const id = String(d.docId || d.id || "");
    if (!id || matchedIds.has(id)) continue;
    if (d.isDeleted === true) continue;
    if (!d.isCustom && (byDoc.has(id) && BUILT_IN_RECITERS.some((b) => b.docId === id))) continue;

    const url = String(d.serverUrl || "").trim();
    if (!url && !d.name) continue;

    merged.push({
      docId: id,
      entryId: String(d.entryId || id),
      sheikhKey: String(d.sheikhKey || id),
      name: String(d.name || "قارئ جديد"),
      subtitle: String(d.subtitle || "تلاوة"),
      serverUrl: url,
      photoUrl: d.photoCleared ? "" : String(d.photoUrl || ""),
      photoBase64: d.photoCleared ? "" : String(d.photoBase64 || ""),
      isCustom: true,
      hasCloudOverride: true
    });
  }

  return merged;
}

function initQuranModule() {
  const root = document.getElementById("quranHubRoot");
  if (!root) return;

  const saved = loadSavedState();
  let cloudDocs = [];
  let reciters = mergeRecitersWithCloud([]);
  let mode = saved.mode === "mushaf" ? "mushaf" : "audio";
  let reciterFilter = "all";
  let reciterQuery = "";
  let surahQuery = "";
  let selectedReciterId = saved.reciterId || (reciters[0] ? reciters[0].docId : "");
  let currentSurahIndex = Math.min(114, Math.max(1, Number(saved.surahIndex) || 1));
  let mushafSurahIndex = Math.min(114, Math.max(1, Number(saved.mushafSurahIndex) || currentSurahIndex));
  let mushafFontSize = Math.min(44, Math.max(20, Number(saved.mushafFontSize) || 29));
  let mushafTheme = ["emerald", "sepia", "night"].includes(saved.mushafTheme) ? saved.mushafTheme : "emerald";
  let showTafsir = Boolean(saved.showTafsir);
  let repeatMode = Boolean(saved.repeatMode);
  let autoNext = saved.autoNext !== false;
  let volume = Number.isFinite(saved.volume) ? Math.min(1, Math.max(0, saved.volume)) : 0.9;
  let bookmark = saved.bookmark && saved.bookmark.surah ? saved.bookmark : null;
  let isAdminVerified = false;
  let hasStartedPlayback = false;
  let dockDismissed = false;
  let isSeeking = false;
  let mushafLoadingId = 0;

  audio.volume = volume;

  root.innerHTML = `
    <div class="quran-top-bar">
      <div class="quran-mode-tabs" role="tablist">
        <button type="button" class="quran-mode-tab" data-mode="audio" id="qTabAudio">🎧 الاستماع والشيوخ</button>
        <button type="button" class="quran-mode-tab" data-mode="mushaf" id="qTabMushaf">📖 المصحف الكتابي</button>
      </div>
      <div class="quran-top-actions">
        <span class="quran-sync-badge" id="qSyncBadge">● متزامن مباشرة مع التطبيق</span>
        <button type="button" class="quran-admin-btn quran-hidden" id="qAdminManageBtn">⚙ إدارة الشيوخ والصور</button>
      </div>
    </div>

    <div class="quran-master-player" id="qMasterPlayer">
      <div id="qMpAvatarSlot"></div>
      <div class="quran-mp-info">
        <div class="quran-mp-title-row">
          <span class="quran-mp-surah" id="qMpSurah">سورة الفاتحة</span>
          <span class="quran-mp-sheikh" id="qMpSheikh">جارٍ التحميل...</span>
        </div>
        <div class="quran-mp-progress-wrap">
          <span class="quran-time" id="qTimeCur">0:00</span>
          <input type="range" class="quran-seek" id="qSeekBar" min="0" max="100" value="0" aria-label="شريط التقدم" />
          <span class="quran-time" id="qTimeDur">0:00</span>
        </div>
        <div class="quran-mp-status" id="qMpStatus">اختر سورة أو قارئاً لبدء التلاوة</div>
        <div class="quran-mp-extra">
          <div class="quran-vol-wrap">
            <span>🔊</span>
            <input type="range" id="qVolumeBar" min="0" max="1" step="0.02" value="${volume}" aria-label="مستوى الصوت" />
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" class="quran-mini-link-btn" id="qAutoNextBtn">تشغيل تلقائي: مفعّل</button>
            <button type="button" class="quran-mini-link-btn" id="qReadPlayingBtn">📖 اقرأ السورة</button>
            <a class="quran-mini-link-btn" id="qDownloadMp3Btn" href="#" target="_blank" rel="noopener noreferrer">⬇ تحميل MP3</a>
          </div>
        </div>
      </div>
      <div class="quran-mp-controls">
        <button type="button" class="quran-ctl-btn" id="qPrevBtn" title="السورة السابقة" aria-label="السورة السابقة">⏮</button>
        <button type="button" class="quran-ctl-btn primary" id="qPlayPauseBtn" title="تشغيل / إيقاف" aria-label="تشغيل أو إيقاف">▶</button>
        <button type="button" class="quran-ctl-btn" id="qNextBtn" title="السورة التالية" aria-label="السورة التالية">⏭</button>
        <button type="button" class="quran-ctl-btn" id="qRepeatBtn" title="تكرار السورة" aria-label="تكرار السورة">🔁</button>
      </div>
    </div>

    <div id="qAudioView">
      <div class="quran-audio-grid">
        <div class="quran-panel">
          <div class="quran-panel-head">
            <span class="quran-panel-title">القرّاء والشيوخ</span>
            <span class="quran-count-pill" id="qReciterCount">55</span>
          </div>
          <input type="search" class="quran-search" id="qReciterSearch" placeholder="ابحث باسم الشيخ..." />
          <div class="quran-chips" id="qReciterChips">
            <button type="button" class="quran-chip active" data-filter="all">الكل</button>
            <button type="button" class="quran-chip" data-filter="murattal">مرتل</button>
            <button type="button" class="quran-chip" data-filter="mujawwad">مجود</button>
            <button type="button" class="quran-chip" data-filter="photo">بصورة</button>
            <button type="button" class="quran-chip" data-filter="custom">مضافون</button>
          </div>
          <div class="quran-reciters-list" id="qRecitersList"></div>
        </div>

        <div class="quran-panel">
          <div class="quran-panel-head">
            <span class="quran-panel-title">سور القرآن الكريم</span>
            <span class="quran-count-pill">114 سورة</span>
          </div>
          <input type="search" class="quran-search" id="qSurahSearch" placeholder="ابحث باسم السورة أو رقمها (مثال: الكهف أو 18)..." />
          <div class="quran-surahs-grid" id="qSurahsGrid"></div>
        </div>
      </div>
    </div>

    <div id="qMushafView" class="quran-hidden">
      <div class="mushaf-toolbar">
        <div class="mushaf-nav-group">
          <button type="button" class="mushaf-btn" id="mPrevSurahBtn">السابقة</button>
          <select class="mushaf-select" id="mSurahSelect" aria-label="اختر السورة"></select>
          <button type="button" class="mushaf-btn" id="mNextSurahBtn">التالية</button>
          <button type="button" class="mushaf-btn" id="mListenSurahBtn">🎧 استماع للسورة</button>
        </div>
        <div class="mushaf-tools-group">
          <button type="button" class="mushaf-btn" id="mFontDecBtn" title="تصغير الخط">A-</button>
          <button type="button" class="mushaf-btn" id="mFontIncBtn" title="تكبير الخط">A+</button>
          <button type="button" class="mushaf-btn" id="mTafsirToggleBtn">التفسير الميسر</button>
          <button type="button" class="mushaf-btn" data-mtheme="emerald">زمردي</button>
          <button type="button" class="mushaf-btn" data-mtheme="sepia">ورقي</button>
          <button type="button" class="mushaf-btn" data-mtheme="night">ليلي</button>
          <button type="button" class="mushaf-btn quran-hidden" id="mResumeBookmarkBtn">🔖 متابعة العلامة</button>
        </div>
      </div>

      <div class="mushaf-paper theme-${mushafTheme}" id="mPaper">
        <div class="mushaf-loading">جارٍ تحميل السورة من المصحف الشريف...</div>
      </div>

      <div class="mushaf-footer-nav">
        <button type="button" class="mushaf-btn" id="mPrevFooterBtn">← السورة السابقة</button>
        <button type="button" class="mushaf-btn" id="mNextFooterBtn">السورة التالية →</button>
      </div>
    </div>
  `;

  // Floating sticky mini-player dock appended to body
  let dock = document.getElementById("qStickyDock");
  if (!dock) {
    dock = document.createElement("div");
    dock.id = "qStickyDock";
    dock.className = "quran-dock quran-hidden";
    dock.innerHTML = `
      <div id="qDockAvatarSlot"></div>
      <div class="quran-dock-info" id="qDockJump">
        <div class="quran-dock-title" id="qDockSurah">سورة الفاتحة</div>
        <div class="quran-dock-sub" id="qDockSheikh">—</div>
      </div>
      <button type="button" class="quran-ctl-btn" id="qDockPrev" aria-label="السابقة">⏮</button>
      <button type="button" class="quran-ctl-btn primary" id="qDockPlay" aria-label="تشغيل أو إيقاف">▶</button>
      <button type="button" class="quran-ctl-btn" id="qDockNext" aria-label="التالية">⏭</button>
      <button type="button" class="quran-ctl-btn" id="qDockClose" title="إخفاء المشغّل" aria-label="إخفاء المشغّل">✕</button>
    `;
    document.body.appendChild(dock);
  }

  // Element references
  const qTabAudio = document.getElementById("qTabAudio");
  const qTabMushaf = document.getElementById("qTabMushaf");
  const qAudioView = document.getElementById("qAudioView");
  const qMushafView = document.getElementById("qMushafView");
  const qAdminManageBtn = document.getElementById("qAdminManageBtn");
  const qSyncBadge = document.getElementById("qSyncBadge");
  const qReciterCount = document.getElementById("qReciterCount");
  const qRecitersList = document.getElementById("qRecitersList");
  const qSurahsGrid = document.getElementById("qSurahsGrid");
  const qMpAvatarSlot = document.getElementById("qMpAvatarSlot");
  const qMpSurah = document.getElementById("qMpSurah");
  const qMpSheikh = document.getElementById("qMpSheikh");
  const qMpStatus = document.getElementById("qMpStatus");
  const qPlayPauseBtn = document.getElementById("qPlayPauseBtn");
  const qSeekBar = document.getElementById("qSeekBar");
  const qTimeCur = document.getElementById("qTimeCur");
  const qTimeDur = document.getElementById("qTimeDur");
  const qVolumeBar = document.getElementById("qVolumeBar");
  const qRepeatBtn = document.getElementById("qRepeatBtn");
  const qAutoNextBtn = document.getElementById("qAutoNextBtn");
  const qDownloadMp3Btn = document.getElementById("qDownloadMp3Btn");
  const mSurahSelect = document.getElementById("mSurahSelect");
  const mPaper = document.getElementById("mPaper");
  const mTafsirToggleBtn = document.getElementById("mTafsirToggleBtn");
  const mResumeBookmarkBtn = document.getElementById("mResumeBookmarkBtn");
  const qDockAvatarSlot = document.getElementById("qDockAvatarSlot");
  const qDockSurah = document.getElementById("qDockSurah");
  const qDockSheikh = document.getElementById("qDockSheikh");
  const qDockPlay = document.getElementById("qDockPlay");

  // Populate Surah select
  mSurahSelect.innerHTML = SURAHS_META.map(
    (s) => `<option value="${s.index}">${toArabicDigits(s.index)} — سورة ${esc(s.name)} (${s.revelation} • ${toArabicDigits(s.ayahs)} آية)</option>`
  ).join("");

  function getSelectedReciter() {
    return (
      reciters.find((r) => r.docId === selectedReciterId) ||
      reciters[0] ||
      null
    );
  }

  function renderAvatarHtml(reciter, cls) {
    const src = reciter ? safeImgSrc(reciter.photoUrl, reciter.photoBase64) : "";
    const initial = esc((reciter && reciter.name ? reciter.name : "ق").trim().slice(0, 1));
    if (src) {
      return `<img src="${esc(src)}" alt="${esc(reciter.name)}" class="${cls}" referrerpolicy="no-referrer" onerror="this.outerHTML='<div class=&quot;${cls}&quot;>${initial}</div>';" />`;
    }
    return `<div class="${cls}">${initial}</div>`;
  }

  function updateStatCounter() {
    qReciterCount.textContent = `${reciters.length} قارئ`;
    const heroStat = document.getElementById("statReciterCount");
    if (heroStat) heroStat.textContent = `+${reciters.length}`;
  }

  function updateModeUI() {
    qTabAudio.classList.toggle("active", mode === "audio");
    qTabMushaf.classList.toggle("active", mode === "mushaf");
    qAudioView.classList.toggle("quran-hidden", mode !== "audio");
    qMushafView.classList.toggle("quran-hidden", mode !== "mushaf");
    saveState({ mode });
    if (mode === "mushaf") {
      loadAndRenderMushaf(mushafSurahIndex);
    }
  }

  function updateMasterPlayerUI() {
    const r = getSelectedReciter();
    const s = SURAHS_META[currentSurahIndex - 1] || SURAHS_META[0];
    const url = r ? safeAudioUrl(r.serverUrl, s.index) : "";
    qMpSurah.textContent = `سورة ${s.name}`;
    qMpSheikh.textContent = r ? `${r.name} • ${r.subtitle}` : "لم يُحدَّد قارئ";
    qMpAvatarSlot.innerHTML = renderAvatarHtml(r, "quran-mp-avatar");
    qDownloadMp3Btn.href = url || "#";
    qDownloadMp3Btn.style.pointerEvents = url ? "auto" : "none";
    qDownloadMp3Btn.style.opacity = url ? "1" : "0.45";

    const isPlaying = !audio.paused && !audio.ended;
    qPlayPauseBtn.textContent = isPlaying ? "⏸" : "▶";
    qDockPlay.textContent = isPlaying ? "⏸" : "▶";
    qRepeatBtn.classList.toggle("active", repeatMode);
    qAutoNextBtn.textContent = autoNext ? "تشغيل تلقائي: مفعّل" : "تشغيل تلقائي: متوقف";

    qDockSurah.textContent = `سورة ${s.name}`;
    qDockSheikh.textContent = r ? r.name : "دار الأرقم";
    qDockAvatarSlot.innerHTML = renderAvatarHtml(r, "quran-dock-avatar");
    dock.classList.toggle("quran-hidden", !hasStartedPlayback || dockDismissed);
  }

  function playSurah(surahIndex, shouldAutoPlay = true) {
    const r = getSelectedReciter();
    if (!r) {
      qMpStatus.textContent = "لا يوجد قارئ متاح حالياً.";
      qMpStatus.className = "quran-mp-status err";
      return;
    }
    const url = safeAudioUrl(r.serverUrl, surahIndex);
    if (!url) {
      qMpStatus.textContent = `رابط الصوت غير متوفر للشيخ ${r.name}.`;
      qMpStatus.className = "quran-mp-status err";
      return;
    }

    currentSurahIndex = Math.min(114, Math.max(1, surahIndex));
    saveState({ reciterId: r.docId, surahIndex: currentSurahIndex });
    dockDismissed = false;

    const s = SURAHS_META[currentSurahIndex - 1];
    qMpStatus.textContent = `جارٍ تحميل سورة ${s.name} بصوت ${r.name}...`;
    qMpStatus.className = "quran-mp-status";

    if (audio.src !== url) {
      audio.src = url;
      audio.load();
    }

    if (shouldAutoPlay) {
      hasStartedPlayback = true;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            qMpStatus.textContent = `يتم التشغيل الآن • سورة ${s.name}`;
            qMpStatus.className = "quran-mp-status";
            updateMasterPlayerUI();
            renderSurahs();
          })
          .catch(() => {
            qMpStatus.textContent = "اضغط زر التشغيل ▶ لبدء التلاوة.";
            updateMasterPlayerUI();
          });
      }
    }
    updateMasterPlayerUI();
    renderSurahs();
  }

  function togglePlayPause() {
    if (!audio.src) {
      playSurah(currentSurahIndex, true);
      return;
    }
    if (audio.paused) {
      hasStartedPlayback = true;
      dockDismissed = false;
      audio.play().catch(() => {
        qMpStatus.textContent = "تعذّر تشغيل التلاوة — جرّب قارئاً آخر أو تحقق من الاتصال.";
        qMpStatus.className = "quran-mp-status err";
      });
    } else {
      audio.pause();
    }
    updateMasterPlayerUI();
    renderSurahs();
  }

  function renderReciters() {
    const q = normalizeArabic(reciterQuery);
    const filtered = reciters.filter((r) => {
      if (reciterFilter === "murattal" && !normalizeArabic(r.subtitle).includes("مرتل")) return false;
      if (reciterFilter === "mujawwad" && !normalizeArabic(r.subtitle).includes("مجود")) return false;
      if (reciterFilter === "photo" && !safeImgSrc(r.photoUrl, r.photoBase64)) return false;
      if (reciterFilter === "custom" && !r.isCustom) return false;
      if (q && !normalizeArabic(r.name + " " + r.subtitle).includes(q)) return false;
      return true;
    });

    if (!filtered.length) {
      qRecitersList.innerHTML = `<div class="mushaf-loading" style="padding:24px 8px;">لا يوجد قارئ مطابق للبحث.</div>`;
      return;
    }

    qRecitersList.innerHTML = filtered
      .map((r) => {
        const active = r.docId === selectedReciterId;
        return `
          <button type="button" class="quran-reciter-row ${active ? "active" : ""}" data-reciter-id="${esc(r.docId)}">
            ${renderAvatarHtml(r, "quran-r-avatar")}
            <div class="quran-r-meta">
              <div class="quran-r-name">${esc(r.name)}</div>
              <div class="quran-r-sub">${esc(r.subtitle)}${r.isCustom ? " • مضاف" : ""}</div>
            </div>
            ${active ? '<span style="color:#f3d982;font-size:0.85rem;">●</span>' : ""}
          </button>
        `;
      })
      .join("");

    qRecitersList.querySelectorAll("[data-reciter-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedReciterId = btn.dataset.reciterId;
        saveState({ reciterId: selectedReciterId });
        renderReciters();
        playSurah(currentSurahIndex, hasStartedPlayback && !audio.paused);
        if (!hasStartedPlayback) updateMasterPlayerUI();
      });
    });
  }

  function renderSurahs() {
    const q = normalizeArabic(surahQuery);
    const filtered = SURAHS_META.filter((s) => {
      if (!q) return true;
      return (
        String(s.index) === q ||
        normalizeArabic(s.name).includes(q) ||
        normalizeArabic("سورة " + s.name).includes(q)
      );
    });

    const isPlaying = !audio.paused && !audio.ended;
    qSurahsGrid.innerHTML = filtered
      .map((s) => {
        const active = s.index === currentSurahIndex;
        return `
          <button type="button" class="quran-surah-card ${active ? "playing" : ""}" data-surah-index="${s.index}">
            <span class="quran-s-num">${toArabicDigits(s.index)}</span>
            <div class="quran-s-info">
              <div class="quran-s-name">سورة ${esc(s.name)}</div>
              <div class="quran-s-meta">${s.revelation} • ${toArabicDigits(s.ayahs)} آية</div>
            </div>
            <span class="quran-s-play">${active && isPlaying ? "⏸" : "▶"}</span>
          </button>
        `;
      })
      .join("");

    qSurahsGrid.querySelectorAll("[data-surah-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.surahIndex);
        if (idx === currentSurahIndex && audio.src && !audio.ended) {
          togglePlayPause();
        } else {
          playSurah(idx, true);
        }
      });
    });
  }

  async function fetchSurahText(surahIdx) {
    if (memoryTextCache.has(surahIdx)) return memoryTextCache.get(surahIdx);
    try {
      const local = localStorage.getItem(TEXT_CACHE_PREFIX + surahIdx);
      if (local) {
        const parsed = JSON.parse(local);
        memoryTextCache.set(surahIdx, parsed);
        return parsed;
      }
    } catch {
      // ignore
    }
    const urls = [
      `https://api.alquran.cloud/v1/surah/${surahIdx}/quran-uthmani`,
      `https://api.alquran.cloud/v1/surah/${surahIdx}`
    ];
    for (const url of urls) {
      const resp = await fetch(url);
      if (!resp.ok) continue;
      const json = await resp.json();
      if (json && json.data && Array.isArray(json.data.ayahs)) {
        const ayahs = json.data.ayahs.map((a) => ({
          num: a.numberInSurah,
          text: String(a.text || "")
        }));
        memoryTextCache.set(surahIdx, ayahs);
        try {
          localStorage.setItem(TEXT_CACHE_PREFIX + surahIdx, JSON.stringify(ayahs));
        } catch {
          // ignore quota
        }
        return ayahs;
      }
    }
    throw new Error("تعذّر تحميل نص السورة");
  }

  async function fetchSurahTafsir(surahIdx) {
    if (memoryTafsirCache.has(surahIdx)) return memoryTafsirCache.get(surahIdx);
    try {
      const local = localStorage.getItem(TAFSIR_CACHE_PREFIX + surahIdx);
      if (local) {
        const parsed = JSON.parse(local);
        memoryTafsirCache.set(surahIdx, parsed);
        return parsed;
      }
    } catch {
      // ignore
    }
    const resp = await fetch(`https://api.alquran.cloud/v1/surah/${surahIdx}/ar.muyassar`);
    if (!resp.ok) throw new Error("تعذّر تحميل التفسير");
    const json = await resp.json();
    if (json && json.data && Array.isArray(json.data.ayahs)) {
      const map = {};
      for (const a of json.data.ayahs) {
        map[a.numberInSurah] = String(a.text || "");
      }
      memoryTafsirCache.set(surahIdx, map);
      try {
        localStorage.setItem(TAFSIR_CACHE_PREFIX + surahIdx, JSON.stringify(map));
      } catch {
        // ignore quota
      }
      return map;
    }
    throw new Error("تعذّر تحميل التفسير");
  }

  function updateMushafToolbar() {
    mSurahSelect.value = String(mushafSurahIndex);
    mPaper.className = `mushaf-paper theme-${mushafTheme}`;
    mTafsirToggleBtn.classList.toggle("active", showTafsir);
    root.querySelectorAll("[data-mtheme]").forEach((b) => {
      b.classList.toggle("active", b.dataset.mtheme === mushafTheme);
    });
    if (bookmark && bookmark.surah) {
      const bmMeta = SURAHS_META[bookmark.surah - 1];
      mResumeBookmarkBtn.classList.remove("quran-hidden");
      mResumeBookmarkBtn.textContent = `🔖 ${bmMeta ? bmMeta.name : ""} : ${toArabicDigits(bookmark.ayah || 1)}`;
    } else {
      mResumeBookmarkBtn.classList.add("quran-hidden");
    }
  }

  const DIAC_RX = "[\\u0610-\\u061A\\u0640\\u064B-\\u065F\\u0670\\u06D6-\\u06ED]*";
  const BISMILLAH_LEADING_RX = new RegExp(
    `^[\\uFEFF\\u200B-\\u200F\\u061C\\u2060\\s]*` +
      `ب${DIAC_RX}س${DIAC_RX}م${DIAC_RX}\\s+` +
      `[اٱأإ]${DIAC_RX}ل${DIAC_RX}ل${DIAC_RX}ه${DIAC_RX}\\s+` +
      `[اٱأإ]${DIAC_RX}ل${DIAC_RX}ر${DIAC_RX}ح${DIAC_RX}م${DIAC_RX}ن${DIAC_RX}\\s+` +
      `[اٱأإ]${DIAC_RX}ل${DIAC_RX}ر${DIAC_RX}ح${DIAC_RX}ي${DIAC_RX}م${DIAC_RX}[\\uFEFF\\u200B-\\u200F\\u061C\\u2060\\s]*`
  );

  function stripLeadingBismillah(surahIdx, ayahNum, text) {
    const cleaned = String(text || "").replace(/^\uFEFF+/, "").trimStart();
    if (surahIdx === 1 || surahIdx === 9 || ayahNum !== 1) return cleaned;
    const stripped = cleaned.replace(BISMILLAH_LEADING_RX, "").trim();
    return stripped || cleaned;
  }

  async function loadAndRenderMushaf(surahIdx) {
    mushafSurahIndex = Math.min(114, Math.max(1, Number(surahIdx) || 1));
    saveState({ mushafSurahIndex });
    updateMushafToolbar();

    const token = ++mushafLoadingId;
    const meta = SURAHS_META[mushafSurahIndex - 1] || SURAHS_META[0];
    mPaper.innerHTML = `<div class="mushaf-loading">جارٍ تحميل سورة ${esc(meta.name)}...</div>`;

    try {
      const ayahs = await fetchSurahText(mushafSurahIndex);
      let tafsirMap = null;
      if (showTafsir) {
        try {
          tafsirMap = await fetchSurahTafsir(mushafSurahIndex);
        } catch {
          tafsirMap = null;
        }
      }
      if (token !== mushafLoadingId) return;

      const showBismillah = mushafSurahIndex !== 1 && mushafSurahIndex !== 9;
      const bmAyah = bookmark && bookmark.surah === mushafSurahIndex ? bookmark.ayah : 0;

      const bodyHtml = showTafsir && tafsirMap
        ? `<div class="mushaf-tafsir-list">${ayahs
            .map((a) => {
              const cleanText = stripLeadingBismillah(mushafSurahIndex, a.num, a.text);
              const tText = tafsirMap[a.num] || "—";
              return `
                <div class="mushaf-tafsir-item ${a.num === bmAyah ? "bookmarked" : ""}" data-ayah="${a.num}">
                  <div class="mushaf-tafsir-ayah" style="font-size:${mushafFontSize}px;">
                    ${esc(cleanText)} <span class="mushaf-ayah-num">﴿${toArabicDigits(a.num)}﴾</span>
                  </div>
                  <div class="mushaf-tafsir-text"><strong>التفسير الميسر:</strong> ${esc(tText)}</div>
                </div>
              `;
            })
            .join("")}</div>`
        : (() => {
            if (mushafSurahIndex === 1 && ayahs.length > 0) {
              const firstAyah = ayahs[0];
              const restAyahs = ayahs.slice(1);
              const firstText = stripLeadingBismillah(mushafSurahIndex, firstAyah.num, firstAyah.text);
              const restHtml = restAyahs
                .map((a) => {
                  const cleanText = stripLeadingBismillah(mushafSurahIndex, a.num, a.text);
                  return `<span class="mushaf-ayah ${a.num === bmAyah ? "bookmarked" : ""}" data-ayah="${a.num}" title="اضغط لحفظ علامة القراءة">${esc(cleanText)} <span class="mushaf-ayah-num">﴿${toArabicDigits(a.num)}﴾</span></span> `;
                })
                .join("");
              return `<div class="mushaf-bismillah mushaf-bismillah-ayah ${firstAyah.num === bmAyah ? "bookmarked" : ""}" data-ayah="${firstAyah.num}" title="اضغط لحفظ علامة القراءة" style="font-size:${Math.max(mushafFontSize, 26)}px;">${esc(firstText)} <span class="mushaf-ayah-num">﴿${toArabicDigits(firstAyah.num)}﴾</span></div><div class="mushaf-text" style="font-size:${mushafFontSize}px;">${restHtml}</div>`;
            }
            return `<div class="mushaf-text" style="font-size:${mushafFontSize}px;">${ayahs
              .map((a) => {
                const cleanText = stripLeadingBismillah(mushafSurahIndex, a.num, a.text);
                return `<span class="mushaf-ayah ${a.num === bmAyah ? "bookmarked" : ""}" data-ayah="${a.num}" title="اضغط لحفظ علامة القراءة">${esc(cleanText)} <span class="mushaf-ayah-num">﴿${toArabicDigits(a.num)}﴾</span></span> `;
              })
              .join("")}</div>`;
          })();

      mPaper.innerHTML = `
        <div class="mushaf-surah-banner">
          <h3>سورة ${esc(meta.name)}</h3>
          <p>${meta.revelation} • ${toArabicDigits(meta.ayahs)} آية • اضغط على أي آية لحفظ علامة القراءة</p>
        </div>
        ${showBismillah ? '<div class="mushaf-bismillah">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : ""}
        ${bodyHtml}
      `;

      mPaper.querySelectorAll("[data-ayah]").forEach((el) => {
        el.addEventListener("click", () => {
          const ayahNum = Number(el.dataset.ayah);
          bookmark = { surah: mushafSurahIndex, ayah: ayahNum };
          saveState({ bookmark });
          mPaper.querySelectorAll(".bookmarked").forEach((b) => b.classList.remove("bookmarked"));
          el.classList.add("bookmarked");
          updateMushafToolbar();
        });
      });
    } catch {
      if (token !== mushafLoadingId) return;
      mPaper.innerHTML = `
        <div class="mushaf-loading">
          تعذّر تحميل نص سورة ${esc(meta.name)} الآن — تحقق من الاتصال بالإنترنت.
          <div style="margin-top:12px;">
            <button type="button" class="mushaf-btn active" id="mRetryLoadBtn">إعادة المحاولة</button>
          </div>
        </div>
      `;
      const retry = document.getElementById("mRetryLoadBtn");
      if (retry) retry.addEventListener("click", () => loadAndRenderMushaf(mushafSurahIndex));
    }
  }

  function applyCloudDocs(docs) {
    cloudDocs = Array.isArray(docs) ? docs : [];
    const prevReciterId = selectedReciterId;
    reciters = mergeRecitersWithCloud(cloudDocs);
    if (!reciters.some((r) => r.docId === selectedReciterId)) {
      selectedReciterId = reciters[0] ? reciters[0].docId : "";
    }
    updateStatCounter();
    renderReciters();
    updateMasterPlayerUI();
    if (prevReciterId !== selectedReciterId && hasStartedPlayback && !audio.paused) {
      playSurah(currentSurahIndex, true);
    }
  }

  // Wire UI events
  qTabAudio.addEventListener("click", () => { mode = "audio"; updateModeUI(); });
  qTabMushaf.addEventListener("click", () => { mode = "mushaf"; updateModeUI(); });

  qAdminManageBtn.addEventListener("click", () => {
    if (typeof window.__openPortalAdminTab === "function") {
      window.__openPortalAdminTab("sheikhs");
    }
  });

  document.getElementById("qReciterSearch").addEventListener("input", (e) => {
    reciterQuery = e.target.value;
    renderReciters();
  });

  document.getElementById("qReciterChips").querySelectorAll(".quran-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      reciterFilter = chip.dataset.filter;
      document.querySelectorAll("#qReciterChips .quran-chip").forEach((c) => {
        c.classList.toggle("active", c === chip);
      });
      renderReciters();
    });
  });

  document.getElementById("qSurahSearch").addEventListener("input", (e) => {
    surahQuery = e.target.value;
    renderSurahs();
  });

  qPlayPauseBtn.addEventListener("click", togglePlayPause);
  document.getElementById("qPrevBtn").addEventListener("click", () => {
    playSurah(currentSurahIndex > 1 ? currentSurahIndex - 1 : 114, true);
  });
  document.getElementById("qNextBtn").addEventListener("click", () => {
    playSurah(currentSurahIndex < 114 ? currentSurahIndex + 1 : 1, true);
  });
  qRepeatBtn.addEventListener("click", () => {
    repeatMode = !repeatMode;
    saveState({ repeatMode });
    updateMasterPlayerUI();
  });
  qAutoNextBtn.addEventListener("click", () => {
    autoNext = !autoNext;
    saveState({ autoNext });
    updateMasterPlayerUI();
  });
  document.getElementById("qReadPlayingBtn").addEventListener("click", () => {
    mushafSurahIndex = currentSurahIndex;
    mode = "mushaf";
    updateModeUI();
  });

  qVolumeBar.addEventListener("input", (e) => {
    volume = Number(e.target.value);
    audio.volume = volume;
    saveState({ volume });
  });

  qSeekBar.addEventListener("input", () => {
    isSeeking = true;
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      qTimeCur.textContent = fmtTime((Number(qSeekBar.value) / 100) * audio.duration);
    }
  });
  qSeekBar.addEventListener("change", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = (Number(qSeekBar.value) / 100) * audio.duration;
    }
    isSeeking = false;
  });

  // Audio events
  audio.addEventListener("play", () => { updateMasterPlayerUI(); renderSurahs(); });
  audio.addEventListener("pause", () => { updateMasterPlayerUI(); renderSurahs(); });
  audio.addEventListener("timeupdate", () => {
    if (isSeeking) return;
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      qSeekBar.value = String((audio.currentTime / audio.duration) * 100);
      qTimeCur.textContent = fmtTime(audio.currentTime);
      qTimeDur.textContent = fmtTime(audio.duration);
    }
  });
  audio.addEventListener("loadedmetadata", () => {
    qTimeDur.textContent = fmtTime(audio.duration);
  });
  audio.addEventListener("ended", () => {
    if (repeatMode) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } else if (autoNext && currentSurahIndex < 114) {
      playSurah(currentSurahIndex + 1, true);
    } else {
      updateMasterPlayerUI();
      renderSurahs();
    }
  });
  audio.addEventListener("error", () => {
    if (!audio.src) return;
    const r = getSelectedReciter();
    qMpStatus.textContent = `تعذّر تشغيل هذه السورة لدى ${r ? r.name : "القارئ"} — جرّب قارئاً آخر.`;
    qMpStatus.className = "quran-mp-status err";
    updateMasterPlayerUI();
    renderSurahs();
  });

  // Sticky dock events
  document.getElementById("qDockJump").addEventListener("click", () => {
    const sec = document.getElementById("quran");
    if (sec) sec.scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("qDockPlay").addEventListener("click", togglePlayPause);
  document.getElementById("qDockPrev").addEventListener("click", () => {
    playSurah(currentSurahIndex > 1 ? currentSurahIndex - 1 : 114, true);
  });
  document.getElementById("qDockNext").addEventListener("click", () => {
    playSurah(currentSurahIndex < 114 ? currentSurahIndex + 1 : 1, true);
  });
  document.getElementById("qDockClose").addEventListener("click", () => {
    dockDismissed = true;
    audio.pause();
    updateMasterPlayerUI();
  });

  // Mushaf toolbar events
  mSurahSelect.addEventListener("change", () => loadAndRenderMushaf(Number(mSurahSelect.value)));
  document.getElementById("mPrevSurahBtn").addEventListener("click", () => {
    loadAndRenderMushaf(mushafSurahIndex > 1 ? mushafSurahIndex - 1 : 114);
  });
  document.getElementById("mNextSurahBtn").addEventListener("click", () => {
    loadAndRenderMushaf(mushafSurahIndex < 114 ? mushafSurahIndex + 1 : 1);
  });
  document.getElementById("mPrevFooterBtn").addEventListener("click", () => {
    loadAndRenderMushaf(mushafSurahIndex > 1 ? mushafSurahIndex - 1 : 114);
    document.getElementById("quran").scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("mNextFooterBtn").addEventListener("click", () => {
    loadAndRenderMushaf(mushafSurahIndex < 114 ? mushafSurahIndex + 1 : 1);
    document.getElementById("quran").scrollIntoView({ behavior: "smooth" });
  });
  document.getElementById("mListenSurahBtn").addEventListener("click", () => {
    playSurah(mushafSurahIndex, true);
  });
  document.getElementById("mFontDecBtn").addEventListener("click", () => {
    mushafFontSize = Math.max(20, mushafFontSize - 2);
    saveState({ mushafFontSize });
    mPaper.querySelectorAll(".mushaf-text, .mushaf-tafsir-ayah").forEach((el) => {
      el.style.fontSize = `${mushafFontSize}px`;
    });
  });
  document.getElementById("mFontIncBtn").addEventListener("click", () => {
    mushafFontSize = Math.min(44, mushafFontSize + 2);
    saveState({ mushafFontSize });
    mPaper.querySelectorAll(".mushaf-text, .mushaf-tafsir-ayah").forEach((el) => {
      el.style.fontSize = `${mushafFontSize}px`;
    });
  });
  mTafsirToggleBtn.addEventListener("click", () => {
    showTafsir = !showTafsir;
    saveState({ showTafsir });
    loadAndRenderMushaf(mushafSurahIndex);
  });
  root.querySelectorAll("[data-mtheme]").forEach((b) => {
    b.addEventListener("click", () => {
      mushafTheme = b.dataset.mtheme;
      saveState({ mushafTheme });
      updateMushafToolbar();
    });
  });
  mResumeBookmarkBtn.addEventListener("click", () => {
    if (bookmark && bookmark.surah) {
      loadAndRenderMushaf(bookmark.surah);
    }
  });

  // Expose live hooks for portal.js & portal-admin.js
  window.__applyCloudSheikhsToWebsite = applyCloudDocs;
  window.__setQuranAdminState = (isAdmin) => {
    isAdminVerified = Boolean(isAdmin);
    qAdminManageBtn.classList.toggle("quran-hidden", !isAdminVerified);
  };

  // Initial render from built-in 55 reciters catalog
  updateStatCounter();
  renderReciters();
  renderSurahs();
  updateMasterPlayerUI();
  updateModeUI();
  updateMushafToolbar();

  // Live Firestore public sync for Sheikh photos, edits, hides, and additions
  try {
    onSnapshot(
      collection(db, "sheikh_cloud_entries"),
      (snap) => {
        const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        applyCloudDocs(docs);
        qSyncBadge.textContent = "● متزامن مباشرة مع التطبيق";
      },
      () => {
        qSyncBadge.textContent = "● القائمة الأساسية (55 قارئ)";
      }
    );
  } catch {
    qSyncBadge.textContent = "● القائمة الأساسية (55 قارئ)";
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initQuranModule);
} else {
  initQuranModule();
}
