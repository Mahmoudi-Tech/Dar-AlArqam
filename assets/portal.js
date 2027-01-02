// Main overlay controller for Dar Al-Arqam icon-triggered Account & Executive Admin Console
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
import { createAdminPortalController } from "./portal-admin.js?v=10";

const overlay = document.getElementById("portalOverlay");
const portalRoot = document.getElementById("portalRoot");
const navBtn = document.getElementById("portalNavBtn");

let adminCtrl = null;
let currentUser = null;
let adminViewingOwnData = false;
let isOpen = false;
let toastTimer = null;

const CLOSE_SVG = `<svg class="p-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
const LOGIN_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>`;
const SHIELD_SVG = `<svg class="p-ico p-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;
const LOGOUT_SVG = `<svg class="p-ico p-ico-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`;
const GOOGLE_SVG = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.11A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.6H1.26a12 12 0 0 0 0 10.8l4.01-3.11z"/><path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.6l4.01 3.11C6.22 6.86 8.87 4.75 12 4.75z"/></svg>`;

function getOrCreateToast() {
  let el = document.getElementById("portalToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "portalToast";
    el.className = "portal-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  return el;
}

function showStatus(text, type = "ok") {
  const el = getOrCreateToast();
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  if (!text) {
    el.className = "portal-toast";
    return;
  }
  el.className = `portal-toast show ${type}`;
  el.innerHTML = `
    <span>${esc(text)}</span>
    <button type="button" class="portal-toast-close" aria-label="إغلاق">×</button>
  `;
  el.querySelector(".portal-toast-close").addEventListener("click", () => showStatus(""));
  if (type !== "err") {
    toastTimer = setTimeout(() => {
      el.classList.remove("show");
    }, 4200);
  }
}

function cleanupAdmin() {
  if (adminCtrl) {
    adminCtrl.destroy();
    adminCtrl = null;
  }
}

function updateNavButton(user) {
  if (!navBtn) return;
  if (!user) {
    navBtn.classList.remove("is-admin", "is-signed-in");
    navBtn.setAttribute("aria-label", "تسجيل الدخول");
    navBtn.setAttribute("title", "تسجيل الدخول");
    navBtn.innerHTML = LOGIN_SVG;
    return;
  }
  const admin = isVerifiedAdmin(user);
  navBtn.classList.add("is-signed-in");
  navBtn.classList.toggle("is-admin", admin);
  const label = admin ? "لوحة التحكم" : "حسابي";
  navBtn.setAttribute("aria-label", label);
  navBtn.setAttribute("title", label);
  const hasPhoto = user.photoURL && /^https:\/\//.test(user.photoURL);
  const initial = esc((user.displayName || user.email || "U").slice(0, 1).toUpperCase());
  const avatar = hasPhoto
    ? `<img src="${esc(user.photoURL)}" alt="" class="nav-portal-avatar" referrerpolicy="no-referrer" />`
    : `<span class="nav-portal-avatar-letter">${initial}</span>`;
  navBtn.innerHTML = `${avatar}<span class="nav-portal-status-dot" aria-hidden="true"></span>`;
}

function openPortal() {
  if (!overlay) return;
  isOpen = true;
  renderCurrentView();
  overlay.classList.add("open");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("portal-lock-scroll");
}

function closePortal() {
  if (!overlay) return;
  isOpen = false;
  overlay.classList.remove("open");
  overlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("portal-lock-scroll");
}

function friendlyAuthError(err) {
  const code = err && err.code ? String(err.code) : "";
  const msg = err && err.message ? String(err.message) : "";
  const lower = (code + " " + msg).toLowerCase();
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "تم إلغاء نافذة تسجيل الدخول.";
  }
  if (code === "auth/popup-blocked") {
    return "المتصفح منع النافذة المنبثقة — يرجى السماح بها ثم المحاولة مجدداً.";
  }
  if (code === "auth/unauthorized-domain") {
    return `النطاق (${window.location.hostname}) غير مضاف في Authorized domains بإعدادات Firebase Authentication.`;
  }
  if (lower.includes("referer") || lower.includes("requests-from-referer") || lower.includes("api_key_http_referrer_blocked")) {
    return `النطاق (${window.location.hostname}) محظور في قيود مفتاح API بـ Google Cloud — أضِف https://${window.location.hostname}/* في Websites (HTTP referrers).`;
  }
  if (code === "auth/invalid-api-key" || lower.includes("api-key-not-valid") || lower.includes("api_key_invalid")) {
    return "مفتاح Firebase API غير صالح أو موقوف — تحقق من المفتاح في assets/portal-core.js وقيود الدومين في Google Cloud Console.";
  }
  if (code === "auth/operation-not-allowed") {
    return "تسجيل الدخول بحساب Google غير مفعّل في Firebase Authentication.";
  }
  if (code === "auth/web-storage-unsupported") {
    return "المتصفح يمنع التخزين المحلي المطلوب لتسجيل الدخول.";
  }
  if (code === "auth/network-request-failed") {
    return "تعذّر الاتصال بخدمة Google — تحقق من الإنترنت وحاول مرة أخرى.";
  }
  return code
    ? `تعذّر تسجيل الدخول بحساب Google حالياً (${code}).`
    : "تعذّر تسجيل الدخول بحساب Google حالياً.";
}

async function handleSignIn() {
  const btn = portalRoot && portalRoot.querySelector("#portalGoogleSignInBtn");
  if (btn) btn.disabled = true;
  try {
    await signInWithPopup(auth, googleProvider);
    showStatus("تم تسجيل الدخول بحساب Google بنجاح", "ok");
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
    showStatus("تم تسجيل الخروج بنجاح", "ok");
  } catch (err) {
    console.warn("Sign out error:", err);
    showStatus("تعذّر تسجيل الخروج.", "err");
  }
}

function renderSignedOut() {
  cleanupAdmin();
  if (!portalRoot) return;
  portalRoot.innerHTML = `
    <div class="portal-auth-window" role="document">
      <button type="button" class="portal-close-btn" id="portalCloseBtn" aria-label="إغلاق">${CLOSE_SVG}</button>
      <div class="portal-auth-emblem">
        <img src="assets/logo.png" alt="دار الأرقم" onerror="this.remove();" />
      </div>
      <h3>تسجيل الدخول</h3>
      <p>سجّل الدخول بحساب Google لعرض بياناتك المتزامنة من التطبيق أو فتح لوحة الإدارة الخاصة بالمشرف.</p>
      <button type="button" class="portal-google-btn" id="portalGoogleSignInBtn">
        ${GOOGLE_SVG}
        <span>المتابعة باستخدام Google</span>
      </button>
      <div class="portal-auth-foot">
        ${SHIELD_SVG}
        <span>مصادقة آمنة ومشفّرة عبر Google</span>
      </div>
    </div>
  `;
  portalRoot.querySelector("#portalCloseBtn").addEventListener("click", closePortal);
  portalRoot.querySelector("#portalGoogleSignInBtn").addEventListener("click", handleSignIn);
}

function renderPersonalWindow(user, isAdminSwitching) {
  cleanupAdmin();
  if (!portalRoot) return;
  const hasPhoto = user.photoURL && /^https:\/\//.test(user.photoURL);
  const initial = esc((user.displayName || user.email || "U").slice(0, 1).toUpperCase());
  const avatarHtml = hasPhoto
    ? `<img src="${esc(user.photoURL)}" alt="" class="usr-avatar" referrerpolicy="no-referrer" />`
    : `<div class="usr-avatar">${initial}</div>`;

  portalRoot.innerHTML = `
    <div class="usr-window" role="document">
      <header class="usr-header">
        <div class="usr-identity">
          ${avatarHtml}
          <div class="usr-meta">
            <h3>${esc(user.displayName || "مستخدم دار الأرقم")}</h3>
            <p>${esc(user.email || "")}</p>
          </div>
        </div>
        <div class="usr-header-actions">
          ${isAdminSwitching ? `
            <button type="button" class="p-btn gold sm" id="portalBackToAdminBtn">
              <span class="p-btn-text-hide">لوحة الإدارة</span>
            </button>
          ` : ""}
          <button type="button" class="p-btn danger sm" id="portalSignOutBtn" title="تسجيل الخروج">
            ${LOGOUT_SVG}
            <span class="p-btn-text-hide">خروج</span>
          </button>
          <button type="button" class="portal-close-btn" id="portalCloseBtn" aria-label="إغلاق">${CLOSE_SVG}</button>
        </div>
      </header>
      <div class="usr-body" id="portalUserBody"></div>
    </div>
  `;

  portalRoot.querySelector("#portalCloseBtn").addEventListener("click", closePortal);
  portalRoot.querySelector("#portalSignOutBtn").addEventListener("click", handleSignOut);
  const backBtn = portalRoot.querySelector("#portalBackToAdminBtn");
  if (backBtn) {
    backBtn.addEventListener("click", () => {
      adminViewingOwnData = false;
      renderCurrentView();
    });
  }
  renderUserDataView(portalRoot.querySelector("#portalUserBody"), user, showStatus);
}

function renderCurrentView() {
  if (!portalRoot) return;
  if (!currentUser) {
    renderSignedOut();
    return;
  }
  const admin = isVerifiedAdmin(currentUser);
  if (admin && !adminViewingOwnData) {
    cleanupAdmin();
    const initialTab = window.__pendingPortalAdminTab || "overview";
    window.__pendingPortalAdminTab = null;
    adminCtrl = createAdminPortalController(portalRoot, currentUser, showStatus, {
      initialTab,
      onClose: closePortal,
      onSignOut: handleSignOut,
      onSwitchToPersonal: () => {
        adminViewingOwnData = true;
        renderCurrentView();
      }
    });
  } else {
    renderPersonalWindow(currentUser, admin);
  }
}

if (navBtn) {
  navBtn.addEventListener("click", () => {
    if (isOpen) closePortal();
    else openPortal();
  });
}

if (overlay) {
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || e.target === portalRoot) {
      closePortal();
    }
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && isOpen) {
    closePortal();
  }
});

window.__openPortalAdminTab = (tabId) => {
  if (!currentUser || !isVerifiedAdmin(currentUser)) {
    openPortal();
    return;
  }
  adminViewingOwnData = false;
  if (isOpen && adminCtrl && typeof adminCtrl.switchTab === "function") {
    adminCtrl.switchTab(tabId);
    return;
  }
  window.__pendingPortalAdminTab = tabId || "overview";
  openPortal();
};

onAuthStateChanged(auth, (user) => {
  currentUser = user || null;
  updateNavButton(currentUser);
  if (typeof window.__setQuranAdminState === "function") {
    window.__setQuranAdminState(isVerifiedAdmin(currentUser));
  }
  if (isOpen) {
    renderCurrentView();
  } else if (!currentUser) {
    cleanupAdmin();
    adminViewingOwnData = false;
  }
});
