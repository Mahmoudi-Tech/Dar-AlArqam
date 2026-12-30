// Personal Cloud Data Viewer — reads strictly /users/{uid} and /users/{uid}/backups/latest
import {
  db,
  doc,
  getDoc,
  esc,
  fmtDateAr
} from "./portal-core.js";

const METHOD_LABELS = {
  EGYPT: "الهيئة المصرية للمساحة",
  UMM_AL_QURA: "أم القرى (مكة المكرمة)",
  MWL: "رابطة العالم الإسلامي",
  KARACHI: "جامعة كراتشي",
  ISNA: "أمريكا الشمالية (ISNA)",
  DUBAI: "دبي",
  KUWAIT: "الكويت",
  QATAR: "قطر",
  SINGAPORE: "سنغافورة",
  TURKEY: "رئاسة الشؤون الدينية (تركيا)",
  MOROCCO: "المغرب",
  ALGERIA: "الجزائر",
  TUNISIA: "تونس"
};

const MADHAB_LABELS = {
  STANDARD: "الجمهور (شافعي / مالكي / حنبلي)",
  HANAFI: "الحنفي"
};

const THEME_LABELS = {
  0: "تلقائي حسب النظام",
  1: "الوضع النهاري",
  2: "الوضع الليلي"
};

const REFRESH_SVG = `<svg class="p-ico p-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`;
const BOOK_SVG = `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
const HEADPHONES_SVG = `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>`;
const MOON_SVG = `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
const SPARK_SVG = `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l2.5 2.5"/></svg>`;

export async function renderUserDataView(container, user, setStatus) {
  if (!container) return;
  container.innerHTML = `<div class="adm-empty">جارٍ جلب بياناتك المتزامنة من تطبيق دار الأرقم...</div>`;

  try {
    const profileRef = doc(db, "users", user.uid);
    const backupRef = doc(db, "users", user.uid, "backups", "latest");
    const [profileSnap, backupSnap] = await Promise.all([
      getDoc(profileRef),
      getDoc(backupRef)
    ]);

    if (!backupSnap.exists()) {
      container.innerHTML = `
        <div class="adm-card" style="text-align:center; padding: 38px 24px;">
          <h3 style="font-size:1.2rem; color:#fff; margin-bottom:10px;">مرحباً ${esc(user.displayName || "بك في دار الأرقم")}</h3>
          <p style="color:#a9beb6; font-size:0.92rem; max-width:520px; margin:0 auto 22px; line-height:1.7;">
            لا توجد نسخة احتياطية سحابية لحسابك (${esc(user.email)}) حتى الآن.
            سجّل دخولك داخل التطبيق بنفس حساب Google من شاشة المزامنة السحابية واضغط «حفظ نسخة احتياطية»، ثم حدّث هذه النافذة.
          </p>
          <button type="button" class="p-btn gold" id="portalReloadUserDataBtn">
            ${REFRESH_SVG}
            <span>تحديث البيانات الآن</span>
          </button>
        </div>
      `;
      const btn = container.querySelector("#portalReloadUserDataBtn");
      if (btn) btn.addEventListener("click", () => renderUserDataView(container, user, setStatus));
      return;
    }

    const d = backupSnap.data() || {};
    const profile = profileSnap.exists() ? (profileSnap.data() || {}) : {};
    const notesObj = (d.quranNotes && typeof d.quranNotes === "object") ? d.quranNotes : {};
    const noteEntries = Object.entries(notesObj);

    const lastSync = fmtDateAr(d.updatedAt || d.deviceTimestampMs || profile.updatedAt);
    const surahIdx = Number(d.lastReadSurahIndex || 0);
    const ayahIdx = Number(d.lastReadAyahIndex || 0);
    const readPosText = surahIdx > 0 ? `سورة ${surahIdx} • آية ${ayahIdx}` : "لم تبدأ بعد";
    const methodLabel = METHOD_LABELS[d.calculationMethod] || d.calculationMethod || "—";
    const madhabLabel = MADHAB_LABELS[d.madhab] || d.madhab || "—";
    const themeLabel = THEME_LABELS[Number(d.themeMode)] || "تلقائي";
    const volPct = typeof d.adhanVolume === "number" ? `${Math.round(d.adhanVolume * 100)}%` : "—";
    const yesNo = (v) => (v ? "مفعّل" : "متوقف");

    const notesHtml = noteEntries.length
      ? `<div class="usr-notes-grid">${noteEntries.map(([key, txt]) => {
          const parts = String(key).split("_");
          const label = parts.length === 2 ? `سورة ${parts[0]} • آية ${parts[1]}` : key;
          return `<div class="usr-note-card"><small>${esc(label)}</small><div>${esc(txt)}</div></div>`;
        }).join("")}</div>`
      : `<div class="adm-empty">لا توجد ملاحظات قرآنية محفوظة في نسختك الاحتياطية بعد.</div>`;

    container.innerHTML = `
      <div class="adm-card" style="padding:16px 20px;">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:12px;">
          <div>
            <strong style="color:#fff; font-size:0.96rem;">نسختك السحابية الخاصة من التطبيق</strong>
            <div style="color:#8ea99f; font-size:0.8rem; margin-top:2px;">
              ${esc(d.backupSummary || "بياناتك الشخصية فقط")} • آخر مزامنة: ${esc(lastSync)}
            </div>
          </div>
          <button type="button" class="p-btn sm" id="portalReloadUserDataBtn">
            ${REFRESH_SVG}
            <span>تحديث بياناتي</span>
          </button>
        </div>
      </div>

      <div class="adm-kpi-grid cols-4">
        <div class="adm-kpi">
          <div class="adm-kpi-content">
            <div class="adm-kpi-label">موضع القراءة</div>
            <div class="adm-kpi-val sm">${esc(readPosText)}</div>
            <div class="adm-kpi-sub">آخر علامة توقف</div>
          </div>
          <div class="adm-kpi-icon">${BOOK_SVG}</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-content">
            <div class="adm-kpi-label">آخر استماع</div>
            <div class="adm-kpi-val sm">${esc(d.lastPlayedSurahName || "—")}</div>
            <div class="adm-kpi-sub">${esc(d.lastPlayedReciterName || "لم يُحدّد قارئ")}</div>
          </div>
          <div class="adm-kpi-icon emerald">${HEADPHONES_SVG}</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-content">
            <div class="adm-kpi-label">عداد التسبيح</div>
            <div class="adm-kpi-val">${esc(d.tasbihCount ?? 0)}</div>
            <div class="adm-kpi-sub">محفوظ سحابياً</div>
          </div>
          <div class="adm-kpi-icon">${SPARK_SVG}</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-content">
            <div class="adm-kpi-label">ختمة رمضان</div>
            <div class="adm-kpi-val">${esc(d.readJuzCount ?? 0)}/30</div>
            <div class="adm-kpi-sub">أيام الصيام: ${esc(d.fastDaysCount ?? 0)}</div>
          </div>
          <div class="adm-kpi-icon emerald">${MOON_SVG}</div>
        </div>
      </div>

      <div class="adm-card">
        <div class="adm-card-head">
          <div>
            <h3>الموقع ومواقيت الصلاة والإعدادات</h3>
            <p>الإعدادات المحفوظة في نسختك الاحتياطية الحالية</p>
          </div>
        </div>
        <div class="usr-detail-grid">
          <div class="usr-detail-cell"><span>المدينة</span><strong>${esc(d.cityName || "—")}</strong></div>
          <div class="usr-detail-cell"><span>طريقة الحساب</span><strong>${esc(methodLabel)}</strong></div>
          <div class="usr-detail-cell"><span>المذهب</span><strong>${esc(madhabLabel)}</strong></div>
          <div class="usr-detail-cell"><span>المؤذن المختار</span><strong>${esc(d.selectedAdhan || "—")}</strong></div>
          <div class="usr-detail-cell"><span>خلفية الأذان</span><strong>${esc(d.adhanWallpaper || "—")}</strong></div>
          <div class="usr-detail-cell"><span>صوت الأذان</span><strong>${esc(volPct)}</strong></div>
          <div class="usr-detail-cell"><span>تنبيه قبل الأذان</span><strong>${esc(d.preAdhanReminderMinutes ?? 15)} دقيقة</strong></div>
          <div class="usr-detail-cell"><span>تعديل الهجري</span><strong>${esc(d.hijriAdjustment ?? 0)} يوم</strong></div>
          <div class="usr-detail-cell"><span>مظهر التطبيق</span><strong>${esc(themeLabel)}</strong></div>
          <div class="usr-detail-cell"><span>تنسيق الوقت</span><strong>${d.is24HourFormat ? "24 ساعة" : "12 ساعة"}</strong></div>
          <div class="usr-detail-cell"><span>اللغة</span><strong>${esc(d.appLanguage || "ar")}</strong></div>
          <div class="usr-detail-cell"><span>الإشعارات</span><strong>${yesNo(d.notificationsEnabled)}</strong></div>
        </div>
      </div>

      <div class="adm-card">
        <div class="adm-card-head">
          <div>
            <h3>التنبيهات والمنبّهات</h3>
            <p>حالة منبّهات الصلاة والأذكار في جهازك</p>
          </div>
        </div>
        <div class="usr-detail-grid">
          <div class="usr-detail-cell"><span>منبّه الفجر</span><strong>${yesNo(d.fajrAlarmEnabled)}</strong></div>
          <div class="usr-detail-cell"><span>تنبيه الإقامة</span><strong>${yesNo(d.iqamaAlertEnabled)}</strong></div>
          <div class="usr-detail-cell"><span>سورة الكهف (الجمعة)</span><strong>${yesNo(d.fridayKahfEnabled)}</strong></div>
          <div class="usr-detail-cell"><span>أذكار الصباح</span><strong>${yesNo(d.morningAzkarEnabled)} (${esc(String(d.morningAzkarHour ?? 6).padStart(2, "0"))}:${esc(String(d.morningAzkarMinute ?? 0).padStart(2, "0"))})</strong></div>
          <div class="usr-detail-cell"><span>أذكار المساء</span><strong>${yesNo(d.eveningAzkarEnabled)} (${esc(String(d.eveningAzkarHour ?? 17).padStart(2, "0"))}:${esc(String(d.eveningAzkarMinute ?? 0).padStart(2, "0"))})</strong></div>
          <div class="usr-detail-cell"><span>اهتزاز أثناء الصلاة</span><strong>${yesNo(d.vibrateDuringPrayer)}</strong></div>
        </div>
      </div>

      <div class="adm-card">
        <div class="adm-card-head">
          <div>
            <h3>الملاحظات القرآنية المحفوظة (${noteEntries.length})</h3>
            <p>خواطرك وتأملاتك المسجلة أثناء التلاوة</p>
          </div>
        </div>
        ${notesHtml}
      </div>
    `;

    const reloadBtn = container.querySelector("#portalReloadUserDataBtn");
    if (reloadBtn) {
      reloadBtn.addEventListener("click", () => {
        renderUserDataView(container, user, setStatus);
        if (setStatus) setStatus("تم تحديث بياناتك من السحابة", "ok");
      });
    }
  } catch (err) {
    console.error("User data read error:", err);
    container.innerHTML = `
      <div class="adm-card" style="text-align:center; padding:32px 20px;">
        <h3 style="color:#fff; margin-bottom:8px;">تعذّر جلب بيانات حسابك</h3>
        <p style="color:#a9beb6; font-size:0.88rem; margin-bottom:18px;">تأكد من اتصال الإنترنت ثم أعد المحاولة.</p>
        <button type="button" class="p-btn gold" id="portalRetryUserBtn">إعادة المحاولة</button>
      </div>
    `;
    const btn = container.querySelector("#portalRetryUserBtn");
    if (btn) btn.addEventListener("click", () => renderUserDataView(container, user, setStatus));
  }
}
