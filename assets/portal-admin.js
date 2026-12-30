// Executive Web Admin Portal — strictly for verified virusahlawy@gmail.com
// Mirrors all 6 Android Admin Dashboard tabs with live named-DB Firestore sync.
import {
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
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

const TABS = [
  { id: "overview", label: "نظرة عامة" },
  { id: "sheikhs", label: "الشيوخ والصور" },
  { id: "ramadan", label: "رمضان 2027" },
  { id: "updates", label: "التحديثات" },
  { id: "broadcasts", label: "الإشعارات والتقييم" },
  { id: "audience", label: "الجمهور والدول" }
];

export function createAdminPortalController(container, user, setStatus) {
  let activeTab = "overview";
  let unsubs = [];
  let destroyed = false;

  // Live synced state
  let sheikhs = [];
  let ramadanCfg = { ...DEFAULT_RAMADAN };
  let appUpdate = {
    versionName: "v2.0.0",
    versionCode: 200,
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

  // Sheikh editor form state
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

  function startListeners() {
    stopListeners();
    if (!isVerifiedAdmin(user)) return;

    unsubs.push(
      onSnapshot(collection(db, "sheikh_cloud_entries"), (snap) => {
        sheikhs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "ar"));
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
        if (snap.exists()) {
          appUpdate = { ...appUpdate, ...snap.data() };
        }
        if (activeTab === "overview" || activeTab === "updates") renderTabBody();
      }, (err) => console.warn("app_update snapshot error:", err))
    );

    unsubs.push(
      onSnapshot(doc(db, "app_config", "rating_prompt"), (snap) => {
        if (snap.exists()) {
          ratingPrompt = { ...ratingPrompt, ...snap.data() };
        }
        if (activeTab === "overview" || activeTab === "broadcasts") renderTabBody();
      }, (err) => console.warn("rating_prompt snapshot error:", err))
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, "cloud_broadcasts"), orderBy("timestamp", "desc"), limit(15)),
        (snap) => {
          broadcasts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          if (activeTab === "broadcasts") renderTabBody();
        },
        (err) => console.warn("broadcasts snapshot error:", err)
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
      container.innerHTML = `<div class="portal-empty">هذه اللوحة مخصّصة لحساب الأدمن المعتمد فقط.</div>`;
      return;
    }

    container.innerHTML = `
      <div class="portal-tabs" role="tablist" aria-label="تبويبات لوحة تحكم الأدمن">
        ${TABS.map((t) => `
          <button type="button" class="portal-tab-btn${t.id === activeTab ? " active" : ""}" data-tab="${t.id}" role="tab">
            ${esc(t.label)}
          </button>
        `).join("")}
      </div>
      <div id="portalAdminTabBody"></div>
    `;

    container.querySelectorAll(".portal-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.tab;
        container.querySelectorAll(".portal-tab-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.tab === activeTab);
        });
        renderTabBody();
      });
    });

    renderTabBody();
  }

  function renderTabBody() {
    if (destroyed) return;
    const body = container.querySelector("#portalAdminTabBody");
    if (!body) return;

    if (activeTab === "overview") renderOverview(body);
    else if (activeTab === "sheikhs") renderSheikhs(body);
    else if (activeTab === "ramadan") renderRamadan(body);
    else if (activeTab === "updates") renderUpdates(body);
    else if (activeTab === "broadcasts") renderBroadcasts(body);
    else if (activeTab === "audience") renderAudience(body);
  }

  function renderOverview(body) {
    const activeSheikhs = sheikhs.filter((s) => !s.isDeleted).length;
    const countries = new Set(installs.map((i) => i.countryCode).filter(Boolean)).size;
    const avgRating = reviews.length
      ? (reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : "—";

    body.innerHTML = `
      <div class="portal-kpi-grid">
        <div class="portal-kpi">
          <div class="portal-kpi-label">إجمالي الأجهزة النشطة</div>
          <div class="portal-kpi-val">${installs.length}</div>
          <div class="portal-kpi-sub">في ${countries} دولة</div>
        </div>
        <div class="portal-kpi">
          <div class="portal-kpi-label">التقييمات المباشرة</div>
          <div class="portal-kpi-val">${reviews.length}</div>
          <div class="portal-kpi-sub">المتوسط: ${avgRating} ★</div>
        </div>
        <div class="portal-kpi">
          <div class="portal-kpi-label">الشيوخ السحابيون</div>
          <div class="portal-kpi-val">${activeSheikhs}</div>
          <div class="portal-kpi-sub">صور وأسماء متزامنة للجميع</div>
        </div>
        <div class="portal-kpi">
          <div class="portal-kpi-label">شريط رمضان 2027</div>
          <div class="portal-kpi-val" style="font-size:1.15rem;">${ramadanCfg.bannerEnabled ? "ظاهر للجميع ✓" : "مخفي عن الجميع"}</div>
          <div class="portal-kpi-sub">أول يوم: ${esc(ramadanCfg.ramadanStartDate)}</div>
        </div>
        <div class="portal-kpi">
          <div class="portal-kpi-label">التحديث السحابي</div>
          <div class="portal-kpi-val" style="font-size:1.15rem;">${esc(appUpdate.versionName || "v2.0.0")}</div>
          <div class="portal-kpi-sub">${appUpdate.isUpdateActive ? "نشط ومفعل" : "متوقف حالياً"}</div>
        </div>
        <div class="portal-kpi">
          <div class="portal-kpi-label">حملة التقييم</div>
          <div class="portal-kpi-val" style="font-size:1.15rem;">${ratingPrompt.enabled ? "مُفعّلة للجميع" : "متوقفة"}</div>
          <div class="portal-kpi-sub">متحكم بها سحابياً</div>
        </div>
      </div>

      <div class="portal-card">
        <h4>وصول سريع لإدارة التطبيق من الموقع</h4>
        <p class="portal-card-sub">كل تعديل يُحفظ مباشرة على السحابة ويُطبّق لحظياً على هواتف جميع المستخدمين.</p>
        <div class="portal-actions-row">
          <button type="button" class="portal-btn gold" data-jump="sheikhs">رفع صور الشيوخ</button>
          <button type="button" class="portal-btn" data-jump="ramadan">إعدادات رمضان 2027</button>
          <button type="button" class="portal-btn" data-jump="updates">نشر تحديث جديد</button>
          <button type="button" class="portal-btn" data-jump="broadcasts">إرسال إشعار عام</button>
          <button type="button" class="portal-btn ghost" id="admRefreshAllBtn">↻ تحديث الإحصائيات</button>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.jump;
        container.querySelectorAll(".portal-tab-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.tab === activeTab);
        });
        renderTabBody();
      });
    });
    const refBtn = body.querySelector("#admRefreshAllBtn");
    if (refBtn) refBtn.addEventListener("click", async () => {
      await refreshAudience();
      setStatus("تم تحديث الإحصائيات السحابية المباشرة ✅", "ok");
    });
  }

  function renderSheikhs(body) {
    const previewSrc = sheikhDraft.photoCleared
      ? ""
      : safeImgSrc(sheikhDraft.photoUrl, sheikhDraft.photoBase64);

    const q = sheikhSearch.trim().toLowerCase();
    const filtered = sheikhs.filter((s) =>
      !q ||
      String(s.name || "").toLowerCase().includes(q) ||
      String(s.subtitle || "").toLowerCase().includes(q) ||
      String(s.docId || s.id || "").toLowerCase().includes(q)
    );

    body.innerHTML = `
      <div class="portal-card">
        <h4>${sheikhDraft.editingDocId ? "تعديل بيانات وصورة الشيخ سحابياً" : "إضافة شيخ جديد / رفع صورة سحابياً"}</h4>
        <p class="portal-card-sub">أي صورة ترفعها من الموقع تُضغط تلقائياً وتظهر فوراً لدى جميع مستخدمي التطبيق دون أي تحديث للبرنامج.</p>

        <div class="portal-form-grid">
          <div class="portal-field">
            <label for="admSheikhName">اسم الشيخ / القارئ *</label>
            <input id="admSheikhName" class="portal-input" placeholder="مثال: الشيخ محمد صديق المنشاوي" value="${esc(sheikhDraft.name)}" maxlength="150" />
          </div>
          <div class="portal-field">
            <label for="admSheikhSub">الوصف / الرواية</label>
            <input id="admSheikhSub" class="portal-input" placeholder="مرتل / مجود / حفص عن عاصم" value="${esc(sheikhDraft.subtitle)}" maxlength="120" />
          </div>
          <div class="portal-field">
            <label for="admSheikhKey">معرّف الشيخ (اختياري لربط شيخ حالي)</label>
            <input id="admSheikhKey" class="portal-input" placeholder="اتركه فارغاً لإضافة شيخ جديد" value="${esc(sheikhDraft.sheikhKey)}" maxlength="128" />
          </div>
          <div class="portal-field">
            <label for="admSheikhServer">رابط سيرفر الصوتيات (MP3Quran)</label>
            <input id="admSheikhServer" class="portal-input" type="url" placeholder="https://server10.mp3quran.net/minsh/" value="${esc(sheikhDraft.serverUrl)}" maxlength="600" />
          </div>
          <div class="portal-field full">
            <label for="admSheikhPhotoUrl">أو رابط صورة مباشر (HTTPS — اختياري إذا رفعت ملف صورة)</label>
            <input id="admSheikhPhotoUrl" class="portal-input" type="url" placeholder="https://..." value="${esc(sheikhDraft.photoUrl)}" maxlength="1000" />
          </div>
        </div>

        <div class="sheikh-upload-row">
          ${previewSrc
            ? `<img src="${esc(previewSrc)}" alt="معاينة صورة الشيخ" class="sheikh-preview-circle" />`
            : `<div class="sheikh-preview-circle">${esc((sheikhDraft.name || "ش").slice(0, 1))}</div>`}
          <div style="flex:1; min-width:200px;">
            <strong style="display:block; color:#fffbf0; font-size:0.9rem;">رفع صورة الشيخ من الجهاز</strong>
            <span style="display:block; color:#9ec2b8; font-size:0.8rem; margin:0.2rem 0 0.55rem;">
              ${sheikhDraft.photoBase64
                ? `تم تجهيز الصورة السحابية بنجاح (${sheikhDraft.previewKb || Math.round((sheikhDraft.photoBase64.length * 0.75) / 1024)} KB) ✓`
                : "يدعم JPG / PNG / WebP — يتم الضغط تلقائياً للرفع السريع للسحابة."}
            </span>
            <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
              <label class="portal-btn" style="cursor:pointer;">
                اختيار صورة من الجهاز
                <input id="admSheikhFileInput" type="file" accept="image/*" hidden />
              </label>
              <button type="button" class="portal-btn ghost" id="admSheikhClearPhotoBtn">إزالة الصورة</button>
            </div>
          </div>
        </div>

        <div class="portal-actions-row">
          <button type="button" class="portal-btn gold" id="admSheikhSaveBtn">
            ${sheikhDraft.editingDocId ? "حفظ التعديل ونشره للجميع ☁️" : "رفع ونشر الشيخ لجميع المستخدمين ☁️"}
          </button>
          ${sheikhDraft.editingDocId ? `<button type="button" class="portal-btn ghost" id="admSheikhCancelEditBtn">إلغاء التعديل</button>` : ""}
        </div>
      </div>

      <div class="portal-card">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem; margin-bottom:0.9rem;">
          <div>
            <h4 style="margin:0;">الشيوخ والصور المرفوعة سحابياً (${sheikhs.length})</h4>
            <p class="portal-card-sub" style="margin:0.2rem 0 0;">هذه القائمة متزامنة لحظياً مع تطبيق دار الأرقم.</p>
          </div>
          <input id="admSheikhSearchInput" class="portal-input" style="max-width:260px;" placeholder="بحث بالاسم أو المعرّف..." value="${esc(sheikhSearch)}" />
        </div>

        <div class="sheikh-grid">
          ${filtered.length ? filtered.map((s) => {
            const img = s.photoCleared ? "" : safeImgSrc(s.photoUrl, s.photoBase64);
            const id = s.docId || s.id;
            return `
              <div class="sheikh-item-card" style="${s.isDeleted ? "opacity:0.62;" : ""}">
                <div class="sheikh-item-head">
                  ${img
                    ? `<img src="${esc(img)}" alt="${esc(s.name)}" loading="lazy" />`
                    : `<div class="sheikh-fallback">${esc((s.name || "ش").slice(0, 1))}</div>`}
                  <div class="sheikh-item-meta">
                    <strong title="${esc(s.name)}">${esc(s.name || id)}</strong>
                    <span>${esc(s.subtitle || "مرتل")} ${s.isDeleted ? "• محذوف" : (s.isCustom ? "• مضاف" : "• تعديل")}</span>
                  </div>
                </div>
                <div class="sheikh-item-actions">
                  <button type="button" class="portal-btn" data-edit-sheikh="${esc(id)}">تعديل</button>
                  <button type="button" class="portal-btn danger" data-del-sheikh="${esc(id)}">حذف نهائي</button>
                </div>
              </div>
            `;
          }).join("") : `<div class="portal-empty" style="grid-column:1/-1;">لا توجد تعديلات شيوخ سحابية مطابقة حالياً. استخدم النموذج أعلاه لإضافة أو رفع صورة أول شيخ.</div>`}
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

    const fileInput = body.querySelector("#admSheikhFileInput");
    fileInput.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      captureDraftInputs();
      try {
        setStatus("جارٍ ضغط وتجهيز الصورة للرفع السحابي...", "warn");
        const compressed = await compressImageFileToBase64(file);
        sheikhDraft.photoBase64 = compressed.base64;
        sheikhDraft.previewKb = compressed.kb;
        sheikhDraft.photoCleared = false;
        setStatus(`تم تجهيز الصورة (${compressed.kb} KB) — اضغط زر الرفع للنشر لجميع المستخدمين.`, "ok");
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

      const rawId = sheikhDraft.editingDocId
        || (sheikhDraft.sheikhKey.trim() ? sheikhDraft.sheikhKey.trim() : ("custom_" + Date.now()));
      const docId = sanitizeDocId(rawId);
      const isCustom = sheikhDraft.editingDocId ? Boolean(sheikhDraft.isCustom) : !sheikhDraft.sheikhKey.trim();
      const payload = {
        docId,
        entryId: (sheikhDraft.entryId || docId).slice(0, 128),
        sheikhKey: (sheikhDraft.sheikhKey.trim() || docId).slice(0, 128),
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
        setStatus("تم نشر بيانات وصورة الشيخ سحابياً بنجاح — ستظهر فوراً لجميع مستخدمي التطبيق ✅", "ok");
        renderSheikhs(body);
      } catch (err) {
        console.error(err);
        setStatus("تعذّر رفع بيانات الشيخ سحابياً — تأكد من الاتصال وصلاحية حساب الأدمن.", "err");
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
        const id = btn.dataset.editSheikh;
        const target = sheikhs.find((s) => (s.docId || s.id) === id);
        if (!target) return;
        sheikhDraft = {
          editingDocId: target.docId || target.id,
          entryId: target.entryId || target.docId || target.id,
          sheikhKey: target.sheikhKey || "",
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
        body.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    body.querySelectorAll("[data-del-sheikh]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.delSheikh;
        if (!window.confirm("هل تريد حذف هذا السجل السحابي نهائياً؟")) return;
        try {
          await deleteDoc(doc(db, "sheikh_cloud_entries", id));
          setStatus("تم حذف سجل الشيخ من السحابة بنجاح ✅", "ok");
        } catch (err) {
          console.error(err);
          setStatus("تعذّر حذف الشيخ سحابياً.", "err");
        }
      });
    });
  }

  function renderRamadan(body) {
    body.innerHTML = `
      <div class="portal-card">
        <h4>التحكم السحابي في إمساكية رمضان 2027 والأعياد 🌙</h4>
        <p class="portal-card-sub">أي إخفاء أو تعديل يُطبّق فوراً على أجهزة جميع المستخدمين وعلى قسم الإمساكية في الموقع.</p>

        <div class="portal-switch-row">
          <div>
            <strong>إظهار شريط العد التنازلي في الرئيسية (التطبيق والموقع)</strong>
            <span>التبديل ينشر التغيير سحابياً فوراً لكل المستخدمين</span>
          </div>
          <label class="portal-toggle" aria-label="إظهار أو إخفاء شريط رمضان">
            <input type="checkbox" id="admWebRamBanner" ${ramadanCfg.bannerEnabled !== false ? "checked" : ""} />
            <span class="portal-toggle-slider"></span>
          </label>
        </div>

        <div class="portal-form-grid">
          <div class="portal-field">
            <label for="admWebRamStart">أول يوم رمضان 2027</label>
            <input id="admWebRamStart" type="date" class="portal-input" value="${esc(ramadanCfg.ramadanStartDate)}" />
          </div>
          <div class="portal-field">
            <label for="admWebEidFitr">تاريخ عيد الفطر 2027</label>
            <input id="admWebEidFitr" type="date" class="portal-input" value="${esc(ramadanCfg.eidAlFitrDate)}" />
          </div>
          <div class="portal-field">
            <label for="admWebEidAdha">تاريخ عيد الأضحى 2027</label>
            <input id="admWebEidAdha" type="date" class="portal-input" value="${esc(ramadanCfg.eidAlAdhaDate)}" />
          </div>
          <div class="portal-field">
            <label for="admWebRamDays">عدد أيام الشهر</label>
            <select id="admWebRamDays" class="portal-select">
              <option value="30" ${Number(ramadanCfg.ramadanDaysCount) === 30 ? "selected" : ""}>30 يوماً</option>
              <option value="29" ${Number(ramadanCfg.ramadanDaysCount) === 29 ? "selected" : ""}>29 يوماً</option>
            </select>
          </div>
          <div class="portal-field">
            <label for="admWebImsak">فارق الإمساك قبل الفجر (5–25 د)</label>
            <input id="admWebImsak" type="number" min="5" max="25" class="portal-input" value="${esc(ramadanCfg.imsakMinutesBeforeFajr)}" />
          </div>
          <div class="portal-field">
            <label for="admWebDayOffset">تعديل رؤية الهلال (-3 إلى +3)</label>
            <input id="admWebDayOffset" type="number" min="-3" max="3" class="portal-input" value="${esc(ramadanCfg.dayOffset)}" />
          </div>
          <div class="portal-field">
            <label for="admWebSimDay">تثبيت/معاينة يوم محدد (0 = تلقائي)</label>
            <input id="admWebSimDay" type="number" min="0" max="30" class="portal-input" value="${esc(ramadanCfg.simulatedRamadanDay)}" />
          </div>
          <div class="portal-field full">
            <label for="admWebRamMsg">رسالة الترحيب / إعلان الأدمن (حتى 300 حرف)</label>
            <textarea id="admWebRamMsg" class="portal-textarea" maxlength="300">${esc(ramadanCfg.announcementText)}</textarea>
          </div>
        </div>

        <div class="portal-actions-row">
          <button type="button" class="portal-btn gold" id="admWebRamSaveBtn">حفظ ونشر لجميع المستخدمين ☁️</button>
          <button type="button" class="portal-btn ghost" id="admWebRamResetBtn">استعادة التواريخ الافتراضية</button>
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
        setStatus("تعذّر نشر إعدادات رمضان سحابياً — تأكد من الاتصال وصحة التواريخ.", "err");
      }
    };

    body.querySelector("#admWebRamBanner").addEventListener("change", (e) => {
      const enabled = Boolean(e.target.checked);
      saveRam(
        buildPayload(),
        enabled
          ? "تم إظهار شريط رمضان 2027 لجميع المستخدمين والموقع ✅"
          : "تم إخفاء شريط رمضان 2027 عن جميع المستخدمين والموقع ✅"
      );
    });

    body.querySelector("#admWebRamSaveBtn").addEventListener("click", () => {
      saveRam(buildPayload(), "تم حفظ ونشر إعدادات إمساكية رمضان 2027 للجميع بنجاح ☁️✅");
    });

    body.querySelector("#admWebRamResetBtn").addEventListener("click", () => {
      saveRam({ ...DEFAULT_RAMADAN, updatedAt: serverTimestamp() }, "تم استعادة التواريخ الفلكية الافتراضية ونشرها للجميع ✅");
    });
  }

  function renderUpdates(body) {
    const sizeMb = ((Number(appUpdate.fileSizeBytes) || 26214400) / (1024 * 1024)).toFixed(1);
    const changelogStr = Array.isArray(appUpdate.changelog) ? appUpdate.changelog.join("\n") : "";

    body.innerHTML = `
      <div class="portal-card">
        <h4>إدارة التحديثات السحابية للتطبيق 🚀</h4>
        <p class="portal-card-sub">انشر تحديثاً جديداً ليصل إشعاره فوراً لجميع أجهزة المستخدمين من السحابة.</p>

        <div class="portal-form-grid">
          <div class="portal-field full">
            <label for="admUpdTitle">عنوان التحديث</label>
            <input id="admUpdTitle" class="portal-input" value="${esc(appUpdate.title || "")}" maxlength="160" />
          </div>
          <div class="portal-field">
            <label for="admUpdVerName">اسم الإصدار (مثال: v2.1.0)</label>
            <input id="admUpdVerName" class="portal-input" value="${esc(appUpdate.versionName || "v2.0.0")}" maxlength="40" />
          </div>
          <div class="portal-field">
            <label for="admUpdVerCode">رقم الكود (مثال: 210)</label>
            <input id="admUpdVerCode" type="number" min="1" class="portal-input" value="${esc(appUpdate.versionCode || 200)}" />
          </div>
          <div class="portal-field">
            <label for="admUpdDate">تاريخ الإصدار</label>
            <input id="admUpdDate" type="date" class="portal-input" value="${esc(appUpdate.releaseDate || new Date().toISOString().slice(0, 10))}" />
          </div>
          <div class="portal-field">
            <label for="admUpdSize">حجم الملف (MB)</label>
            <input id="admUpdSize" type="number" step="0.1" min="0" class="portal-input" value="${esc(sizeMb)}" />
          </div>
          <div class="portal-field full">
            <label for="admUpdApkUrl">رابط تحميل APK المباشر</label>
            <input id="admUpdApkUrl" type="url" class="portal-input" value="${esc(appUpdate.apkUrl || "")}" maxlength="1000" />
          </div>
          <div class="portal-field full">
            <label for="admUpdLog">مميزات التحديث (سطر لكل ميزة)</label>
            <textarea id="admUpdLog" class="portal-textarea">${esc(changelogStr)}</textarea>
          </div>
        </div>

        <div class="portal-switch-row" style="margin-top:0.85rem;">
          <div>
            <strong>تحديث إجباري</strong>
            <span>يطلب من المستخدم التحديث قبل متابعة استخدام التطبيق</span>
          </div>
          <label class="portal-toggle">
            <input type="checkbox" id="admUpdMandatory" ${appUpdate.isMandatory ? "checked" : ""} />
            <span class="portal-toggle-slider"></span>
          </label>
        </div>

        <div class="portal-actions-row">
          <button type="button" class="portal-btn gold" id="admUpdPublishBtn">نشر وتفعيل التحديث للجميع 🚀</button>
          <button type="button" class="portal-btn danger" id="admUpdWithdrawBtn">سحب وإيقاف التحديث الحالي</button>
        </div>
      </div>
    `;

    const writeUpdate = async (active, msg) => {
      const mb = parseFloat(body.querySelector("#admUpdSize").value) || 25;
      const lines = body.querySelector("#admUpdLog").value.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 50);
      const payload = {
        versionName: (body.querySelector("#admUpdVerName").value || "v2.0.0").trim().slice(0, 40),
        versionCode: Math.max(1, parseInt(body.querySelector("#admUpdVerCode").value, 10) || 200),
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
      } catch (err) {
        console.error(err);
        setStatus("تعذّر حفظ بيانات التحديث سحابياً.", "err");
      }
    };

    body.querySelector("#admUpdPublishBtn").addEventListener("click", () => {
      writeUpdate(true, "تم نشر التحديث سحابياً لجميع المستخدمين بنجاح 🚀✅");
    });
    body.querySelector("#admUpdWithdrawBtn").addEventListener("click", () => {
      writeUpdate(false, "تم سحب وإيقاف التحديث الحالي سحابياً ✅");
    });
  }

  function renderBroadcasts(body) {
    body.innerHTML = `
      <div class="portal-card">
        <h4>إرسال إشعار سحابي لجميع المستخدمين 📢</h4>
        <p class="portal-card-sub">يصل فوراً كإشعار داخل هواتف كل مستخدمي تطبيق دار الأرقم.</p>
        <div class="portal-chips">
          <button type="button" class="portal-chip" data-tpl="kahf">🕌 تذكير سورة الكهف</button>
          <button type="button" class="portal-chip" data-tpl="azkar">🌿 أذكار المساء</button>
          <button type="button" class="portal-chip" data-tpl="ramadan">🌙 تهنئة رمضان</button>
        </div>
        <div class="portal-form-grid">
          <div class="portal-field full">
            <label for="admBrTitle">عنوان الإشعار</label>
            <input id="admBrTitle" class="portal-input" value="تنبيه من دار الأرقم" maxlength="120" />
          </div>
          <div class="portal-field full">
            <label for="admBrMsg">نص الرسالة</label>
            <textarea id="admBrMsg" class="portal-textarea" maxlength="600" placeholder="اكتب رسالتك هنا..."></textarea>
          </div>
        </div>
        <div class="portal-actions-row">
          <button type="button" class="portal-btn gold" id="admBrSendBtn">إرسال الإشعار لجميع الأجهزة 📢</button>
        </div>
      </div>

      <div class="portal-card">
        <h4>حملة طلب تقييم التطبيق من جميع المستخدمين ⭐</h4>
        <p class="portal-card-sub">تُظهر نافذة تقييم أنيقة داخل التطبيق وتنعكس التقييمات فوراً في قسم التقييمات بالموقع.</p>
        <div class="portal-form-grid">
          <div class="portal-field full">
            <label for="admRateTitle">عنوان رسالة التقييم</label>
            <input id="admRateTitle" class="portal-input" value="${esc(ratingPrompt.title)}" maxlength="120" />
          </div>
          <div class="portal-field full">
            <label for="admRateMsg">نص الدعوة للتقييم</label>
            <textarea id="admRateMsg" class="portal-textarea" maxlength="500">${esc(ratingPrompt.message)}</textarea>
          </div>
        </div>
        <div class="portal-switch-row" style="margin-top:0.85rem;">
          <div>
            <strong>تخطي من قيّم التطبيق مسبقاً</strong>
            <span>يُظهر الرسالة فقط لمن لم يرسل تقييمه بعد</span>
          </div>
          <label class="portal-toggle">
            <input type="checkbox" id="admRateSkip" ${ratingPrompt.skipAlreadyRated !== false ? "checked" : ""} />
            <span class="portal-toggle-slider"></span>
          </label>
        </div>
        <div class="portal-actions-row">
          <button type="button" class="portal-btn gold" id="admRateLaunchBtn">إرسال حملة التقييم للجميع ⭐</button>
          <button type="button" class="portal-btn danger" id="admRateStopBtn">إيقاف الحملة الحالية</button>
        </div>
      </div>

      <div class="portal-card">
        <h4>آخر الإشعارات المرسلة (${broadcasts.length})</h4>
        <div style="margin-top:0.65rem;">
          ${broadcasts.length ? broadcasts.map((b) => `
            <div class="portal-list-item">
              <div style="flex:1; min-width:200px;">
                <strong style="color:#fffbf0; display:block;">${esc(b.title)}</strong>
                <div style="color:#b8d7ce; font-size:0.86rem; margin-top:0.2rem;">${esc(b.message)}</div>
                <small style="color:#8db3a8;">${esc(fmtDateAr(b.timestamp))}</small>
              </div>
              <button type="button" class="portal-btn danger" style="min-height:36px; padding:0.3rem 0.7rem;" data-del-br="${esc(b.id)}">حذف</button>
            </div>
          `).join("") : `<div class="portal-empty" style="padding:1rem;">لا توجد إشعارات مرسلة مؤخراً.</div>`}
        </div>
      </div>
    `;

    const TPL = {
      kahf: ["تذكير يوم الجمعة 🕌", "لا تنسوا قراءة سورة الكهف والإكثار من الصلاة على النبي ﷺ."],
      azkar: ["حان وقت أذكار المساء 🌿", "حصّن نفسك بذكر الله اليوم، افتح قسم الأذكار الآن."],
      ramadan: ["رمضان مبارك 🌙", "تقبّل الله منا ومنكم صالح الأعمال — تصفح إمساكية رمضان 2027 داخل التطبيق."]
    };
    body.querySelectorAll("[data-tpl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pair = TPL[btn.dataset.tpl];
        if (!pair) return;
        body.querySelector("#admBrTitle").value = pair[0];
        body.querySelector("#admBrMsg").value = pair[1];
      });
    });

    body.querySelector("#admBrSendBtn").addEventListener("click", async () => {
      const title = (body.querySelector("#admBrTitle").value || "تنبيه من دار الأرقم").trim().slice(0, 120);
      const message = (body.querySelector("#admBrMsg").value || "").trim().slice(0, 600);
      if (!message) {
        setStatus("يرجى كتابة نص الإشعار أولاً.", "warn");
        return;
      }
      const id = "broadcast_" + Date.now();
      try {
        await setDoc(doc(db, "cloud_broadcasts", id), {
          id,
          title,
          message,
          timestamp: Date.now(),
          sender: "Admin",
          targetTopic: "all_users",
          updatedAt: serverTimestamp()
        });
        body.querySelector("#admBrMsg").value = "";
        setStatus("تم إرسال الإشعار السحابي لجميع مستخدمي التطبيق 📢✅", "ok");
      } catch (err) {
        console.error(err);
        setStatus("تعذّر إرسال الإشعار السحابي.", "err");
      }
    });

    body.querySelectorAll("[data-del-br]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await deleteDoc(doc(db, "cloud_broadcasts", btn.dataset.delBr));
          setStatus("تم حذف الإشعار ✅", "ok");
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
        setStatus("تعذّر تحديث حملة التقييم سحابياً.", "err");
      }
    };
    body.querySelector("#admRateLaunchBtn").addEventListener("click", () => {
      saveRate(true, "تم إطلاق حملة التقييم لجميع المستخدمين بنجاح ⭐✅");
    });
    body.querySelector("#admRateStopBtn").addEventListener("click", () => {
      saveRate(false, "تم إيقاف حملة التقييم ✅");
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

    body.innerHTML = `
      <div class="portal-card">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem; margin-bottom:0.9rem;">
          <div>
            <h4 style="margin:0;">توزيع المستخدمين حسب الدولة (${installs.length} جهاز)</h4>
            <p class="portal-card-sub" style="margin:0.2rem 0 0;">بيانات إحصائية غير شخصية مرئية للأدمن فقط.</p>
          </div>
          <button type="button" class="portal-btn" id="admAudRefreshBtn">↻ تحديث الإحصائيات</button>
        </div>
        ${countryList.length ? countryList.map((c) => `
          <div class="portal-country-row">
            <div>${esc(flagFromCode(c.code))} ${esc(c.name)}</div>
            <div class="portal-bar-track"><div class="portal-bar-fill" style="width:${Math.round((c.count / maxCountry) * 100)}%;"></div></div>
            <strong style="text-align:left; color:#f3d98b;">${c.count}</strong>
          </div>
        `).join("") : `<div class="portal-empty" style="padding:1rem;">لا توجد بيانات أجهزة مسجّلة حتى الآن.</div>`}
      </div>

      <div class="portal-card">
        <h4>تقييمات المستخدمين المباشرة (${reviews.length})</h4>
        <div style="margin-top:0.65rem;">
          ${reviews.length ? reviews.map((r) => `
            <div class="portal-list-item">
              <div style="flex:1; min-width:200px;">
                <strong style="color:#fffbf0;">${esc(r.reviewerName || "مستخدم")}</strong>
                <span style="color:#f5df98; margin-right:0.5rem;">${"★".repeat(Math.max(1, Math.min(5, Number(r.rating || 5))))}</span>
                <div style="color:#b8d7ce; font-size:0.86rem; margin-top:0.25rem;">${esc(r.comment || "بدون تعليق نصي")}</div>
                <small style="color:#8db3a8;">الإصدار ${esc(r.appVersion || "—")} • ${esc(fmtDateAr(r.updatedAt))}</small>
              </div>
            </div>
          `).join("") : `<div class="portal-empty" style="padding:1rem;">لا توجد تقييمات بعد.</div>`}
        </div>
      </div>
    `;

    body.querySelector("#admAudRefreshBtn").addEventListener("click", async () => {
      await refreshAudience();
      setStatus("تم تحديث إحصائيات الجمهور والتقييمات ✅", "ok");
    });
  }

  renderShell();
  startListeners();

  return {
    destroy() {
      destroyed = true;
      stopListeners();
    }
  };
}
