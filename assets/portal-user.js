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

export async function renderUserDataView(container, user, setStatus) {
  container.innerHTML = `<div class="portal-empty">جارٍ جلب بياناتك المتزامنة من تطبيق دار الأرقم...</div>`;

  try {
    const profileRef = doc(db, "users", user.uid);
    const backupRef = doc(db, "users", user.uid, "backups", "latest");
    const [profileSnap, backupSnap] = await Promise.all([
      getDoc(profileRef),
      getDoc(backupRef)
    ]);

    if (!backupSnap.exists()) {
      container.innerHTML = `
        <div class="portal-card" style="text-align:center; padding: 2rem 1.2rem;">
          <h4>مرحباً ${esc(user.displayName || "بك في دار الأرقم")} 🌿</h4>
          <p class="portal-card-sub" style="max-width:520px; margin:0.5rem auto 1rem;">
            لم يتم العثور على نسخة احتياطية سحابية لحسابك (${esc(user.email)}) بعد.
            افتح تطبيق دار الأرقم وسجّل دخولك بنفس حساب Google من شاشة «حسابي والمزامنة السحابية» واضغط «حفظ نسخة احتياطية»، ثم اضغط «تحديث» هنا لتظهر بياناتك فوراً.
          </p>
          <button type="button" class="portal-btn gold" id="portalReloadUserDataBtn">↻ تحديث البيانات الآن</button>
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
    const readPosText = surahIdx > 0 ? `سورة رقم ${surahIdx} • آية ${ayahIdx}` : "لم تبدأ بعد";
    const methodLabel = METHOD_LABELS[d.calculationMethod] || d.calculationMethod || "—";
    const madhabLabel = MADHAB_LABELS[d.madhab] || d.madhab || "—";
    const themeLabel = THEME_LABELS[Number(d.themeMode)] || "تلقائي";
    const volPct = typeof d.adhanVolume === "number" ? `${Math.round(d.adhanVolume * 100)}%` : "—";
    const yesNo = (v) => (v ? "مفعّل ✓" : "متوقف");

    const notesHtml = noteEntries.length
      ? `<div class="portal-notes-list">${noteEntries.map(([key, txt]) => {
          const parts = String(key).split("_");
          const label = parts.length === 2 ? `سورة ${parts[0]} • آية ${parts[1]}` : key;
          return `<div class="portal-note-card"><small>${esc(label)}</small><div>${esc(txt)}</div></div>`;
        }).join("")}</div>`
      : `<div class="portal-empty" style="padding:1rem;">لا توجد ملاحظات قرآنية محفوظة في نسختك الاحتياطية حتى الآن.</div>`;

    container.innerHTML = `
      <div class="portal-card" style="background:linear-gradient(135deg, rgba(14,78,70,0.45), rgba(6,28,24,0.85));">
        <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">
          <div>
            <h4>بياناتك الشخصية المتزامنة من التطبيق ☁️</h4>
            <p class="portal-card-sub" style="margin:0;">
              ${esc(d.backupSummary || "النسخة السحابية الخاصة بحسابك")} • آخر مزامنة: ${esc(lastSync)}
            </p>
          </div>
          <button type="button" class="portal-btn" id="portalReloadUserDataBtn">↻ تحديث بياناتي</button>
        </div>
      </div>

      <div class="portal-kpi-grid">
        <div class="portal-kpi">
          <div class="portal-kpi-label">📖 موضع القراءة</div>
          <div class="portal-kpi-val" style="font-size:1.18rem;">${esc(readPosText)}</div>
          <div class="portal-kpi-sub">آخر علامة توقف</div>
        </div>
        <div class="portal-kpi">
          <div class="portal-kpi-label">🎧 آخر استماع</div>
          <div class="portal-kpi-val" style="font-size:1.1rem;">${esc(d.lastPlayedSurahName || "—")}</div>
          <div class="portal-kpi-sub">${esc(d.lastPlayedReciterName || "لم يُحدّد قارئ")}</div>
        </div>
        <div class="portal-kpi">
          <div class="portal-kpi-label">📿 عداد التسبيح</div>
          <div class="portal-kpi-val">${esc(d.tasbihCount ?? 0)}</div>
          <div class="portal-kpi-sub">محفوظ سحابياً</div>
        </div>
        <div class="portal-kpi">
          <div class="portal-kpi-label">🌙 ختمة رمضان</div>
          <div class="portal-kpi-val">${esc(d.readJuzCount ?? 0)} / 30</div>
          <div class="portal-kpi-sub">أيام الصيام: ${esc(d.fastDaysCount ?? 0)}</div>
        </div>
      </div>

      <div class="portal-card">
        <h4>الموقع ومواقيت الصلاة والإعدادات</h4>
        <div class="user-detail-grid" style="margin-top:0.75rem;">
          <div class="user-detail-cell"><span>📍 المدينة</span><strong>${esc(d.cityName || "—")}</strong></div>
          <div class="user-detail-cell"><span>🕌 طريقة الحساب</span><strong>${esc(methodLabel)}</strong></div>
          <div class="user-detail-cell"><span>⚖️ المذهب</span><strong>${esc(madhabLabel)}</strong></div>
          <div class="user-detail-cell"><span>🔊 المؤذن المختار</span><strong>${esc(d.selectedAdhan || "—")}</strong></div>
          <div class="user-detail-cell"><span>🖼️ خلفية الأذان</span><strong>${esc(d.adhanWallpaper || "—")}</strong></div>
          <div class="user-detail-cell"><span>🎚️ مستوى صوت الأذان</span><strong>${esc(volPct)}</strong></div>
          <div class="user-detail-cell"><span>⏰ تنبيه قبل الأذان</span><strong>${esc(d.preAdhanReminderMinutes ?? 15)} دقيقة</strong></div>
          <div class="user-detail-cell"><span>🌙 تعديل التاريخ الهجري</span><strong>${esc(d.hijriAdjustment ?? 0)} يوم</strong></div>
          <div class="user-detail-cell"><span>🎨 مظهر التطبيق</span><strong>${esc(themeLabel)}</strong></div>
          <div class="user-detail-cell"><span>🕰️ تنسيق الوقت</span><strong>${d.is24HourFormat ? "24 ساعة" : "12 ساعة"}</strong></div>
          <div class="user-detail-cell"><span>🌐 اللغة</span><strong>${esc(d.appLanguage || "ar")}</strong></div>
          <div class="user-detail-cell"><span>🔔 الإشعارات</span><strong>${yesNo(d.notificationsEnabled)}</strong></div>
        </div>
      </div>

      <div class="portal-card">
        <h4>التنبيهات والمنبّهات المفعّلة</h4>
        <div class="user-detail-grid" style="margin-top:0.75rem;">
          <div class="user-detail-cell"><span>🌅 منبّه الفجر</span><strong>${yesNo(d.fajrAlarmEnabled)}</strong></div>
          <div class="user-detail-cell"><span>⏱️ تنبيه الإقامة</span><strong>${yesNo(d.iqamaAlertEnabled)}</strong></div>
          <div class="user-detail-cell"><span>📖 سورة الكهف (الجمعة)</span><strong>${yesNo(d.fridayKahfEnabled)}</strong></div>
          <div class="user-detail-cell"><span>☀️ أذكار الصباح</span><strong>${yesNo(d.morningAzkarEnabled)} (${esc(String(d.morningAzkarHour ?? 6).padStart(2, "0"))}:${esc(String(d.morningAzkarMinute ?? 0).padStart(2, "0"))})</strong></div>
          <div class="user-detail-cell"><span>🌇 أذكار المساء</span><strong>${yesNo(d.eveningAzkarEnabled)} (${esc(String(d.eveningAzkarHour ?? 17).padStart(2, "0"))}:${esc(String(d.eveningAzkarMinute ?? 0).padStart(2, "0"))})</strong></div>
          <div class="user-detail-cell"><span>📳 اهتزاز أثناء الصلاة</span><strong>${yesNo(d.vibrateDuringPrayer)}</strong></div>
        </div>
      </div>

      <div class="portal-card">
        <h4>📝 ملاحظاتك القرآنية المحفوظة (${noteEntries.length})</h4>
        <div style="margin-top:0.65rem;">${notesHtml}</div>
      </div>
    `;

    const reloadBtn = container.querySelector("#portalReloadUserDataBtn");
    if (reloadBtn) {
      reloadBtn.addEventListener("click", () => {
        renderUserDataView(container, user, setStatus);
        if (setStatus) setStatus("تم تحديث بياناتك من السحابة بنجاح ✅", "ok");
      });
    }
  } catch (err) {
    console.error("User data read error:", err);
    container.innerHTML = `
      <div class="portal-card">
        <h4>تعذّر جلب بيانات حسابك</h4>
        <p class="portal-card-sub">تأكد من اتصالك بالإنترنت ثم أعد المحاولة.</p>
        <button type="button" class="portal-btn gold" id="portalRetryUserBtn">إعادة المحاولة</button>
      </div>
    `;
    const btn = container.querySelector("#portalRetryUserBtn");
    if (btn) btn.addEventListener("click", () => renderUserDataView(container, user, setStatus));
  }
}
