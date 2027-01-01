// Executive Web Admin Console (v2) — strictly for verified virusahlawy@gmail.com
// Full-screen RTL SaaS window with sidebar navigation, live Firestore sync & SVG iconography.
import {
  db,
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
  isVerifiedAdmin,
  esc,
  safeImgSrc,
  fmtDateAr,
  flagFromCode,
  sanitizeDocId,
  compressImageFileToBase64
} from "./portal-core.js";
import { BUILT_IN_RECITERS } from "./reciters-catalog.js";

const DEFAULT_RAMADAN = {
  bannerEnabled: true,
  ramadanStartDate: "2027-02-08",
  ramadanDaysCount: 30,
  imsakMinutesBeforeFajr: 10,
  eidAlFitrDate: "2027-03-09",
  eidAlAdhaDate: "2027-05-16",
  dayOffset: 0,
  simulatedRamadanDay: 0,
  announcementText: "كل عام وأنتم بخير • تقبل الله منا ومنكم صالح الأعمال"
};

const DEFAULT_NOTIFICATIONS_CFG = {
  fajrBeforeSunriseEnabled: true,
  fajrBeforeSunriseMinutes: 30,
  fajrCheckTitle: "هل صليت الفجر؟ 🌅",
  fajrCheckBody: "تبقّى {mins} دقيقة على الشروق — بادر بأداء صلاة الفجر في وقتها، تقبل الله طاعتكم.",
  preAdhanPrevCheckEnabled: true,
  preAdhanReminderMinutes: 16,
  iqamaAlertEnabled: true,
  nightlyIshaEnabled: true,
  nightlyIshaHour: 22,
  fridayKahfEnabled: true,
  salawatEnabled: true,
  qiyamEnabled: true,
  fajrPostPrayerEnabled: true
};

const LATEST_RELEASE = {
  versionName: "v2.0.2",
  versionCode: 202,
  title: "تحديث دار الأرقم v2.0.2 — تطوير الإشعارات والمصحف الشريف والموقع الرسمي",
  changelog: [
    "نقل إشعار «هل صليت الفجر؟» ليصل تلقائياً قبل الشروق بنصف ساعة (30 دقيقة) بدلاً من قبل صلاة الظهر، مع إيقاف تكراره قبل الظهر.",
    "إضافة تحكم كامل في نظام الإشعارات والتنبيهات التلقائية من لوحة التحكم في التطبيق والموقع مع مزامنة فورية لجميع المستخدمين.",
    "تصحيح عرض البسملة في المصحف الشريف داخل التطبيق والموقع لتظهر دائماً في سطر مستقل في المنتصف أعلى الآيات بما في ذلك سورة الفاتحة.",
    "إضافة المصحف الشريف الكامل ومشغل التلاوات الصوتية في الموقع (أكثر من 55 قارئاً × 114 سورة) مع التفسير الميسر وحفظ علامة القراءة.",
    "تصميم شريط التمرير (Scroll Bar) بالكامل بالألوان الزمردية والذهبية الملكية وتحسين التجاوب على جميع الشاشات.",
    "إضافة حركة دخول متتابعة وتأثيرات تحويم ذهبية ناعمة على بطاقات مواقيت الصلاة في الموقع.",
    "إنشاء صفحة باركود (QR Code) جاهزة للطباعة بمقاس A4 لفتح الموقع مباشرة وضبط أيقونة ومعاينة المشاركة الرسمية.",
    "تسريع التنقل داخل التطبيق بإزالة حركات الانتقال الثقيلة، وتحسين شاشة دخول لوحة التحكم وإخفاء عرض البريد الإداري.",
    "ترقية الإصدار رسمياً في التطبيق والموقع ولوحة التحكم إلى v2.0.2 (كود 202)."
  ]
};

const ICONS = {
  overview: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`,
  sheikhs: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  ramadan: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  updates: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  broadcasts: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
  audience: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  reviews: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  star: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  globe: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
  search: `<svg class="p-ico p-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
  refresh: `<svg class="p-ico p-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  close: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  menu: `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
  upload: `<svg class="p-ico p-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
  user: `<svg class="p-ico p-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
  logout: `<svg class="p-ico p-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`
};

const NAV_GROUPS = [
  {
    label: "الرئيسية",
    items: [
      { id: "overview", label: "نظرة عامة", sub: "ملخص مباشر لحالة التطبيق والمزامنة الفورية" }
    ]
  },
  {
    label: "إدارة المحتوى",
    items: [
      { id: "sheikhs", label: "الشيوخ والصور", sub: "رفع صور القراء وتعديل بياناتهم لجميع المستخدمين" },
      { id: "ramadan", label: "رمضان 2027", sub: "التحكم في إظهار شريط الإمساكية والتواريخ الفلكية" }
    ]
  },
  {
    label: "الإصدارات والتواصل",
    items: [
      { id: "updates", label: "التحديثات", sub: "نشر الإصدارات الجديدة أو سحب التحديث الحالي" },
      { id: "broadcasts", label: "الإشعارات والتقييم", sub: "إرسال التنبيهات العامة وإدارة حملة التقييم" },
      { id: "reviews", label: "إدارة التقييمات", sub: "حذف أو إخفاء التقييمات والرد الرسمي عليها مباشرة" },
      { id: "audience", label: "الجمهور والدول", sub: "تحليلات الأجهزة النشطة والتوزيع الجغرافي" }
    ]
  }
];

const ALL_TABS = NAV_GROUPS.flatMap((g) => g.items);

export function createAdminPortalController(container, user, setStatus, actions = {}) {
  let activeTab = ALL_TABS.some((t) => t.id === actions.initialTab) ? actions.initialTab : "overview";
  let unsubs = [];
  let destroyed = false;

  // Live synced state
  let sheikhs = [];
  let ramadanCfg = { ...DEFAULT_RAMADAN };
  let appUpdate = {
    versionName: "v2.0.2",
    versionCode: 202,
    releaseDate: new Date().toISOString().slice(0, 10),
    apkUrl: "https://github.com/Mahmoudi-Tech/Dar-AlArqam/releases/latest",
    fileSizeBytes: 26214400,
    changelog: [],
    isMandatory: false,
    title: "تحديث جديد متوفر الآن!",
    isUpdateActive: false
  };
  let ratingPrompt = {
    enabled: false,
    campaignId: "",
    title: "ما رأيك في تطبيق دار الأرقم؟",
    message: "يسعدنا تقييمك للتطبيق — يظهر تقييمك فوراً في الموقع الرسمي.",
    skipAlreadyRated: true
  };
  let broadcasts = [];
  let installs = [];
  let reviews = [];
  let notificationsCfg = { ...DEFAULT_NOTIFICATIONS_CFG };

  // Sheikh editor state
  let sheikhDraft = {
    editingDocId: null,
    entryId: "",
    sheikhKey: "",
    isCustom: true,
    name: "",
    subtitle: "مرتل",
    serverUrl: "",
    photoUrl: "",
    photoBase64: "",
    photoCleared: false,
    previewKb: 0
  };
  let sheikhSearch = "";
  let sheikhFilter = "all"; // all | builtin | cloud | custom | nophoto

  // Reviews moderation state
  let reviewSearch = "";
  let reviewFilter = "all"; // all | visible | hidden | noreply | 5 | 4 | 3 | 2 | 1
  let replyingReviewId = null;

  function resetSheikhDraft() {
    sheikhDraft = {
      editingDocId: null,
      entryId: "",
      sheikhKey: "",
      isCustom: true,
      name: "",
      subtitle: "مرتل",
      serverUrl: "",
      photoUrl: "",
      photoBase64: "",
      photoCleared: false,
      previewKb: 0
    };
  }

  function buildMergedSheikhs() {
    const cloudByEntryId = new Map();
    const cloudByKey = new Map();
    const customCloud = [];

    for (const docItem of sheikhs) {
      const entryId = docItem.entryId || docItem.docId || docItem.id;
      if (docItem.isCustom) {
        customCloud.push(docItem);
      } else {
        cloudByEntryId.set(entryId, docItem);
        if (docItem.sheikhKey && !docItem.isDeleted) {
          cloudByKey.set(docItem.sheikhKey, docItem);
        }
      }
    }

    const merged = BUILT_IN_RECITERS.map((base) => {
      const ov = cloudByEntryId.get(base.entryId) || null;
      const keyOv = cloudByKey.get(base.sheikhKey) || null;
      const isDeleted = Boolean(ov && ov.isDeleted);
      const photoCleared = ov ? Boolean(ov.photoCleared) : Boolean(keyOv && keyOv.photoCleared);
      const cloudPhotoUrl = (ov && ov.photoUrl) || (keyOv && keyOv.photoUrl) || "";
      const cloudBase64 = (ov && ov.photoBase64) || (keyOv && keyOv.photoBase64) || "";
      const finalPhotoUrl = photoCleared ? "" : (cloudPhotoUrl || base.photoUrl || "");
      const finalBase64 = photoCleared ? "" : cloudBase64;
      return {
        id: base.entryId,
        docId: base.docId,
        entryId: base.entryId,
        sheikhKey: base.sheikhKey,
        displayIndex: base.displayIndex,
        name: (ov && ov.name) || base.name,
        originalName: base.name,
        subtitle: (ov && ov.subtitle) || base.subtitle,
        serverUrl: (ov && ov.serverUrl) || base.serverUrl,
        photoUrl: finalPhotoUrl,
        photoBase64: finalBase64,
        photoCleared,
        isCustom: false,
        isCloudModified: Boolean(ov),
        hasCloudPhoto: Boolean(!photoCleared && (cloudBase64 || cloudPhotoUrl)),
        isDeleted,
        isNew: base.isNew
      };
    });

    let nextIdx = BUILT_IN_RECITERS.length + 1;
    for (const c of customCloud) {
      merged.push({
        id: c.id,
        docId: c.docId || c.id,
        entryId: c.entryId || c.docId || c.id,
        sheikhKey: c.sheikhKey || c.id,
        displayIndex: nextIdx++,
        name: c.name || c.id,
        originalName: c.name || c.id,
        subtitle: c.subtitle || "مرتل",
        serverUrl: c.serverUrl || "",
        photoUrl: c.photoCleared ? "" : (c.photoUrl || ""),
        photoBase64: c.photoCleared ? "" : (c.photoBase64 || ""),
        photoCleared: Boolean(c.photoCleared),
        isCustom: true,
        isCloudModified: true,
        hasCloudPhoto: Boolean(!c.photoCleared && (c.photoBase64 || c.photoUrl)),
        isDeleted: Boolean(c.isDeleted),
        isNew: true
      });
    }

    return merged;
  }

  function updateBadges() {
    const shBadge = container.querySelector('[data-badge="sheikhs"]');
    if (shBadge) {
      const mergedVisible = buildMergedSheikhs().filter((s) => !s.isDeleted).length;
      shBadge.textContent = String(mergedVisible);
    }
    const auBadge = container.querySelector('[data-badge="audience"]');
    if (auBadge) auBadge.textContent = String(installs.length);
    const rvBadge = container.querySelector('[data-badge="reviews"]');
    if (rvBadge) rvBadge.textContent = String(reviews.length);
  }

  function switchTab(tabId) {
    activeTab = tabId;
    const win = container.querySelector(".adm-window");
    if (win) win.classList.remove("sidebar-open");

    const meta = ALL_TABS.find((t) => t.id === activeTab) || ALL_TABS[0];
    const titleEl = container.querySelector("#admTopTitle");
    const subEl = container.querySelector("#admTopSub");
    if (titleEl) titleEl.textContent = meta.label;
    if (subEl) subEl.textContent = meta.sub;

    container.querySelectorAll(".adm-nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === activeTab);
    });

    const ws = container.querySelector("#admWorkspace");
    if (ws) ws.scrollTop = 0;
    renderTabBody();
  }

  function startListeners() {
    stopListeners();
    if (!isVerifiedAdmin(user)) return;

    unsubs.push(
      onSnapshot(collection(db, "sheikh_cloud_entries"), (snap) => {
        sheikhs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ar"));
        if (typeof window.__applyCloudSheikhsToWebsite === "function") {
          window.__applyCloudSheikhsToWebsite(sheikhs);
        }
        updateBadges();
        if (activeTab === "overview" || activeTab === "sheikhs") renderTabBody();
      }, (err) => console.warn("sheikhs snapshot error:", err))
    );

    unsubs.push(
      onSnapshot(doc(db, "app_config", "ramadan_2027"), (snap) => {
        if (snap.exists()) {
          ramadanCfg = { ...DEFAULT_RAMADAN, ...snap.data() };
          if (typeof window.__applyCloudRamadanToWebsite === "function") {
            window.__applyCloudRamadanToWebsite(ramadanCfg);
          }
        }
        if (activeTab === "overview" || activeTab === "ramadan") renderTabBody();
      }, (err) => console.warn("ramadan snapshot error:", err))
    );

    unsubs.push(
      onSnapshot(doc(db, "app_config", "app_update"), (snap) => {
        if (snap.exists()) appUpdate = { ...appUpdate, ...snap.data() };
        if (activeTab === "overview" || activeTab === "updates") renderTabBody();
      }, (err) => console.warn("app_update snapshot error:", err))
    );

    unsubs.push(
      onSnapshot(doc(db, "app_config", "rating_prompt"), (snap) => {
        if (snap.exists()) ratingPrompt = { ...ratingPrompt, ...snap.data() };
        if (activeTab === "overview" || activeTab === "broadcasts") renderTabBody();
      }, (err) => console.warn("rating_prompt snapshot error:", err))
    );

    unsubs.push(
      onSnapshot(doc(db, "app_config", "notifications_config"), (snap) => {
        if (snap.exists()) {
          notificationsCfg = { ...DEFAULT_NOTIFICATIONS_CFG, ...snap.data() };
        }
        if (activeTab === "broadcasts") renderTabBody();
      }, (err) => console.warn("notifications_config snapshot error:", err))
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, "cloud_broadcasts"), orderBy("timestamp", "desc"), limit(15)),
        (snap) => {
          broadcasts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (activeTab === "overview" || activeTab === "broadcasts") renderTabBody();
        },
        (err) => console.warn("broadcasts snapshot error:", err)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, "app_reviews"),
        (snap) => {
          reviews = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
            .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
          updateBadges();
          if (typeof window.__refreshPublicReviews === "function") {
            window.__refreshPublicReviews();
          }
          if (activeTab === "overview" || activeTab === "reviews" || activeTab === "audience") {
            renderTabBody();
          }
        },
        (err) => console.warn("reviews snapshot error:", err)
      )
    );

    refreshAudience();
  }

  async function refreshAudience() {
    if (!isVerifiedAdmin(user) || destroyed) return;
    try {
      const [instSnap, revSnap] = await Promise.all([
        getDocs(collection(db, "app_installs")),
        getDocs(collection(db, "app_reviews"))
      ]);
      installs = instSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      reviews = revSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0));
      updateBadges();
      if (activeTab === "overview" || activeTab === "audience") renderTabBody();
    } catch (err) {
      console.warn("audience fetch error:", err);
    }
  }

  function stopListeners() {
    unsubs.forEach((fn) => {
      try { fn(); } catch {}
    });
    unsubs = [];
  }

  function renderShell() {
    if (!isVerifiedAdmin(user)) {
      container.innerHTML = `<div class="adm-empty">هذه اللوحة مخصّصة لحساب المشرف المعتمد فقط.</div>`;
      return;
    }

    const meta = ALL_TABS.find((t) => t.id === activeTab) || ALL_TABS[0];
    const hasPhoto = user.photoURL && /^https:\/\//.test(user.photoURL);
    const initial = esc((user.displayName || user.email || "A").slice(0, 1).toUpperCase());
    const avatarHtml = hasPhoto
      ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer" />`
      : `<div class="adm-profile-fallback">${initial}</div>`;

    container.innerHTML = `
      <div class="adm-window" role="document">
        <div class="adm-sidebar-backdrop" id="admSidebarBackdrop"></div>

        <aside class="adm-sidebar" aria-label="قائمة لوحة التحكم">
          <div class="adm-brand">
            <div class="adm-brand-logo">
              <img src="assets/logo.png" alt="دار الأرقم" onerror="this.remove();" />
            </div>
            <div class="adm-brand-text">
              <strong>لوحة الإدارة</strong>
              <span>مزامنة فورية</span>
            </div>
          </div>

          <div class="adm-nav-scroll">
            ${NAV_GROUPS.map((g) => `
              <div>
                <div class="adm-nav-group-label">${esc(g.label)}</div>
                <div class="adm-nav-list">
                  ${g.items.map((item) => `
                    <button type="button" class="adm-nav-item${item.id === activeTab ? " active" : ""}" data-tab="${item.id}">
                      ${ICONS[item.id] || ""}
                      <span>${esc(item.label)}</span>
                      ${item.id === "sheikhs" ? `<span class="adm-nav-badge" data-badge="sheikhs">0</span>` : ""}
                      ${item.id === "reviews" ? `<span class="adm-nav-badge" data-badge="reviews">0</span>` : ""}
                      ${item.id === "audience" ? `<span class="adm-nav-badge" data-badge="audience">0</span>` : ""}
                    </button>
                  `).join("")}
                </div>
              </div>
            `).join("")}
          </div>

          <div class="adm-sidebar-footer">
            <div class="adm-profile-chip">
              ${avatarHtml}
              <div class="adm-profile-meta">
                <strong>${esc(user.displayName || "المشرف")}</strong>
                <span>${esc(user.email || "")}</span>
              </div>
            </div>
            <div class="adm-footer-actions">
              <button type="button" class="p-btn ghost sm" id="admSwitchPersonalBtn">
                ${ICONS.user}
                <span>بياناتي</span>
              </button>
              <button type="button" class="p-btn danger sm icon-only" id="admSignOutBtn" title="تسجيل الخروج" aria-label="تسجيل الخروج">
                ${ICONS.logout}
              </button>
            </div>
          </div>
        </aside>

        <div class="adm-main">
          <header class="adm-topbar">
            <div class="adm-topbar-title-wrap">
              <button type="button" class="adm-mobile-menu-btn" id="admMobileMenuBtn" aria-label="فتح القائمة">
                ${ICONS.menu}
              </button>
              <div class="adm-topbar-title">
                <h2 id="admTopTitle">${esc(meta.label)}</h2>
                <p id="admTopSub">${esc(meta.sub)}</p>
              </div>
            </div>
            <div class="adm-topbar-actions">
              <span class="adm-live-pill">متصل مباشرة</span>
              <button type="button" class="p-btn ghost sm icon-only" id="admTopRefreshBtn" title="تحديث البيانات" aria-label="تحديث البيانات">
                ${ICONS.refresh}
              </button>
              <button type="button" class="portal-close-btn" id="admCloseWinBtn" title="إغلاق والعودة للموقع" aria-label="إغلاق">
                ${ICONS.close}
              </button>
            </div>
          </header>

          <main class="adm-workspace" id="admWorkspace"></main>
        </div>
      </div>
    `;

    const win = container.querySelector(".adm-window");
    container.querySelectorAll(".adm-nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    container.querySelector("#admMobileMenuBtn").addEventListener("click", () => {
      win.classList.toggle("sidebar-open");
    });
    container.querySelector("#admSidebarBackdrop").addEventListener("click", () => {
      win.classList.remove("sidebar-open");
    });
    container.querySelector("#admCloseWinBtn").addEventListener("click", () => {
      if (actions.onClose) actions.onClose();
    });
    container.querySelector("#admSignOutBtn").addEventListener("click", () => {
      if (actions.onSignOut) actions.onSignOut();
    });
    container.querySelector("#admSwitchPersonalBtn").addEventListener("click", () => {
      if (actions.onSwitchToPersonal) actions.onSwitchToPersonal();
    });
    container.querySelector("#admTopRefreshBtn").addEventListener("click", async () => {
      await refreshAudience();
      setStatus("تم تحديث الإحصائيات المباشرة", "ok");
    });

    updateBadges();
    renderTabBody();
  }

  function renderTabBody() {
    if (destroyed) return;
    const body = container.querySelector("#admWorkspace");
    if (!body) return;

    if (activeTab === "overview") renderOverview(body);
    else if (activeTab === "sheikhs") renderSheikhs(body);
    else if (activeTab === "ramadan") renderRamadan(body);
    else if (activeTab === "updates") renderUpdates(body);
    else if (activeTab === "broadcasts") renderBroadcasts(body);
    else if (activeTab === "reviews") renderReviews(body);
    else if (activeTab === "audience") renderAudience(body);
  }

  function renderOverview(body) {
    const allMerged = buildMergedSheikhs();
    const activeSheikhs = allMerged.filter((s) => !s.isDeleted).length;
    const cloudEditedCount = sheikhs.length;
    const countries = new Set(installs.map((i) => i.countryCode).filter(Boolean)).size;
    const avgRating = reviews.length
      ? (reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : "—";
    const recentBroadcasts = broadcasts.slice(0, 4);

    body.innerHTML = `
      <div class="adm-stack">
        <div class="adm-kpi-grid">
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">إجمالي الأجهزة النشطة</div>
              <div class="adm-kpi-val">${installs.length}</div>
              <div class="adm-kpi-sub">موزعة على ${countries} دولة</div>
            </div>
            <div class="adm-kpi-icon emerald">${ICONS.globe}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">التقييمات المباشرة</div>
              <div class="adm-kpi-val">${reviews.length}</div>
              <div class="adm-kpi-sub">المتوسط: ${avgRating} من 5</div>
            </div>
            <div class="adm-kpi-icon">${ICONS.star}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">شيوخ التطبيق</div>
              <div class="adm-kpi-val">${activeSheikhs}</div>
              <div class="adm-kpi-sub">${cloudEditedCount} تعديل / صورة مرفوعة</div>
            </div>
            <div class="adm-kpi-icon">${ICONS.sheikhs}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">شريط رمضان 2027</div>
              <div class="adm-kpi-val sm">${ramadanCfg.bannerEnabled !== false ? "ظاهر للجميع" : "مخفي حالياً"}</div>
              <div class="adm-kpi-sub">أول يوم: ${esc(ramadanCfg.ramadanStartDate)}</div>
            </div>
            <div class="adm-kpi-icon emerald">${ICONS.ramadan}</div>
          </div>
          <div class="adm-kpi" style="cursor:pointer;" data-jump="updates" title="فتح إدارة التحديثات">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">التحديث الحالي</div>
              <div class="adm-kpi-val sm">${esc(appUpdate.versionName || LATEST_RELEASE.versionName)}</div>
              <div class="adm-kpi-sub">${
                Number(appUpdate.versionCode || 0) < LATEST_RELEASE.versionCode
                  ? `المتاح الآن ${LATEST_RELEASE.versionName} — اضغط لتحديثه`
                  : (appUpdate.isUpdateActive ? "نشط ومفعّل للمستخدمين" : "متوقف حالياً")
              }</div>
            </div>
            <div class="adm-kpi-icon">${ICONS.updates}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">حملة طلب التقييم</div>
              <div class="adm-kpi-val sm">${ratingPrompt.enabled ? "مُفعّلة للجميع" : "متوقفة"}</div>
              <div class="adm-kpi-sub">مربوطة مباشرة بالموقع</div>
            </div>
            <div class="adm-kpi-icon emerald">${ICONS.broadcasts}</div>
          </div>
        </div>

        <div class="adm-two-col">
          <div class="adm-card">
            <div class="adm-card-head">
              <div>
                <h3>إجراءات سريعة</h3>
                <p>كل تعديل يُنشر لحظياً على هواتف جميع المستخدمين</p>
              </div>
            </div>
            <div class="adm-quick-grid">
              <button type="button" class="adm-quick-tile" data-jump="sheikhs">
                <div class="adm-kpi-icon">${ICONS.sheikhs}</div>
                <div>
                  <strong>رفع صور الشيوخ</strong>
                  <span>إضافة وتعديل مباشر</span>
                </div>
              </button>
              <button type="button" class="adm-quick-tile" data-jump="ramadan">
                <div class="adm-kpi-icon emerald">${ICONS.ramadan}</div>
                <div>
                  <strong>إمساكية رمضان 2027</strong>
                  <span>إظهار / إخفاء وتواريخ</span>
                </div>
              </button>
              <button type="button" class="adm-quick-tile" data-jump="updates">
                <div class="adm-kpi-icon">${ICONS.updates}</div>
                <div>
                  <strong>إصدار تحديث جديد</strong>
                  <span>نشر أو سحب النسخة</span>
                </div>
              </button>
              <button type="button" class="adm-quick-tile" data-jump="broadcasts">
                <div class="adm-kpi-icon emerald">${ICONS.broadcasts}</div>
                <div>
                  <strong>إرسال إشعار عام</strong>
                  <span>وإدارة حملة التقييم</span>
                </div>
              </button>
            </div>
          </div>

          <div class="adm-card">
            <div class="adm-card-head">
              <div>
                <h3>آخر الإشعارات المرسلة</h3>
                <p>أحدث الرسائل الصادرة للتطبيق</p>
              </div>
              <button type="button" class="p-btn ghost sm" data-jump="broadcasts">إدارة الكل</button>
            </div>
            ${recentBroadcasts.length ? `
              <div class="adm-list">
                ${recentBroadcasts.map((b) => `
                  <div class="adm-list-row">
                    <div class="adm-list-row-main">
                      <strong>${esc(b.title)}</strong>
                      <p>${esc(b.message)}</p>
                      <small>${esc(fmtDateAr(b.timestamp))}</small>
                    </div>
                  </div>
                `).join("")}
              </div>
            ` : `<div class="adm-empty">لا توجد إشعارات مرسلة مؤخراً.</div>`}
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.jump));
    });
  }

  function renderSheikhs(body) {
    const previewSrc = sheikhDraft.photoCleared
      ? ""
      : safeImgSrc(sheikhDraft.photoUrl, sheikhDraft.photoBase64);

    const allMerged = buildMergedSheikhs();
    const cloudCount = allMerged.filter((s) => s.isCloudModified).length;
    const customCount = allMerged.filter((s) => s.isCustom).length;
    const noPhotoCount = allMerged.filter((s) => !s.isDeleted && (s.photoCleared || !safeImgSrc(s.photoUrl, s.photoBase64))).length;

    const q = sheikhSearch.trim().toLowerCase();
    const filtered = allMerged.filter((s) => {
      if (sheikhFilter === "builtin" && s.isCustom) return false;
      if (sheikhFilter === "cloud" && !s.isCloudModified) return false;
      if (sheikhFilter === "custom" && !s.isCustom) return false;
      if (sheikhFilter === "nophoto" && (!s.photoCleared && safeImgSrc(s.photoUrl, s.photoBase64))) return false;
      if (!q) return true;
      return (
        String(s.name || "").toLowerCase().includes(q) ||
        String(s.originalName || "").toLowerCase().includes(q) ||
        String(s.subtitle || "").toLowerCase().includes(q) ||
        String(s.sheikhKey || "").toLowerCase().includes(q) ||
        String(s.entryId || "").toLowerCase().includes(q)
      );
    });

    const isEditingBuiltIn = Boolean(sheikhDraft.editingDocId && !sheikhDraft.isCustom);

    body.innerHTML = `
      <div class="adm-sheikh-split">
        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>${sheikhDraft.editingDocId ? (isEditingBuiltIn ? "تعديل شيخ أساسي ورفع صورته" : "تعديل شيخ مضاف") : "إضافة شيخ جديد"}</h3>
              <p>${isEditingBuiltIn ? "أي صورة ترفعها تظهر أوتوماتيكياً داخل التطبيق لهذا الشيخ لجميع المستخدمين" : "اختر أي شيخ من القائمة لتعديل صورته، أو أضف شيخاً جديداً"}</p>
            </div>
            ${sheikhDraft.editingDocId ? `<span class="adm-pill gold">${isEditingBuiltIn ? "مربوط بالتطبيق" : "تعديل مضاف"}</span>` : ""}
          </div>

          <div class="adm-upload-zone">
            ${previewSrc
              ? `<img src="${esc(previewSrc)}" alt="معاينة صورة الشيخ" class="adm-sheikh-preview" />`
              : `<div class="adm-sheikh-preview">${esc((sheikhDraft.name || "ش").slice(0, 1))}</div>`}
            <div class="adm-upload-meta">
              <strong>صورة الشيخ / القارئ</strong>
              <p>${sheikhDraft.photoBase64
                ? `تم تجهيز الصورة (${sheikhDraft.previewKb || Math.round((sheikhDraft.photoBase64.length * 0.75) / 1024)} KB) — اضغط نشر لتظهر في التطبيق`
                : "يدعم JPG / PNG / WebP — ضغط تلقائي ومزامنة فورية مع التطبيق"}</p>
              <div class="adm-upload-btns">
                <label class="p-btn sm" style="cursor:pointer;">
                  ${ICONS.upload}
                  <span>رفع صورة من الجهاز</span>
                  <input id="admSheikhFileInput" type="file" accept="image/*" hidden />
                </label>
                <button type="button" class="p-btn ghost sm" id="admSheikhClearPhotoBtn">إزالة</button>
              </div>
            </div>
          </div>

          <div class="adm-form-grid">
            <div class="adm-field full">
              <label for="admSheikhName">اسم الشيخ / القارئ *</label>
              <input id="admSheikhName" class="adm-input" placeholder="مثال: الشيخ محمد صديق المنشاوي" value="${esc(sheikhDraft.name)}" maxlength="150" />
            </div>
            <div class="adm-field">
              <label for="admSheikhSub">الوصف / الرواية</label>
              <input id="admSheikhSub" class="adm-input" placeholder="مرتل / مجود" value="${esc(sheikhDraft.subtitle)}" maxlength="120" />
            </div>
            <div class="adm-field">
              <label for="admSheikhKey">مفتاح الربط في التطبيق</label>
              <input id="admSheikhKey" class="adm-input" dir="ltr" ${isEditingBuiltIn ? "readonly" : ""} placeholder="تلقائي للشيخ الجديد" value="${esc(sheikhDraft.sheikhKey)}" maxlength="128" />
            </div>
            <div class="adm-field full">
              <label for="admSheikhServer">رابط سيرفر الصوتيات (MP3Quran)</label>
              <input id="admSheikhServer" class="adm-input" type="url" dir="ltr" placeholder="https://server10.mp3quran.net/minsh/" value="${esc(sheikhDraft.serverUrl)}" maxlength="600" />
            </div>
            <div class="adm-field full">
              <label for="admSheikhPhotoUrl">أو رابط صورة HTTPS مباشر (اختياري)</label>
              <input id="admSheikhPhotoUrl" class="adm-input" type="url" dir="ltr" placeholder="https://..." value="${esc(sheikhDraft.photoUrl)}" maxlength="1000" />
            </div>
          </div>

          <div class="adm-card-actions">
            <button type="button" class="p-btn gold" style="flex:1;" id="admSheikhSaveBtn">
              ${sheikhDraft.editingDocId ? "حفظ ونشر في التطبيق فوراً" : "إضافة ونشر في التطبيق"}
            </button>
            ${sheikhDraft.editingDocId ? `<button type="button" class="p-btn ghost" id="admSheikhCancelEditBtn">جديد</button>` : ""}
          </div>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>جميع شيوخ التطبيق (${allMerged.filter((s) => !s.isDeleted).length})</h3>
              <p>الأساسيون (${BUILT_IN_RECITERS.length}) + المضافون (${customCount}) — اضغط أي شيخ لرفع صورته مباشرة</p>
            </div>
            <div class="adm-search-wrap">
              ${ICONS.search}
              <input id="admSheikhSearchInput" class="adm-input" placeholder="ابحث عن أي شيخ..." value="${esc(sheikhSearch)}" />
            </div>
          </div>

          <div class="adm-chips" style="margin-bottom:16px;">
            <button type="button" class="adm-chip${sheikhFilter === "all" ? " active" : ""}" style="${sheikhFilter === "all" ? "background:var(--p-gold-soft);border-color:var(--p-gold-light);" : ""}" data-sfilter="all">الكل (${allMerged.length})</button>
            <button type="button" class="adm-chip${sheikhFilter === "builtin" ? " active" : ""}" style="${sheikhFilter === "builtin" ? "background:var(--p-gold-soft);border-color:var(--p-gold-light);" : ""}" data-sfilter="builtin">الأساسيون (${BUILT_IN_RECITERS.length})</button>
            <button type="button" class="adm-chip${sheikhFilter === "cloud" ? " active" : ""}" style="${sheikhFilter === "cloud" ? "background:var(--p-gold-soft);border-color:var(--p-gold-light);" : ""}" data-sfilter="cloud">معدّلون (${cloudCount})</button>
            <button type="button" class="adm-chip${sheikhFilter === "nophoto" ? " active" : ""}" style="${sheikhFilter === "nophoto" ? "background:var(--p-gold-soft);border-color:var(--p-gold-light);" : ""}" data-sfilter="nophoto">بلا صورة (${noPhotoCount})</button>
            <button type="button" class="adm-chip${sheikhFilter === "custom" ? " active" : ""}" style="${sheikhFilter === "custom" ? "background:var(--p-gold-soft);border-color:var(--p-gold-light);" : ""}" data-sfilter="custom">مضافون (${customCount})</button>
          </div>

          ${filtered.length ? `
            <div class="adm-sheikh-grid">
              ${filtered.map((s) => {
                const img = s.photoCleared ? "" : safeImgSrc(s.photoUrl, s.photoBase64);
                const badgeClass = s.isDeleted ? "danger" : (s.isCustom ? "gold" : (s.hasCloudPhoto ? "ok" : "muted"));
                const badgeText = s.isDeleted ? "مخفي" : (s.isCustom ? "مضاف" : (s.hasCloudPhoto ? "صورة مرفوعة" : `#${s.displayIndex}`));
                return `
                  <article class="adm-sheikh-card" style="${s.isDeleted ? "opacity:0.55;" : ""}">
                    <div class="adm-sheikh-card-head">
                      ${img
                        ? `<img src="${esc(img)}" alt="${esc(s.name)}" class="adm-sheikh-avatar" loading="lazy" />`
                        : `<div class="adm-sheikh-avatar">${esc((s.name || "ش").slice(0, 1))}</div>`}
                      <div class="adm-sheikh-info">
                        <strong title="${esc(s.name)}">${esc(s.name)}</strong>
                        <span>${esc(s.subtitle || "مرتل")}</span>
                      </div>
                      <span class="adm-pill ${badgeClass}">${badgeText}</span>
                    </div>
                    <div class="adm-sheikh-actions">
                      <button type="button" class="p-btn sm" data-edit-sheikh="${esc(s.entryId)}">صورة / تعديل</button>
                      ${s.isCustom
                        ? `<button type="button" class="p-btn danger sm" data-del-sheikh="${esc(s.docId)}">حذف نهائي</button>`
                        : (s.isDeleted
                          ? `<button type="button" class="p-btn sm" data-restore-sheikh="${esc(s.entryId)}">استعادة</button>`
                          : `<button type="button" class="p-btn danger sm" data-hide-sheikh="${esc(s.entryId)}">إخفاء</button>`)}
                    </div>
                  </article>
                `;
              }).join("")}
            </div>
          ` : `<div class="adm-empty">لا يوجد شيوخ مطابقون للبحث أو التصفية الحالية.</div>`}
        </div>
      </div>
    `;

    const captureDraftInputs = () => {
      sheikhDraft.name = body.querySelector("#admSheikhName").value;
      sheikhDraft.subtitle = body.querySelector("#admSheikhSub").value;
      sheikhDraft.sheikhKey = body.querySelector("#admSheikhKey").value;
      sheikhDraft.serverUrl = body.querySelector("#admSheikhServer").value;
      sheikhDraft.photoUrl = body.querySelector("#admSheikhPhotoUrl").value;
    };

    body.querySelectorAll("[data-sfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sheikhFilter = btn.dataset.sfilter;
        renderSheikhs(body);
      });
    });

    body.querySelector("#admSheikhFileInput").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      captureDraftInputs();
      try {
        setStatus("جارٍ ضغط وتجهيز الصورة للرفع...", "warn");
        const compressed = await compressImageFileToBase64(file);
        sheikhDraft.photoBase64 = compressed.base64;
        sheikhDraft.previewKb = compressed.kb;
        sheikhDraft.photoCleared = false;
        setStatus(`تم تجهيز الصورة (${compressed.kb} KB) — اضغط زر الحفظ لتظهر أوتوماتيكياً في التطبيق.`, "ok");
        renderSheikhs(body);
      } catch (err) {
        setStatus(err.message || "تعذرت معالجة الصورة", "err");
      }
    });

    body.querySelector("#admSheikhClearPhotoBtn").addEventListener("click", () => {
      captureDraftInputs();
      sheikhDraft.photoBase64 = "";
      sheikhDraft.photoUrl = "";
      sheikhDraft.photoCleared = true;
      sheikhDraft.previewKb = 0;
      renderSheikhs(body);
    });

    const cancelBtn = body.querySelector("#admSheikhCancelEditBtn");
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        resetSheikhDraft();
        renderSheikhs(body);
      });
    }

    body.querySelector("#admSheikhSaveBtn").addEventListener("click", async () => {
      captureDraftInputs();
      const name = sheikhDraft.name.trim();
      if (!name) {
        setStatus("يرجى إدخال اسم الشيخ أولاً.", "warn");
        return;
      }

      const isCustom = !sheikhDraft.editingDocId ? true : Boolean(sheikhDraft.isCustom);
      const entryId = isCustom
        ? (sheikhDraft.entryId || ("custom_" + Date.now()))
        : sheikhDraft.entryId;
      const docId = sanitizeDocId(sheikhDraft.editingDocId || entryId);
      const sheikhKey = (sheikhDraft.sheikhKey.trim() || docId).slice(0, 128);

      const payload = {
        docId,
        entryId: entryId.slice(0, 128),
        sheikhKey,
        isCustom,
        name: name.slice(0, 150),
        subtitle: (sheikhDraft.subtitle.trim() || "مرتل").slice(0, 120),
        serverUrl: sheikhDraft.serverUrl.trim().slice(0, 600),
        photoUrl: sheikhDraft.photoCleared ? "" : sheikhDraft.photoUrl.trim().slice(0, 1000),
        photoBase64: sheikhDraft.photoCleared ? "" : String(sheikhDraft.photoBase64 || ""),
        photoCleared: Boolean(sheikhDraft.photoCleared),
        isDeleted: false,
        updatedAt: serverTimestamp()
      };

      const btn = body.querySelector("#admSheikhSaveBtn");
      btn.disabled = true;
      try {
        await setDoc(doc(db, "sheikh_cloud_entries", docId), payload);
        resetSheikhDraft();
        setStatus(`تم نشر «${name}» — ستظهر الصورة والبيانات أوتوماتيكياً داخل التطبيق الآن`, "ok");
        renderSheikhs(body);
      } catch (err) {
        console.error(err);
        setStatus("تعذّر رفع بيانات الشيخ.", "err");
      } finally {
        btn.disabled = false;
      }
    });

    body.querySelector("#admSheikhSearchInput").addEventListener("input", (e) => {
      sheikhSearch = e.target.value;
      renderSheikhs(body);
      const inp = body.querySelector("#admSheikhSearchInput");
      if (inp) {
        inp.focus();
        inp.setSelectionRange(sheikhSearch.length, sheikhSearch.length);
      }
    });

    body.querySelectorAll("[data-edit-sheikh]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entryId = btn.dataset.editSheikh;
        const target = allMerged.find((s) => s.entryId === entryId);
        if (!target) return;
        sheikhDraft = {
          editingDocId: target.docId,
          entryId: target.entryId,
          sheikhKey: target.sheikhKey,
          isCustom: Boolean(target.isCustom),
          name: target.name || "",
          subtitle: target.subtitle || "مرتل",
          serverUrl: target.serverUrl || "",
          photoUrl: target.photoUrl || "",
          photoBase64: target.photoBase64 || "",
          photoCleared: Boolean(target.photoCleared),
          previewKb: target.photoBase64 ? Math.round((target.photoBase64.length * 0.75) / 1024) : 0
        };
        renderSheikhs(body);
        const ws = container.querySelector("#admWorkspace");
        if (ws) ws.scrollTop = 0;
      });
    });

    body.querySelectorAll("[data-hide-sheikh]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const entryId = btn.dataset.hideSheikh;
        const target = allMerged.find((s) => s.entryId === entryId);
        if (!target) return;
        if (!window.confirm(`هل تريد إخفاء «${target.name}» من التطبيق؟`)) return;
        const docId = sanitizeDocId(target.docId);
        try {
          await setDoc(doc(db, "sheikh_cloud_entries", docId), {
            docId,
            entryId: target.entryId.slice(0, 128),
            sheikhKey: target.sheikhKey.slice(0, 128),
            isCustom: false,
            name: (target.name || "").slice(0, 150),
            subtitle: (target.subtitle || "مرتل").slice(0, 120),
            serverUrl: (target.serverUrl || "").slice(0, 600),
            photoUrl: "",
            photoBase64: "",
            photoCleared: true,
            isDeleted: true,
            updatedAt: serverTimestamp()
          });
          setStatus(`تم إخفاء «${target.name}» من التطبيق أوتوماتيكياً`, "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّر إخفاء الشيخ.", "err");
        }
      });
    });

    body.querySelectorAll("[data-restore-sheikh]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const entryId = btn.dataset.restoreSheikh;
        const target = allMerged.find((s) => s.entryId === entryId);
        if (!target) return;
        try {
          await deleteDoc(doc(db, "sheikh_cloud_entries", sanitizeDocId(target.docId)));
          setStatus(`تمت استعادة «${target.originalName}» داخل التطبيق`, "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّرت استعادة الشيخ.", "err");
        }
      });
    });

    body.querySelectorAll("[data-del-sheikh]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.delSheikh;
        if (!window.confirm("هل تريد حذف هذا الشيخ المضاف نهائياً من التطبيق؟")) return;
        try {
          await deleteDoc(doc(db, "sheikh_cloud_entries", id));
          setStatus("تم حذف الشيخ من التطبيق", "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّر حذف الشيخ.", "err");
        }
      });
    });
  }

  function renderRamadan(body) {
    const visible = ramadanCfg.bannerEnabled !== false;
    body.innerHTML = `
      <div class="adm-stack">
        <div class="adm-ramadan-preview">
          <div>
            <strong>معاينة حالة إمساكية رمضان 2027 الحالية</strong>
            <p>${esc(ramadanCfg.announcementText || DEFAULT_RAMADAN.announcementText)}</p>
          </div>
          <span class="adm-pill ${visible ? "ok" : "muted"}">
            ${visible ? "ظاهرة للتطبيق والموقع" : "مخفية عن الجميع"}
          </span>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>التحكم المباشر في الشريط والتواريخ</h3>
              <p>أي تعديل أو إخفاء يُطبّق فوراً على التطبيق وعلى قسم الإمساكية في الموقع</p>
            </div>
          </div>

          <div class="adm-switch-row" style="margin-bottom:20px;">
            <div>
              <strong>تفعيل وإظهار إمساكية رمضان 2027 (التطبيق والموقع)</strong>
              <span>عند إيقافه تُغلق الإمساكية ويختفي شريطها في التطبيق والموقع أوتوماتيكياً فوراً</span>
            </div>
            <label class="adm-toggle" aria-label="إظهار أو إخفاء شريط رمضان">
              <input type="checkbox" id="admWebRamBanner" ${visible ? "checked" : ""} />
              <span class="adm-toggle-slider"></span>
            </label>
          </div>

          <div class="adm-form-grid cols-3">
            <div class="adm-field">
              <label for="admWebRamStart">أول يوم رمضان 2027</label>
              <input id="admWebRamStart" type="date" class="adm-input" value="${esc(ramadanCfg.ramadanStartDate)}" />
            </div>
            <div class="adm-field">
              <label for="admWebEidFitr">تاريخ عيد الفطر 2027</label>
              <input id="admWebEidFitr" type="date" class="adm-input" value="${esc(ramadanCfg.eidAlFitrDate)}" />
            </div>
            <div class="adm-field">
              <label for="admWebEidAdha">تاريخ عيد الأضحى 2027</label>
              <input id="admWebEidAdha" type="date" class="adm-input" value="${esc(ramadanCfg.eidAlAdhaDate)}" />
            </div>
            <div class="adm-field">
              <label for="admWebRamDays">عدد أيام الشهر</label>
              <select id="admWebRamDays" class="adm-select">
                <option value="30" ${Number(ramadanCfg.ramadanDaysCount) === 30 ? "selected" : ""}>30 يوماً</option>
                <option value="29" ${Number(ramadanCfg.ramadanDaysCount) === 29 ? "selected" : ""}>29 يوماً</option>
              </select>
            </div>
            <div class="adm-field">
              <label for="admWebImsak">فارق الإمساك قبل الفجر (5–25 د)</label>
              <input id="admWebImsak" type="number" min="5" max="25" class="adm-input" value="${esc(ramadanCfg.imsakMinutesBeforeFajr)}" />
            </div>
            <div class="adm-field">
              <label for="admWebDayOffset">تعديل رؤية الهلال (-3 إلى +3)</label>
              <input id="admWebDayOffset" type="number" min="-3" max="3" class="adm-input" value="${esc(ramadanCfg.dayOffset)}" />
            </div>
            <div class="adm-field">
              <label for="admWebSimDay">معاينة يوم محدد (0 = تلقائي)</label>
              <input id="admWebSimDay" type="number" min="0" max="30" class="adm-input" value="${esc(ramadanCfg.simulatedRamadanDay)}" />
            </div>
            <div class="adm-field full">
              <label for="admWebRamMsg">رسالة الترحيب / إعلان الأدمن (حتى 300 حرف)</label>
              <textarea id="admWebRamMsg" class="adm-textarea" maxlength="300">${esc(ramadanCfg.announcementText)}</textarea>
            </div>
          </div>

          <div class="adm-card-actions">
            <button type="button" class="p-btn gold" id="admWebRamSaveBtn">حفظ ونشر لجميع المستخدمين</button>
            <button type="button" class="p-btn ghost" id="admWebRamResetBtn">استعادة التواريخ الافتراضية</button>
          </div>
        </div>
      </div>
    `;

    const buildPayload = () => ({
      bannerEnabled: Boolean(body.querySelector("#admWebRamBanner").checked),
      ramadanStartDate: body.querySelector("#admWebRamStart").value || DEFAULT_RAMADAN.ramadanStartDate,
      eidAlFitrDate: body.querySelector("#admWebEidFitr").value || DEFAULT_RAMADAN.eidAlFitrDate,
      eidAlAdhaDate: body.querySelector("#admWebEidAdha").value || DEFAULT_RAMADAN.eidAlAdhaDate,
      ramadanDaysCount: Number(body.querySelector("#admWebRamDays").value) === 29 ? 29 : 30,
      imsakMinutesBeforeFajr: Math.max(5, Math.min(25, Number(body.querySelector("#admWebImsak").value) || 10)),
      dayOffset: Math.max(-3, Math.min(3, Number(body.querySelector("#admWebDayOffset").value) || 0)),
      simulatedRamadanDay: Math.max(0, Math.min(30, Number(body.querySelector("#admWebSimDay").value) || 0)),
      announcementText: (body.querySelector("#admWebRamMsg").value || "").trim().slice(0, 300),
      updatedAt: serverTimestamp()
    });

    const saveRam = async (payload, okMsg) => {
      try {
        await setDoc(doc(db, "app_config", "ramadan_2027"), payload);
        ramadanCfg = { ...ramadanCfg, ...payload };
        if (typeof window.__applyCloudRamadanToWebsite === "function") {
          window.__applyCloudRamadanToWebsite(ramadanCfg);
        }
        setStatus(okMsg, "ok");
      } catch (err) {
        console.error(err);
        setStatus("تعذّر نشر إعدادات رمضان.", "err");
      }
    };

    body.querySelector("#admWebRamBanner").addEventListener("change", (e) => {
      const enabled = Boolean(e.target.checked);
      saveRam(
        buildPayload(),
        enabled ? "تم إظهار شريط رمضان 2027 للجميع" : "تم إخفاء شريط رمضان 2027 عن الجميع"
      );
    });
    body.querySelector("#admWebRamSaveBtn").addEventListener("click", () => {
      saveRam(buildPayload(), "تم حفظ ونشر إعدادات رمضان 2027 بنجاح");
    });
    body.querySelector("#admWebRamResetBtn").addEventListener("click", () => {
      saveRam({ ...DEFAULT_RAMADAN, updatedAt: serverTimestamp() }, "تم استعادة التواريخ الفلكية الافتراضية");
    });
  }

  function renderUpdates(body) {
    const sizeMb = ((Number(appUpdate.fileSizeBytes) || 26214400) / (1024 * 1024)).toFixed(1);
    const changelogStr = Array.isArray(appUpdate.changelog) ? appUpdate.changelog.join("\n") : "";

    body.innerHTML = `
      <div class="adm-stack">
        <div class="adm-card" style="padding:16px 20px;">
          <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px;">
            <div>
              <strong style="color:#fff; font-size:0.96rem;">الإصدار المنشور حالياً للمستخدمين: ${esc(appUpdate.versionName || "v2.0.2")} (كود ${esc(appUpdate.versionCode || 202)})</strong>
              <div style="color:#8ea99f; font-size:0.8rem; margin-top:2px;">تاريخ الإصدار: ${esc(appUpdate.releaseDate || "—")} • الحجم: ${esc(sizeMb)} MB</div>
            </div>
            <span class="adm-pill ${appUpdate.isUpdateActive ? "ok" : "muted"}">
              ${appUpdate.isUpdateActive ? "نشط ومفعّل للجميع" : "متوقف حالياً"}
            </span>
          </div>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>إدارة نشر التحديثات المباشرة</h3>
              <p>انشر تحديثاً جديداً ليصل إشعاره تلقائياً إلى أجهزة المستخدمين</p>
            </div>
          </div>

          <div class="adm-form-grid">
            <div class="adm-field full">
              <label for="admUpdTitle">عنوان التحديث</label>
              <input id="admUpdTitle" class="adm-input" value="${esc(appUpdate.title || "")}" maxlength="160" />
            </div>
            <div class="adm-field">
              <label for="admUpdVerName">اسم الإصدار (مثال: v2.1.0)</label>
              <input id="admUpdVerName" class="adm-input" dir="ltr" value="${esc(appUpdate.versionName || "v2.0.2")}" maxlength="40" />
            </div>
            <div class="adm-field">
              <label for="admUpdVerCode">رقم الكود (مثال: 210)</label>
              <input id="admUpdVerCode" type="number" min="1" class="adm-input" value="${esc(appUpdate.versionCode || 202)}" />
            </div>
            <div class="adm-field">
              <label for="admUpdDate">تاريخ الإصدار</label>
              <input id="admUpdDate" type="date" class="adm-input" value="${esc(appUpdate.releaseDate || new Date().toISOString().slice(0, 10))}" />
            </div>
            <div class="adm-field">
              <label for="admUpdSize">حجم الملف (MB)</label>
              <input id="admUpdSize" type="number" step="0.1" min="0" class="adm-input" value="${esc(sizeMb)}" />
            </div>
            <div class="adm-field full">
              <label for="admUpdApkUrl">رابط تحميل APK المباشر</label>
              <input id="admUpdApkUrl" type="url" dir="ltr" class="adm-input" value="${esc(appUpdate.apkUrl || "")}" maxlength="1000" />
            </div>
            <div class="adm-field full">
              <label for="admUpdLog">مميزات التحديث (سطر لكل ميزة)</label>
              <textarea id="admUpdLog" class="adm-textarea" style="min-height:130px;">${esc(changelogStr)}</textarea>
            </div>
          </div>

          <div class="adm-switch-row" style="margin-top:16px;">
            <div>
              <strong>تحديث إجباري</strong>
              <span>يلزم المستخدم بالتحديث قبل متابعة استخدام التطبيق</span>
            </div>
            <label class="adm-toggle" aria-label="تحديث إجباري">
              <input type="checkbox" id="admUpdMandatory" ${appUpdate.isMandatory ? "checked" : ""} />
              <span class="adm-toggle-slider"></span>
            </label>
          </div>

          <div class="adm-card-actions">
            <button type="button" class="p-btn gold" id="admUpdPublishBtn">نشر وتفعيل التحديث للجميع</button>
            <button type="button" class="p-btn ghost" id="admUpdFillLatestBtn">تعبئة بيانات ${LATEST_RELEASE.versionName} تلقائياً</button>
            <button type="button" class="p-btn danger" id="admUpdWithdrawBtn">سحب وإيقاف التحديث الحالي</button>
          </div>
        </div>
      </div>
    `;

    const writeUpdate = async (active, msg) => {
      const mb = parseFloat(body.querySelector("#admUpdSize").value) || 25;
      const lines = body.querySelector("#admUpdLog").value.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 50);
      const payload = {
        versionName: (body.querySelector("#admUpdVerName").value || "v2.0.2").trim().slice(0, 40),
        versionCode: Math.max(1, parseInt(body.querySelector("#admUpdVerCode").value, 10) || 202),
        releaseDate: body.querySelector("#admUpdDate").value || new Date().toISOString().slice(0, 10),
        apkUrl: (body.querySelector("#admUpdApkUrl").value || "").trim().slice(0, 1000),
        fileSizeBytes: Math.round(mb * 1024 * 1024),
        changelog: lines,
        isMandatory: Boolean(body.querySelector("#admUpdMandatory").checked),
        title: (body.querySelector("#admUpdTitle").value || "تحديث جديد").trim().slice(0, 160),
        isUpdateActive: active,
        updatedAt: serverTimestamp()
      };
      try {
        await setDoc(doc(db, "app_config", "app_update"), payload);
        appUpdate = { ...appUpdate, ...payload };
        setStatus(msg, "ok");
        renderTabBody();
      } catch (err) {
        console.error(err);
        setStatus("تعذّر حفظ بيانات التحديث.", "err");
      }
    };

    body.querySelector("#admUpdFillLatestBtn").addEventListener("click", () => {
      body.querySelector("#admUpdTitle").value = LATEST_RELEASE.title;
      body.querySelector("#admUpdVerName").value = LATEST_RELEASE.versionName;
      body.querySelector("#admUpdVerCode").value = String(LATEST_RELEASE.versionCode);
      body.querySelector("#admUpdDate").value = new Date().toISOString().slice(0, 10);
      body.querySelector("#admUpdLog").value = LATEST_RELEASE.changelog.join("\n");
      setStatus(`تمت تعبئة بيانات ${LATEST_RELEASE.versionName} — اضغط «نشر وتفعيل التحديث للجميع» لحفظه`, "ok");
    });

    body.querySelector("#admUpdPublishBtn").addEventListener("click", () => {
      writeUpdate(true, "تم نشر التحديث لجميع المستخدمين");
    });
    body.querySelector("#admUpdWithdrawBtn").addEventListener("click", () => {
      writeUpdate(false, "تم سحب وإيقاف التحديث الحالي");
    });
  }

  function renderBroadcasts(body) {
    const nCfg = { ...DEFAULT_NOTIFICATIONS_CFG, ...notificationsCfg };
    const hourLabel = (h) => `${h > 12 ? h - 12 : h}:00 م`;
    body.innerHTML = `
      <div class="adm-stack">
        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>التحكم في نظام الإشعارات والتنبيهات التلقائية</h3>
              <p>تُطبَّق التعديلات فوراً لجميع مستخدمي التطبيق</p>
            </div>
            <span class="adm-pill ${nCfg.fajrBeforeSunriseEnabled ? "ok" : "muted"}">
              ${nCfg.fajrBeforeSunriseEnabled ? `الفجر قبل الشروق بـ ${nCfg.fajrBeforeSunriseMinutes} د` : "تنبيه الفجر متوقف"}
            </span>
          </div>

          <div class="adm-switch-row" style="margin-bottom:14px;">
            <div>
              <strong>إشعار «هل صليت الفجر؟» قبل الشروق</strong>
              <span>يعمل قبل الشروق بـ ${Number(nCfg.fajrBeforeSunriseMinutes) || 30} دقيقة بدلاً من قبل الظهر</span>
            </div>
            <label class="adm-toggle" aria-label="إشعار هل صليت الفجر قبل الشروق">
              <input type="checkbox" id="admNotifFajrEnabled" ${nCfg.fajrBeforeSunriseEnabled ? "checked" : ""} />
              <span class="adm-toggle-slider"></span>
            </label>
          </div>

          <div class="adm-form-grid">
            <div class="adm-field">
              <label for="admNotifFajrMins">قبل الشروق بـ (دقائق 5–90)</label>
              <input id="admNotifFajrMins" type="number" min="5" max="90" class="adm-input" value="${Number(nCfg.fajrBeforeSunriseMinutes) || 30}" />
            </div>
            <div class="adm-field">
              <label for="admNotifPreAdhanMins">تنبيه اقتراب الأذان (0 لإيقافه)</label>
              <input id="admNotifPreAdhanMins" type="number" min="0" max="60" class="adm-input" value="${Number(nCfg.preAdhanReminderMinutes ?? 16)}" />
            </div>
            <div class="adm-field full">
              <label for="admNotifFajrTitle">عنوان إشعار الفجر</label>
              <input id="admNotifFajrTitle" class="adm-input" value="${esc(nCfg.fajrCheckTitle)}" maxlength="120" />
            </div>
            <div class="adm-field full">
              <label for="admNotifFajrBody">نص الرسالة (استخدم {mins} لإظهار عدد الدقائق تلقائياً)</label>
              <textarea id="admNotifFajrBody" class="adm-textarea" maxlength="300">${esc(nCfg.fajrCheckBody)}</textarea>
            </div>
          </div>

          <div class="adm-chips" style="margin-top:10px;">
            ${[15, 20, 30, 45, 60].map((m) => `
              <button type="button" class="adm-chip" data-fajr-preset="${m}">${m === 30 ? "30 د (نصف ساعة)" : `${m} د`}</button>
            `).join("")}
          </div>

          <div class="adm-two-col" style="margin-top:14px;">
            <div>
              <div class="adm-switch-row">
                <div>
                  <strong>سؤال «هل صليت الصلاة السابقة؟»</strong>
                  <span>للظهر والعصر والمغرب والعشاء (بدون الفجر قبل الظهر)</span>
                </div>
                <label class="adm-toggle">
                  <input type="checkbox" id="admNotifPrevCheck" ${nCfg.preAdhanPrevCheckEnabled ? "checked" : ""} />
                  <span class="adm-toggle-slider"></span>
                </label>
              </div>
              <div class="adm-switch-row">
                <div>
                  <strong>تنبيه الإقامة بعد الأذان</strong>
                  <span>بعد 15 دقيقة من كل أذان</span>
                </div>
                <label class="adm-toggle">
                  <input type="checkbox" id="admNotifIqama" ${nCfg.iqamaAlertEnabled ? "checked" : ""} />
                  <span class="adm-toggle-slider"></span>
                </label>
              </div>
              <div class="adm-switch-row">
                <div>
                  <strong>تذكير صلاة العشاء الليلي</strong>
                  <span>تذكير يومي الساعة ${hourLabel(Number(nCfg.nightlyIshaHour) || 22)}</span>
                </div>
                <label class="adm-toggle">
                  <input type="checkbox" id="admNotifIsha" ${nCfg.nightlyIshaEnabled ? "checked" : ""} />
                  <span class="adm-toggle-slider"></span>
                </label>
              </div>
              <div class="adm-field" style="margin-top:8px;">
                <label for="admNotifIshaHour">ساعة تذكير العشاء</label>
                <select id="admNotifIshaHour" class="adm-input">
                  ${[19, 20, 21, 22, 23].map((h) => `
                    <option value="${h}" ${Number(nCfg.nightlyIshaHour) === h ? "selected" : ""}>${hourLabel(h)}</option>
                  `).join("")}
                </select>
              </div>
            </div>

            <div>
              <div class="adm-switch-row">
                <div>
                  <strong>تذكير سورة الكهف (الجمعة)</strong>
                  <span>تنبيه أسبوعي يوم الجمعة</span>
                </div>
                <label class="adm-toggle">
                  <input type="checkbox" id="admNotifKahf" ${nCfg.fridayKahfEnabled ? "checked" : ""} />
                  <span class="adm-toggle-slider"></span>
                </label>
              </div>
              <div class="adm-switch-row">
                <div>
                  <strong>تذكير الصلاة على النبي ﷺ</strong>
                  <span>إشعارات دورية يومية</span>
                </div>
                <label class="adm-toggle">
                  <input type="checkbox" id="admNotifSalawat" ${nCfg.salawatEnabled ? "checked" : ""} />
                  <span class="adm-toggle-slider"></span>
                </label>
              </div>
              <div class="adm-switch-row">
                <div>
                  <strong>تذكير قيام الليل</strong>
                  <span>قبل الفجر أو في الثلث الأخير من الليل</span>
                </div>
                <label class="adm-toggle">
                  <input type="checkbox" id="admNotifQiyam" ${nCfg.qiyamEnabled ? "checked" : ""} />
                  <span class="adm-toggle-slider"></span>
                </label>
              </div>
              <div class="adm-switch-row">
                <div>
                  <strong>تنبيه «الصلاة خير من النوم»</strong>
                  <span>بعد أذان الفجر بـ 10 دقائق</span>
                </div>
                <label class="adm-toggle">
                  <input type="checkbox" id="admNotifFajrPost" ${nCfg.fajrPostPrayerEnabled ? "checked" : ""} />
                  <span class="adm-toggle-slider"></span>
                </label>
              </div>
            </div>
          </div>

          <div class="adm-card-actions">
            <button type="button" class="p-btn gold" id="admNotifSaveBtn">حفظ ونشر لجميع المستخدمين</button>
            <button type="button" class="p-btn ghost" id="admNotifResetBtn">استعادة الافتراضي</button>
          </div>
        </div>

        <div class="adm-two-col">
          <div class="adm-card">
            <div class="adm-card-head">
              <div>
                <h3>إرسال إشعار إسلامي عام</h3>
                <p>يصل لجميع الهواتف حتى عند إغلاق التطبيق — ينزلق من اليمين بلوجو واسم التطبيق</p>
              </div>
            </div>
            <div class="adm-chips">
              <button type="button" class="adm-chip" data-tpl="congrats">تهنئة مباركة</button>
              <button type="button" class="adm-chip" data-tpl="kahf">سورة الكهف</button>
              <button type="button" class="adm-chip" data-tpl="azkar">أذكار المساء</button>
              <button type="button" class="adm-chip" data-tpl="ramadan">تهنئة رمضان</button>
            </div>
            <div class="adm-form-grid">
              <div class="adm-field full">
                <label for="admBrTitle">عنوان الإشعار</label>
                <input id="admBrTitle" class="adm-input" value="تنبيه من دار الأرقم" maxlength="120" />
              </div>
              <div class="adm-field full">
                <label for="admBrMsg">نص الرسالة</label>
                <textarea id="admBrMsg" class="adm-textarea" maxlength="600" placeholder="اكتب رسالتك أو تهنئتك الإسلامية هنا..."></textarea>
              </div>
            </div>
            <div class="adm-br-img-box">
              <div class="adm-br-img-top">
                <div>
                  <strong>صورة تهنئة أو إشعار (اختياري)</strong>
                  <small>اختر صورة من جهازك (تُضغط تلقائياً) أو الصق رابط HTTPS مباشر</small>
                </div>
                <label class="p-btn ghost sm" style="cursor:pointer;">
                  اختيار صورة
                  <input id="admBrImgFile" type="file" accept="image/*" hidden />
                </label>
              </div>
              <input id="admBrImgUrl" type="url" class="adm-input" placeholder="https://example.com/greeting.jpg" maxlength="1000" />
              <div id="admBrImgPreviewWrap" class="adm-br-img-preview-wrap" hidden>
                <img id="admBrImgPreview" alt="معاينة الصورة" />
                <button type="button" id="admBrImgRemove" class="adm-br-img-remove" aria-label="حذف الصورة">×</button>
              </div>
            </div>
            <div class="adm-duration-box">
              <div class="adm-duration-top">
                <div>
                  <strong>مدة ظهور الإشعار الجانبي على الهاتف</strong>
                  <small>ينزلق من اليمين ثم يختفي تلقائياً بعد انتهاء الوقت المحدد (3 إلى 60 ثانية)</small>
                </div>
                <div class="adm-duration-input-wrap">
                  <input id="admBrDuration" type="number" class="adm-input" min="3" max="60" value="${Number(localStorage.getItem("da_br_duration_sec")) || 10}" />
                  <span>ثانية</span>
                </div>
              </div>
              <div class="adm-duration-chips">
                ${[5, 10, 15, 20, 30].map((s) => `<button type="button" class="adm-chip${(Number(localStorage.getItem("da_br_duration_sec")) || 10) === s ? " active" : ""}" data-dur-preset="${s}">${s} ثوانٍ</button>`).join("")}
              </div>
            </div>
            <div class="adm-card-actions">
              <button type="button" class="p-btn ghost" id="admBrPreviewBtn">معاينة الإشعار الجانبي</button>
              <button type="button" class="p-btn gold" id="admBrSendBtn">إرسال لجميع الأجهزة</button>
            </div>
          </div>

          <div class="adm-card">
            <div class="adm-card-head">
              <div>
                <h3>حملة طلب تقييم التطبيق</h3>
                <p>تظهر التقييمات المرسلة فوراً في الموقع الرسمي</p>
              </div>
              <span class="adm-pill ${ratingPrompt.enabled ? "ok" : "muted"}">
                ${ratingPrompt.enabled ? "مُفعّلة" : "متوقفة"}
              </span>
            </div>
            <div class="adm-form-grid">
              <div class="adm-field full">
                <label for="admRateTitle">عنوان نافذة التقييم</label>
                <input id="admRateTitle" class="adm-input" value="${esc(ratingPrompt.title)}" maxlength="120" />
              </div>
              <div class="adm-field full">
                <label for="admRateMsg">نص الدعوة للتقييم</label>
                <textarea id="admRateMsg" class="adm-textarea" maxlength="500">${esc(ratingPrompt.message)}</textarea>
              </div>
            </div>
            <div class="adm-switch-row" style="margin-top:14px;">
              <div>
                <strong>تخطي من قيّم مسبقاً</strong>
                <span>إظهار الرسالة فقط لمن لم يرسل تقييمه بعد</span>
              </div>
              <label class="adm-toggle" aria-label="تخطي من قيّم مسبقاً">
                <input type="checkbox" id="admRateSkip" ${ratingPrompt.skipAlreadyRated !== false ? "checked" : ""} />
                <span class="adm-toggle-slider"></span>
              </label>
            </div>
            <div class="adm-card-actions">
              <button type="button" class="p-btn gold" id="admRateLaunchBtn">إطلاق الحملة</button>
              <button type="button" class="p-btn danger" id="admRateStopBtn">إيقاف الحملة</button>
            </div>
          </div>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>سجل الإشعارات الأخيرة (${broadcasts.length})</h3>
              <p>يمكنك حذف أي إشعار من السجل في أي وقت</p>
            </div>
          </div>
          ${broadcasts.length ? `
            <div class="adm-list">
              ${broadcasts.map((b) => {
                const rawImg = (b.imageBase64 || b.imageUrl || "").trim();
                const safeImg = (rawImg.startsWith("https://") || /^data:image\/(jpeg|png|webp);base64,/i.test(rawImg)) ? rawImg : "";
                return `
                <div class="adm-list-row">
                  <div class="adm-list-row-main">
                    <strong>${esc(b.title)}<span class="adm-br-dur-badge">${Number(b.displayDurationSeconds) >= 3 ? Number(b.displayDurationSeconds) : 10} ث</span></strong>
                    ${safeImg ? `<img class="adm-br-hist-thumb" src="${esc(safeImg)}" alt="صورة الإشعار" loading="lazy" />` : ""}
                    <p>${esc(b.message)}</p>
                    <small>${esc(fmtDateAr(b.timestamp))}</small>
                  </div>
                  <button type="button" class="p-btn danger sm" data-del-br="${esc(b.id)}">حذف</button>
                </div>`;
              }).join("")}
            </div>
          ` : `<div class="adm-empty">لا توجد إشعارات مرسلة مؤخراً.</div>`}
        </div>
      </div>
    `;

    let selectedBrImageBase64 = "";
    const brImgFile = body.querySelector("#admBrImgFile");
    const brImgUrl = body.querySelector("#admBrImgUrl");
    const brImgWrap = body.querySelector("#admBrImgPreviewWrap");
    const brImgPreview = body.querySelector("#admBrImgPreview");
    const brImgRemove = body.querySelector("#admBrImgRemove");

    const getSafeBrImage = (raw) => {
      const s = String(raw || "").trim();
      if (s.startsWith("https://")) return s;
      if (/^data:image\/(jpeg|png|webp);base64,/i.test(s)) return s;
      return "";
    };

    const syncBrImagePreview = () => {
      const src = getSafeBrImage(selectedBrImageBase64 || brImgUrl?.value || "");
      if (src) {
        brImgPreview.src = src;
        brImgWrap.hidden = false;
      } else {
        brImgPreview.removeAttribute("src");
        brImgWrap.hidden = true;
      }
    };

    const compressFileToJpegBase64 = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("تعذّرت قراءة ملف الصورة"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("ملف الصورة غير صالح"));
        img.onload = () => {
          const maxDim = 720;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * ratio));
            h = Math.max(1, Math.round(h * ratio));
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          let quality = 0.82;
          let out = canvas.toDataURL("image/jpeg", quality);
          while (out.length > 240000 && quality > 0.3) {
            quality -= 0.1;
            out = canvas.toDataURL("image/jpeg", quality);
          }
          if (out.length > 240000) {
            const smW = Math.max(1, Math.round(w * 0.65));
            const smH = Math.max(1, Math.round(h * 0.65));
            canvas.width = smW;
            canvas.height = smH;
            canvas.getContext("2d").drawImage(img, 0, 0, smW, smH);
            out = canvas.toDataURL("image/jpeg", 0.58);
          }
          if (out.length > 240000) {
            reject(new Error("حجم الصورة كبير جداً بعد الضغط، اختر صورة أصغر."));
          } else {
            resolve(out);
          }
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });

    if (brImgFile) {
      brImgFile.addEventListener("change", async () => {
        const file = brImgFile.files?.[0];
        if (!file) return;
        try {
          selectedBrImageBase64 = await compressFileToJpegBase64(file);
          if (brImgUrl) brImgUrl.value = "";
          syncBrImagePreview();
          setStatus("تم تجهيز الصورة للإرسال بنجاح", "ok");
        } catch (err) {
          setStatus(err.message || "تعذّر تجهيز الصورة", "err");
        } finally {
          brImgFile.value = "";
        }
      });
    }
    if (brImgUrl) {
      brImgUrl.addEventListener("input", () => {
        if (brImgUrl.value.trim()) selectedBrImageBase64 = "";
        syncBrImagePreview();
      });
    }
    if (brImgRemove) {
      brImgRemove.addEventListener("click", () => {
        selectedBrImageBase64 = "";
        if (brImgUrl) brImgUrl.value = "";
        syncBrImagePreview();
      });
    }

    const readBrDuration = () => {
      const raw = Number(body.querySelector("#admBrDuration")?.value);
      if (!Number.isFinite(raw)) return 10;
      return Math.min(60, Math.max(3, Math.round(raw)));
    };

    const syncDurChips = (sec) => {
      body.querySelectorAll("[data-dur-preset]").forEach((chip) => {
        chip.classList.toggle("active", Number(chip.dataset.durPreset) === sec);
      });
      try { localStorage.setItem("da_br_duration_sec", String(sec)); } catch (_) {}
    };

    const showIslamicPreviewToast = (title, message, sec, imgSrc = "") => {
      document.querySelectorAll(".islamic-side-toast").forEach((el) => el.remove());
      const safeImg = getSafeBrImage(imgSrc);
      const toast = document.createElement("div");
      toast.className = "islamic-side-toast";
      toast.setAttribute("role", "status");
      toast.innerHTML = `
        <div class="islamic-side-toast-inner">
          <div class="islamic-side-toast-head">
            <img class="islamic-side-toast-logo" src="assets/logo.png" alt="دار الأرقم" onerror="this.style.visibility='hidden'" />
            <div class="islamic-side-toast-meta">
              <div class="islamic-side-toast-brand">
                <strong>دار الأرقم</strong>
                <span class="islamic-side-toast-pill">إشعار إسلامي</span>
              </div>
              <div class="islamic-side-toast-title">${esc(title)}</div>
            </div>
            <button type="button" class="islamic-side-toast-close" aria-label="إغلاق">×</button>
          </div>
          ${safeImg ? `<img class="islamic-side-toast-img" src="${esc(safeImg)}" alt="صورة الإشعار" />` : ""}
          <p class="islamic-side-toast-body">${esc(message)}</p>
          <div class="islamic-side-toast-foot">
            <span>معاينة حية من اليمين</span>
            <span class="islamic-side-toast-timer">${sec} ث</span>
          </div>
          <div class="islamic-side-toast-bar"><span></span></div>
        </div>
      `;
      document.body.appendChild(toast);

      let closed = false;
      let countdownId = null;
      let dismissId = null;
      const closeToast = () => {
        if (closed) return;
        closed = true;
        clearInterval(countdownId);
        clearTimeout(dismissId);
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 420);
      };
      toast.querySelector(".islamic-side-toast-close").addEventListener("click", closeToast);

      requestAnimationFrame(() => {
        toast.classList.add("show");
        const bar = toast.querySelector(".islamic-side-toast-bar > span");
        if (bar) {
          bar.style.transition = `transform ${sec}s linear`;
          requestAnimationFrame(() => { bar.style.transform = "scaleX(0)"; });
        }
      });

      const timerEl = toast.querySelector(".islamic-side-toast-timer");
      const endAt = Date.now() + sec * 1000;
      countdownId = setInterval(() => {
        const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        if (timerEl) timerEl.textContent = `${left} ث`;
        if (left <= 0) clearInterval(countdownId);
      }, 250);
      dismissId = setTimeout(closeToast, sec * 1000);
    };

    const durInput = body.querySelector("#admBrDuration");
    if (durInput) {
      durInput.addEventListener("input", () => syncDurChips(readBrDuration()));
    }
    body.querySelectorAll("[data-dur-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sec = Number(btn.dataset.durPreset) || 10;
        if (durInput) durInput.value = String(sec);
        syncDurChips(sec);
      });
    });

    const TPL = {
      congrats: ["تهنئة مباركة من دار الأرقم", "كل عام وأنتم بخير، تقبّل الله منا ومنكم صالح الأعمال وجعل أيامكم عامرة بالخير والبركة."],
      kahf: ["تذكير يوم الجمعة", "لا تنسوا قراءة سورة الكهف والإكثار من الصلاة على النبي ﷺ."],
      azkar: ["حان وقت أذكار المساء", "حصّن نفسك بذكر الله اليوم، افتح قسم الأذكار الآن."],
      ramadan: ["رمضان مبارك", "تقبّل الله منا ومنكم صالح الأعمال — تصفح إمساكية رمضان 2027 داخل التطبيق."]
    };
    body.querySelectorAll("[data-tpl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pair = TPL[btn.dataset.tpl];
        if (!pair) return;
        body.querySelector("#admBrTitle").value = pair[0];
        body.querySelector("#admBrMsg").value = pair[1];
      });
    });

    body.querySelector("#admBrPreviewBtn").addEventListener("click", () => {
      const sec = readBrDuration();
      syncDurChips(sec);
      const title = (body.querySelector("#admBrTitle").value || "تنبيه من دار الأرقم").trim().slice(0, 120);
      const message = (body.querySelector("#admBrMsg").value || `لا تنسَ ذكر الله والصلاة على النبي ﷺ — معاينة الإشعار الجانبي لمدة ${sec} ثانية.`).trim().slice(0, 600);
      const imgSrc = selectedBrImageBase64 || (brImgUrl?.value || "").trim();
      showIslamicPreviewToast(title, message, sec, imgSrc);
    });

    body.querySelector("#admBrSendBtn").addEventListener("click", async () => {
      const title = (body.querySelector("#admBrTitle").value || "تنبيه من دار الأرقم").trim().slice(0, 120);
      const message = (body.querySelector("#admBrMsg").value || "").trim().slice(0, 600);
      const displayDurationSeconds = readBrDuration();
      const rawUrl = (brImgUrl?.value || "").trim().slice(0, 1000);
      const cleanUrl = rawUrl.startsWith("https://") ? rawUrl : "";
      const cleanBase64 = selectedBrImageBase64.trim();
      syncDurChips(displayDurationSeconds);
      if (!message) {
        setStatus("يرجى كتابة نص الإشعار أولاً.", "warn");
        return;
      }
      if (cleanBase64.length > 250000) {
        setStatus("حجم الصورة كبير جداً، اختر صورة أصغر.", "err");
        return;
      }
      const id = "broadcast_" + Date.now();
      const payload = {
        id,
        title,
        message,
        timestamp: Date.now(),
        sender: "Admin",
        targetTopic: "all_users",
        displayDurationSeconds,
        style: "islamic",
        updatedAt: serverTimestamp()
      };
      if (cleanUrl) payload.imageUrl = cleanUrl;
      if (cleanBase64) payload.imageBase64 = cleanBase64;
      try {
        await setDoc(doc(db, "cloud_broadcasts", id), payload);
        showIslamicPreviewToast(title, message, displayDurationSeconds, cleanBase64 || cleanUrl);
        body.querySelector("#admBrMsg").value = "";
        selectedBrImageBase64 = "";
        if (brImgUrl) brImgUrl.value = "";
        syncBrImagePreview();
        const withImg = (cleanBase64 || cleanUrl) ? " مع الصورة" : "";
        setStatus(`تم إرسال الإشعار${withImg} لجميع الأجهزة (مدة الظهور: ${displayDurationSeconds} ث)`, "ok");
      } catch (err) {
        console.error(err);
        setStatus("تعذّر إرسال الإشعار.", "err");
      }
    });

    body.querySelectorAll("[data-del-br]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await deleteDoc(doc(db, "cloud_broadcasts", btn.dataset.delBr));
          setStatus("تم حذف الإشعار", "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّر حذف الإشعار.", "err");
        }
      });
    });

    const saveRate = async (enabled, msg) => {
      const payload = {
        enabled,
        campaignId: (enabled ? "camp_" : "stopped_") + Date.now(),
        title: (body.querySelector("#admRateTitle").value || "ما رأيك في تطبيق دار الأرقم؟").trim().slice(0, 120),
        message: (body.querySelector("#admRateMsg").value || "يسعدنا تقييمك للتطبيق.").trim().slice(0, 500),
        skipAlreadyRated: Boolean(body.querySelector("#admRateSkip").checked),
        updatedAt: serverTimestamp()
      };
      try {
        await setDoc(doc(db, "app_config", "rating_prompt"), payload);
        ratingPrompt = { ...ratingPrompt, ...payload };
        setStatus(msg, "ok");
      } catch (err) {
        console.error(err);
        setStatus("تعذّر تحديث حملة التقييم.", "err");
      }
    };
    body.querySelector("#admRateLaunchBtn").addEventListener("click", () => {
      saveRate(true, "تم إطلاق حملة التقييم لجميع المستخدمين");
    });
    body.querySelector("#admRateStopBtn").addEventListener("click", () => {
      saveRate(false, "تم إيقاف حملة التقييم");
    });

    body.querySelectorAll("[data-fajr-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = body.querySelector("#admNotifFajrMins");
        if (input) input.value = btn.dataset.fajrPreset;
      });
    });

    const clampNum = (val, min, max, fallback) => {
      const n = Number(val);
      if (!Number.isFinite(n)) return fallback;
      return Math.min(max, Math.max(min, Math.round(n)));
    };

    const saveNotifCfg = async (payload, okMsg) => {
      try {
        await setDoc(doc(db, "app_config", "notifications_config"), {
          ...payload,
          updatedAt: serverTimestamp()
        });
        notificationsCfg = { ...DEFAULT_NOTIFICATIONS_CFG, ...payload };
        setStatus(okMsg, "ok");
      } catch (err) {
        console.error(err);
        setStatus("تعذّر حفظ إعدادات الإشعارات.", "err");
      }
    };

    body.querySelector("#admNotifSaveBtn").addEventListener("click", () => {
      const fajrTitle = (body.querySelector("#admNotifFajrTitle").value || DEFAULT_NOTIFICATIONS_CFG.fajrCheckTitle).trim().slice(0, 120);
      const fajrBody = (body.querySelector("#admNotifFajrBody").value || "").trim().slice(0, 300);
      saveNotifCfg({
        fajrBeforeSunriseEnabled: Boolean(body.querySelector("#admNotifFajrEnabled").checked),
        fajrBeforeSunriseMinutes: clampNum(body.querySelector("#admNotifFajrMins").value, 5, 90, 30),
        fajrCheckTitle: fajrTitle || DEFAULT_NOTIFICATIONS_CFG.fajrCheckTitle,
        fajrCheckBody: fajrBody,
        preAdhanPrevCheckEnabled: Boolean(body.querySelector("#admNotifPrevCheck").checked),
        preAdhanReminderMinutes: clampNum(body.querySelector("#admNotifPreAdhanMins").value, 0, 60, 16),
        iqamaAlertEnabled: Boolean(body.querySelector("#admNotifIqama").checked),
        nightlyIshaEnabled: Boolean(body.querySelector("#admNotifIsha").checked),
        nightlyIshaHour: clampNum(body.querySelector("#admNotifIshaHour").value, 19, 23, 22),
        fridayKahfEnabled: Boolean(body.querySelector("#admNotifKahf").checked),
        salawatEnabled: Boolean(body.querySelector("#admNotifSalawat").checked),
        qiyamEnabled: Boolean(body.querySelector("#admNotifQiyam").checked),
        fajrPostPrayerEnabled: Boolean(body.querySelector("#admNotifFajrPost").checked)
      }, "تم حفظ إعدادات الإشعارات وتطبيقها لجميع المستخدمين");
    });

    body.querySelector("#admNotifResetBtn").addEventListener("click", () => {
      saveNotifCfg({ ...DEFAULT_NOTIFICATIONS_CFG }, "تمت استعادة الإعدادات الافتراضية للإشعارات");
    });
  }

  function renderAudience(body) {
    const byCountry = new Map();
    const byVersion = new Map();
    for (const item of installs) {
      const key = (item.countryCode || "XX") + "|" + (item.countryName || "غير معروف");
      byCountry.set(key, (byCountry.get(key) || 0) + 1);
      const ver = item.appVersion || "غير محدد";
      byVersion.set(ver, (byVersion.get(ver) || 0) + 1);
    }
    const countryList = [...byCountry.entries()]
      .map(([k, count]) => {
        const [code, name] = k.split("|");
        return { code, name, count };
      })
      .sort((a, b) => b.count - a.count);
    const maxCountry = countryList.length ? countryList[0].count : 1;
    const versionList = [...byVersion.entries()].sort((a, b) => b[1] - a[1]);
    const avgRating = reviews.length
      ? (reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : "—";

    body.innerHTML = `
      <div class="adm-stack">
        <div class="adm-kpi-grid cols-4">
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">الأجهزة النشطة</div>
              <div class="adm-kpi-val">${installs.length}</div>
            </div>
            <div class="adm-kpi-icon emerald">${ICONS.audience}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">عدد الدول</div>
              <div class="adm-kpi-val">${countryList.length}</div>
            </div>
            <div class="adm-kpi-icon">${ICONS.globe}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">عدد التقييمات</div>
              <div class="adm-kpi-val">${reviews.length}</div>
            </div>
            <div class="adm-kpi-icon">${ICONS.star}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">متوسط التقييم</div>
              <div class="adm-kpi-val">${avgRating}</div>
            </div>
            <div class="adm-kpi-icon emerald">${ICONS.star}</div>
          </div>
        </div>

        <div class="adm-two-col">
          <div class="adm-card">
            <div class="adm-card-head">
              <div>
                <h3>توزيع الأجهزة حسب الدولة</h3>
                <p>بيانات إحصائية غير شخصية مرئية للمشرف فقط</p>
              </div>
              <button type="button" class="p-btn sm" id="admAudRefreshBtn">${ICONS.refresh}<span>تحديث</span></button>
            </div>
            ${countryList.length ? `
              <div class="adm-country-list">
                ${countryList.map((c) => `
                  <div class="adm-country-row">
                    <div class="adm-country-name">${esc(flagFromCode(c.code))} ${esc(c.name)}</div>
                    <div class="adm-bar-track"><div class="adm-bar-fill" style="width:${Math.round((c.count / maxCountry) * 100)}%;"></div></div>
                    <div class="adm-country-count">${c.count}</div>
                  </div>
                `).join("")}
              </div>
            ` : `<div class="adm-empty">لا توجد بيانات أجهزة مسجّلة بعد.</div>`}
            ${versionList.length ? `
              <div class="adm-version-badges">
                ${versionList.map(([ver, cnt]) => `<span class="adm-pill gold">${esc(ver)}: ${cnt}</span>`).join("")}
              </div>
            ` : ""}
          </div>

          <div class="adm-card">
            <div class="adm-card-head">
              <div>
                <h3>أحدث تقييمات المستخدمين (${reviews.length})</h3>
                <p>تحكم كامل: حذف، إخفاء/إظهار، والرد الرسمي</p>
              </div>
              <button type="button" class="p-btn ghost sm" id="admAudManageReviewsBtn">إدارة الكل</button>
            </div>
            ${reviews.length ? `
              <div class="adm-list">
                ${reviews.slice(0, 6).map((r) => `
                  <div class="adm-list-row" style="${r.isHidden ? "opacity:0.55;" : ""}">
                    <div class="adm-list-row-main">
                      <strong>${esc(r.reviewerName || "مستخدم")}</strong>
                      <span style="color:#f3d982; margin-right:8px; font-size:0.86rem;">${"★".repeat(Math.max(1, Math.min(5, Number(r.rating || 5))))}</span>
                      ${r.isHidden ? `<span class="adm-pill muted" style="margin-right:6px;">مخفي</span>` : ""}
                      <p>${esc(r.comment || "بدون تعليق نصي")}</p>
                      <small>الإصدار ${esc(r.appVersion || "—")} • ${esc(fmtDateAr(r.updatedAt))}</small>
                    </div>
                    <button type="button" class="p-btn danger sm" data-quick-del-rev="${esc(r.id)}">حذف</button>
                  </div>
                `).join("")}
              </div>
            ` : `<div class="adm-empty">لا توجد تقييمات حتى الآن.</div>`}
          </div>
        </div>
      </div>
    `;

    body.querySelector("#admAudRefreshBtn").addEventListener("click", async () => {
      await refreshAudience();
      setStatus("تم تحديث إحصائيات الجمهور والتقييمات", "ok");
    });
    const mBtn = body.querySelector("#admAudManageReviewsBtn");
    if (mBtn) mBtn.addEventListener("click", () => switchTab("reviews"));
    body.querySelectorAll("[data-quick-del-rev]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const revId = btn.dataset.quickDelRev;
        const target = reviews.find((x) => x.id === revId);
        if (!window.confirm(`هل تريد حذف تقييم «${target?.reviewerName || "المستخدم"}» نهائياً من الموقع والتطبيق؟`)) return;
        try {
          await deleteDoc(doc(db, "app_reviews", revId));
          setStatus("تم حذف التقييم نهائياً من الموقع والتطبيق", "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّر حذف التقييم — تأكد من نشر قواعد Firestore.", "err");
        }
      });
    });
  }

  function renderReviews(body) {
    const total = reviews.length;
    const hiddenCount = reviews.filter((r) => Boolean(r.isHidden)).length;
    const visibleList = reviews.filter((r) => !r.isHidden);
    const visibleCount = visibleList.length;
    const avgVisible = visibleCount
      ? (visibleList.reduce((acc, r) => acc + Math.max(1, Math.min(5, Number(r.rating || 0))), 0) / visibleCount).toFixed(1)
      : "—";

    const starCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of reviews) {
      const k = Math.max(1, Math.min(5, Math.round(Number(r.rating || 5))));
      starCounts[k] = (starCounts[k] || 0) + 1;
    }

    const q = reviewSearch.trim().toLowerCase();
    const filtered = reviews.filter((r) => {
      if (reviewFilter === "visible" && r.isHidden) return false;
      if (reviewFilter === "hidden" && !r.isHidden) return false;
      if (reviewFilter === "noreply" && String(r.adminReply || "").trim()) return false;
      if (/^[1-5]$/.test(reviewFilter) && Math.round(Number(r.rating || 0)) !== Number(reviewFilter)) return false;
      if (!q) return true;
      return (
        String(r.reviewerName || "").toLowerCase().includes(q) ||
        String(r.comment || "").toLowerCase().includes(q) ||
        String(r.adminReply || "").toLowerCase().includes(q) ||
        String(r.appVersion || "").toLowerCase().includes(q)
      );
    });

    const chipStyle = (id) =>
      reviewFilter === id ? "background:var(--p-gold-soft);border-color:var(--p-gold-light);" : "";

    body.innerHTML = `
      <div class="adm-stack">
        <div class="adm-kpi-grid cols-4">
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">إجمالي التقييمات</div>
              <div class="adm-kpi-val">${total}</div>
            </div>
            <div class="adm-kpi-icon">${ICONS.star}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">متوسط الظاهرة</div>
              <div class="adm-kpi-val">${avgVisible}</div>
            </div>
            <div class="adm-kpi-icon emerald">${ICONS.star}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">ظاهرة للجميع</div>
              <div class="adm-kpi-val">${visibleCount}</div>
            </div>
            <div class="adm-kpi-icon emerald">${ICONS.overview}</div>
          </div>
          <div class="adm-kpi">
            <div class="adm-kpi-content">
              <div class="adm-kpi-label">مخفية مؤقتاً</div>
              <div class="adm-kpi-val">${hiddenCount}</div>
            </div>
            <div class="adm-kpi-icon">${ICONS.broadcasts}</div>
          </div>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>توزيع النجوم (اضغط للتصفية)</h3>
              <p>تتحدّث القائمة مباشرةً مع الموقع والتطبيق</p>
            </div>
          </div>
          <div class="adm-country-list">
            ${[5, 4, 3, 2, 1].map((s) => {
              const cnt = starCounts[s] || 0;
              const pct = total ? Math.round((cnt / total) * 100) : 0;
              return `
                <button type="button" class="adm-country-row" data-rfilter="${s}" style="background:none;border:0;width:100%;text-align:inherit;cursor:pointer;padding:4px 0;">
                  <div class="adm-country-name" style="color:#f3d982;">${s} ★</div>
                  <div class="adm-bar-track"><div class="adm-bar-fill" style="width:${pct}%;"></div></div>
                  <div class="adm-country-count">${cnt}</div>
                </button>
              `;
            }).join("")}
          </div>
        </div>

        <div class="adm-card">
          <div class="adm-card-head">
            <div>
              <h3>جميع تقييمات المستخدمين (${filtered.length})</h3>
              <p>يمكنك حذف أي تقييم نهائياً، إخفاؤه مؤقتاً، أو إضافة رد رسمي يظهر في التطبيق والموقع</p>
            </div>
            <div class="adm-search-wrap">
              ${ICONS.search}
              <input id="admRevSearchInput" class="adm-input" placeholder="ابحث بالاسم أو التعليق..." value="${esc(reviewSearch)}" />
            </div>
          </div>

          <div class="adm-chips" style="margin-bottom:16px;">
            <button type="button" class="adm-chip" style="${chipStyle("all")}" data-rfilter="all">الكل (${total})</button>
            <button type="button" class="adm-chip" style="${chipStyle("visible")}" data-rfilter="visible">الظاهرة (${visibleCount})</button>
            <button type="button" class="adm-chip" style="${chipStyle("hidden")}" data-rfilter="hidden">المخفية (${hiddenCount})</button>
            <button type="button" class="adm-chip" style="${chipStyle("noreply")}" data-rfilter="noreply">بلا رد (${reviews.filter((r) => !String(r.adminReply || "").trim()).length})</button>
            <button type="button" class="adm-chip" style="${chipStyle("5")}" data-rfilter="5">5★ (${starCounts[5]})</button>
            <button type="button" class="adm-chip" style="${chipStyle("4")}" data-rfilter="4">4★ (${starCounts[4]})</button>
            <button type="button" class="adm-chip" style="${chipStyle("3")}" data-rfilter="3">3★ (${starCounts[3]})</button>
            <button type="button" class="adm-chip" style="${chipStyle("2")}" data-rfilter="2">2★ (${starCounts[2]})</button>
            <button type="button" class="adm-chip" style="${chipStyle("1")}" data-rfilter="1">1★ (${starCounts[1]})</button>
          </div>

          ${filtered.length ? `
            <div class="adm-list">
              ${filtered.map((r) => {
                const stars = "★".repeat(Math.max(1, Math.min(5, Math.round(Number(r.rating || 5)))));
                const hasReply = Boolean(String(r.adminReply || "").trim());
                const isReplying = replyingReviewId === r.id;
                return `
                  <article class="adm-list-row" style="flex-direction:column;align-items:stretch;gap:10px;${r.isHidden ? "opacity:0.65;border-style:dashed;" : ""}">
                    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px;">
                      <div class="adm-list-row-main" style="flex:1;min-width:200px;">
                        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:4px;">
                          <strong>${esc(r.reviewerName || "مستخدم دار الأرقم")}</strong>
                          <span style="color:#f3d982;font-size:0.9rem;">${stars}</span>
                          <span class="adm-pill ${r.isHidden ? "muted" : "ok"}">${r.isHidden ? "مخفي عن الجميع" : "ظاهر للجميع"}</span>
                          <span class="adm-pill gold">v${esc(r.appVersion || "2.0.2")}</span>
                        </div>
                        <p style="white-space:pre-wrap;">${esc(r.comment || "تقييم بالنجوم بدون تعليق نصي.")}</p>
                        <small>${esc(fmtDateAr(r.updatedAt))}</small>
                      </div>
                      <div style="display:flex;flex-wrap:wrap;gap:6px;">
                        <button type="button" class="p-btn ghost sm" data-reply-rev="${esc(r.id)}">${hasReply ? "تعديل الرد" : "رد الإدارة"}</button>
                        <button type="button" class="p-btn sm" data-toggle-rev="${esc(r.id)}" data-hidden="${r.isHidden ? "1" : "0"}">${r.isHidden ? "إظهار" : "إخفاء"}</button>
                        <button type="button" class="p-btn danger sm" data-del-rev="${esc(r.id)}">حذف نهائي</button>
                      </div>
                    </div>

                    ${hasReply && !isReplying ? `
                      <div style="padding:10px 12px;border-radius:12px;background:rgba(212,175,55,0.09);border:1px solid rgba(212,175,55,0.28);font-size:0.84rem;color:#efe6c8;">
                        <strong style="display:block;color:#f3d982;font-size:0.76rem;margin-bottom:2px;">رد إدارة دار الأرقم:</strong>
                        <span>${esc(r.adminReply)}</span>
                      </div>
                    ` : ""}

                    ${isReplying ? `
                      <div style="display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:12px;background:rgba(0,0,0,0.22);border:1px solid rgba(212,175,55,0.25);">
                        <textarea class="adm-textarea" id="admReplyInput" maxlength="600" style="min-height:74px;" placeholder="اكتب رد الإدارة الرسمي الذي سيظهر أسفل هذا التقييم في التطبيق والموقع...">${esc(r.adminReply || "")}</textarea>
                        <div style="display:flex;flex-wrap:wrap;gap:8px;">
                          <button type="button" class="p-btn gold sm" data-save-reply="${esc(r.id)}">نشر الرد</button>
                          ${hasReply ? `<button type="button" class="p-btn danger sm" data-clear-reply="${esc(r.id)}">مسح الرد</button>` : ""}
                          <button type="button" class="p-btn ghost sm" id="admCancelReplyBtn">إلغاء</button>
                        </div>
                      </div>
                    ` : ""}
                  </article>
                `;
              }).join("")}
            </div>
          ` : `<div class="adm-empty">لا توجد تقييمات مطابقة للبحث أو التصفية الحالية.</div>`}
        </div>
      </div>
    `;

    const searchEl = body.querySelector("#admRevSearchInput");
    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        reviewSearch = e.target.value;
        renderReviews(body);
        const inp = body.querySelector("#admRevSearchInput");
        if (inp) {
          inp.focus();
          inp.setSelectionRange(reviewSearch.length, reviewSearch.length);
        }
      });
    }

    body.querySelectorAll("[data-rfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        reviewFilter = btn.dataset.rfilter;
        renderReviews(body);
      });
    });

    body.querySelectorAll("[data-reply-rev]").forEach((btn) => {
      btn.addEventListener("click", () => {
        replyingReviewId = replyingReviewId === btn.dataset.replyRev ? null : btn.dataset.replyRev;
        renderReviews(body);
      });
    });

    const cancelReplyBtn = body.querySelector("#admCancelReplyBtn");
    if (cancelReplyBtn) {
      cancelReplyBtn.addEventListener("click", () => {
        replyingReviewId = null;
        renderReviews(body);
      });
    }

    body.querySelectorAll("[data-save-reply]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const revId = btn.dataset.saveReply;
        const val = (body.querySelector("#admReplyInput")?.value || "").trim().slice(0, 600);
        if (!val) {
          setStatus("اكتب نص الرد أولاً أو اضغط مسح الرد.", "warn");
          return;
        }
        try {
          await updateDoc(doc(db, "app_reviews", revId), {
            adminReply: val,
            adminReplyAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          replyingReviewId = null;
          setStatus("تم نشر رد الإدارة على التقييم فوراً", "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّر حفظ رد الإدارة.", "err");
        }
      });
    });

    body.querySelectorAll("[data-clear-reply]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const revId = btn.dataset.clearReply;
        try {
          await updateDoc(doc(db, "app_reviews", revId), {
            adminReply: null,
            adminReplyAt: null,
            updatedAt: serverTimestamp()
          });
          replyingReviewId = null;
          setStatus("تم مسح رد الإدارة", "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّر مسح الرد.", "err");
        }
      });
    });

    body.querySelectorAll("[data-toggle-rev]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const revId = btn.dataset.toggleRev;
        const currentlyHidden = btn.dataset.hidden === "1";
        try {
          await updateDoc(doc(db, "app_reviews", revId), {
            isHidden: !currentlyHidden,
            updatedAt: serverTimestamp()
          });
          setStatus(currentlyHidden ? "تم إظهار التقييم للجميع" : "تم إخفاء التقييم عن الموقع والتطبيق", "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّر تغيير حالة التقييم.", "err");
        }
      });
    });

    body.querySelectorAll("[data-del-rev]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const revId = btn.dataset.delRev;
        const target = reviews.find((x) => x.id === revId);
        if (!window.confirm(`هل تريد حذف تقييم «${target?.reviewerName || "المستخدم"}» نهائياً من الموقع والتطبيق؟`)) return;
        try {
          await deleteDoc(doc(db, "app_reviews", revId));
          if (replyingReviewId === revId) replyingReviewId = null;
          setStatus("تم حذف التقييم نهائياً من الموقع والتطبيق", "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّر حذف التقييم — تأكد من صلاحية الأدمن والاتصال.", "err");
        }
      });
    });
  }

  renderShell();
  startListeners();

  return {
    switchTab,
    destroy() {
      destroyed = true;
      stopListeners();
    }
  };
}
