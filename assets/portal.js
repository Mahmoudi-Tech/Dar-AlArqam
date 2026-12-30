// Main entry point for Dar Al-Arqam Website Account & Admin Portal
import {
  auth,
  googleProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  isVerifiedAdmin,
  esc
} from "./portal-core.js";
import { renderUserDataView } from "./portal-user.js";
import { createAdminPortalController } from "./portal-admin.js";

const portalRoot = document.getElementById("portalRoot");
const navBtn = document.getElementById("portalNavBtn");
let adminCtrl = null;
let currentUser = null;
let adminViewingOwnData = false;
let currentStatus = null; // { text, type }

function cleanupAdmin() {
  if (adminCtrl) {
    adminCtrl.destroy();
    adminCtrl = null;
  }
}

function showStatus(text, type = "ok") {
  currentStatus = text ? { text, type } : null;
  const bar = portalRoot && portalRoot.querySelector("#portalStatusBanner");
  if (!bar) return;
  if (!text) {
    bar.className = "portal-status-banner";
    bar.innerHTML = "";
    return;
  }
  bar.className = "portal-status-banner show " + type;
  bar.innerHTML = `
    <span>${esc(text)}</span>
    <button type="button" class="portal-status-close" aria-label="إغلاق الرسالة">✕</button>
  `;
  const closeBtn = bar.querySelector(".portal-status-close");
  if (closeBtn) closeBtn.addEventListener("click", () => showStatus(""));
}

function updateNavButton(user) {
  if (!navBtn) return;
  if (!user) {
    navBtn.classList.remove("is-admin");
    navBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
      <span class="nav-portal-text">تسجيل الدخول</span>
    `;
    return;
  }
  const admin = isVerifiedAdmin(user);
  navBtn.classList.toggle("is-admin", admin);
  const avatar = user.photoURL && /^https:\/\//.test(user.photoURL)
    ? `<img src="${esc(user.photoURL)}" alt="" class="nav-portal-avatar" referrerpolicy="no-referrer" />`
    : `<span class="nav-portal-avatar" style="display:grid;place-items:center;font-size:0.75rem;">${esc((user.displayName || user.email || "U").slice(0, 1))}</span>`;
  navBtn.innerHTML = `${avatar}<span class="nav-portal-text">${admin ? "لوحة الأدمن" : "بياناتي"}</span>`;
}

function friendlyAuthError(err) {
  const code = err && err.code ? err.code : "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "تم إلغاء نافذة تسجيل الدخول.";
  }
  if (code === "auth/popup-blocked") {
    return "المتصفح منع نافذة Google المنبثقة. يرجى السماح بالنوافذ المنبثقة لهذا الموقع والمحاولة مجدداً.";
  }
  if (code === "auth/unauthorized-domain") {
    return "هذا النطاق (" + window.location.hostname + ") غير مضاف بعد في قائمة Authorized domains داخل إعدادات Firebase Authentication — أضفه ليعمل تسجيل الدخول بحساب Google فوراً.";
  }
  if (code === "auth/network-request-failed") {
    return "تعذّر الاتصال بخدمة Google. تحقق من اتصال الإنترنت وحاول مرة أخرى.";
  }
  return "تعذّر تسجيل الدخول بحساب Google حالياً. حاول مرة أخرى.";
}

async function handleSignIn() {
  const btn = portalRoot && portalRoot.querySelector("#portalGoogleSignInBtn");
  if (btn) btn.disabled = true;
  try {
    await signInWithPopup(auth, googleProvider);
    showStatus("تم تسجيل الدخول بحساب Google بنجاح ✅", "ok");
  } catch (err) {
    console.warn("Google Sign-In error:", err);
    showStatus(friendlyAuthError(err), "err");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleSignOut() {
  cleanupAdmin();
  adminViewingOwnData = false;
  try {
    await signOut(auth);
    showStatus("تم تسجيل الخروج بأمان.", "ok");
  } catch (err) {
    console.warn("Sign out error:", err);
    showStatus("تعذّر تسجيل الخروج.", "err");
  }
}

function renderSignedOut() {
  cleanupAdmin();
  if (!portalRoot) return;
  portalRoot.innerHTML = `
    <div class="portal-shell">
      <div class="portal-body">
        <div id="portalStatusBanner" class="portal-status-banner"></div>
        <div class="portal-signin-card">
          <div class="portal-signin-icon" aria-hidden="true">🔐</div>
          <h3>بوابة الحساب الشخصي ولوحة تحكم دار الأرقم</h3>
          <p>
            سجّل دخولك الآن باستخدام حساب <strong>Google (Gmail)</strong> الحقيقي —
            تُحدّد الصلاحيات تلقائياً وبأمان كامل من الخادم السحابي.
          </p>
          <div class="portal-split-hints">
            <div class="portal-hint-box">
              <strong>👤 لجميع المستخدمين</strong>
              <span>عند الدخول بأي إيميل Google، تظهر لك بياناتك المتزامنة من تطبيق الأندرويد فقط (آخر سورة، القارئ، التسبيح، ختمة رمضان، الملاحظات، وإعدادات الصلاة).</span>
            </div>
            <div class="portal-hint-box">
              <strong>👑 خاص بالأدمن فقط</strong>
              <span>عند الدخول ببريد الأدمن المعتمد عبر Google تُفتح لوحة التحكم الكاملة: رفع صور الشيوخ، إمساكية رمضان، التحديثات، الإشعارات، وإحصائيات الدول.</span>
            </div>
          </div>
          <button type="button" class="portal-google-btn" id="portalGoogleSignInBtn">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.11A12 12 0 0 0 12 24z"/>
              <path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.26a12 12 0 0 0 0 10.8l4.01-3.11z"/>
              <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.6l4.01 3.11C6.22 6.86 8.87 4.75 12 4.75z"/>
            </svg>
            <span>تسجيل الدخول بحساب Google</span>
          </button>
        </div>
      </div>
    </div>
  `;
  const btn = portalRoot.querySelector("#portalGoogleSignInBtn");
  if (btn) btn.addEventListener("click", handleSignIn);
  if (currentStatus) showStatus(currentStatus.text, currentStatus.type);
}

function renderSignedIn(user) {
  cleanupAdmin();
  if (!portalRoot) return;
  const admin = isVerifiedAdmin(user);
  const avatarHtml = user.photoURL && /^https:\/\//.test(user.photoURL)
    ? `<img src="${esc(user.photoURL)}" alt="" class="portal-avatar-lg" referrerpolicy="no-referrer" />`
    : `<div class="portal-avatar-lg">${esc((user.displayName || user.email || "U").slice(0, 1))}</div>`;

  portalRoot.innerHTML = `
    <div class="portal-shell">
      <div class="portal-topbar">
        <div class="portal-user-info">
          ${avatarHtml}
          <div class="portal-user-meta">
            <h3>${esc(user.displayName || "مستخدم دار الأرقم")}</h3>
            <p>${esc(user.email || "")}</p>
            <span class="portal-role-badge ${admin ? "admin" : "user"}">
              ${admin ? "👑 مشرف النظام المعتمد (صلاحيات كاملة)" : "👤 حساب مستخدم — بياناتك الشخصية فقط"}
            </span>
          </div>
        </div>
        <div class="portal-topbar-actions">
          ${admin ? `
            <button type="button" class="portal-btn ${adminViewingOwnData ? "gold" : "ghost"}" id="portalSwitchModeBtn">
              ${adminViewingOwnData ? "العودة للوحة تحكم الأدمن" : "عرض بياناتي في التطبيق"}
            </button>
          ` : ""}
          <button type="button" class="portal-btn danger" id="portalSignOutBtn">تسجيل الخروج</button>
        </div>
      </div>
      <div class="portal-body">
        <div id="portalStatusBanner" class="portal-status-banner"></div>
        <div id="portalContentArea"></div>
      </div>
    </div>
  `;

  portalRoot.querySelector("#portalSignOutBtn").addEventListener("click", handleSignOut);
  const switchBtn = portalRoot.querySelector("#portalSwitchModeBtn");
  if (switchBtn && admin) {
    switchBtn.addEventListener("click", () => {
      adminViewingOwnData = !adminViewingOwnData;
      renderSignedIn(user);
    });
  }

  const contentArea = portalRoot.querySelector("#portalContentArea");
  if (admin && !adminViewingOwnData) {
    adminCtrl = createAdminPortalController(contentArea, user, showStatus);
  } else {
    renderUserDataView(contentArea, user, showStatus);
  }

  if (currentStatus) showStatus(currentStatus.text, currentStatus.type);
}

if (navBtn) {
  navBtn.addEventListener("click", () => {
    const sec = document.getElementById("portal");
    if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

onAuthStateChanged(auth, (user) => {
  currentUser = user || null;
  updateNavButton(currentUser);
  if (currentUser) {
    renderSignedIn(currentUser);
  } else {
    renderSignedOut();
  }
});
