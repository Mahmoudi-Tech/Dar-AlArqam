/* ==========================================================================
   Dar Al-Arqam — Executive Web Admin Console & Account Modal System (v2)
   Royal Emerald & Burnished Gold • Full RTL SaaS Window Architecture
   ========================================================================== */

:root {
  --p-bg-backdrop: rgba(2, 10, 7, 0.78);
  --p-bg-shell: #051610;
  --p-bg-sidebar: #04110c;
  --p-bg-topbar: rgba(6, 23, 17, 0.92);
  --p-bg-surface: #082018;
  --p-bg-surface-2: #0c2b20;
  --p-bg-input: #05150f;
  --p-bg-hover: rgba(212, 175, 55, 0.08);
  --p-border: rgba(212, 175, 55, 0.16);
  --p-border-strong: rgba(212, 175, 55, 0.36);
  --p-border-subtle: rgba(255, 255, 255, 0.07);
  --p-gold: #d4af37;
  --p-gold-light: #f3d982;
  --p-gold-soft: rgba(212, 175, 55, 0.14);
  --p-emerald: #18a56d;
  --p-emerald-light: #4ce5a4;
  --p-emerald-soft: rgba(24, 165, 109, 0.16);
  --p-danger: #e25d66;
  --p-danger-soft: rgba(226, 93, 102, 0.14);
  --p-warn: #f0b44a;
  --p-warn-soft: rgba(240, 180, 74, 0.14);
  --p-text: #faf6ee;
  --p-text-secondary: #c5d4cd;
  --p-text-muted: #84a096;
  --p-shadow-window: 0 32px 90px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(212, 175, 55, 0.22);
  --p-shadow-card: 0 10px 28px rgba(0, 0, 0, 0.26);
  --p-radius-xl: 24px;
  --p-radius-lg: 18px;
  --p-radius-md: 12px;
  --p-radius-sm: 9px;
}

/* ========== Navbar Icon-Only Login / Account Button ========== */
.nav-portal-icon-btn {
  position: relative;
  width: 42px;
  height: 42px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid rgba(212, 175, 55, 0.36);
  background: linear-gradient(145deg, rgba(14, 52, 38, 0.9), rgba(6, 23, 17, 0.95));
  color: var(--p-gold-light);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 0.2s ease, border-color 0.22s ease, box-shadow 0.22s ease, background 0.22s ease;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.28);
}

.nav-portal-icon-btn:hover {
  transform: translateY(-1px);
  border-color: var(--p-gold-light);
  background: linear-gradient(145deg, rgba(22, 74, 54, 0.96), rgba(10, 34, 25, 0.98));
  box-shadow: 0 6px 22px rgba(212, 175, 55, 0.28);
  color: #fff;
}

.nav-portal-icon-btn:active {
  transform: scale(0.95);
}

.nav-portal-icon-btn.is-signed-in {
  border-color: rgba(76, 229, 164, 0.65);
  box-shadow: 0 0 0 2px rgba(24, 165, 109, 0.2), 0 6px 18px rgba(0, 0, 0, 0.35);
}

.nav-portal-icon-btn.is-admin {
  border-color: var(--p-gold-light);
  box-shadow: 0 0 0 2px rgba(212, 175, 55, 0.28), 0 6px 20px rgba(212, 175, 55, 0.26);
}

.nav-portal-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

.nav-portal-avatar-letter {
  font-size: 0.95rem;
  font-weight: 800;
  color: var(--p-gold-light);
  line-height: 1;
}

.nav-portal-status-dot {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #22d38a;
  border: 2px solid #04140f;
  box-shadow: 0 0 8px rgba(34, 211, 138, 0.7);
}

.nav-portal-icon-btn.is-admin .nav-portal-status-dot {
  background: var(--p-gold-light);
  box-shadow: 0 0 10px rgba(243, 217, 130, 0.85);
}

/* ========== Full-Screen Portal Overlay ========== */
body.portal-lock-scroll {
  overflow: hidden !important;
}

.portal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: var(--p-bg-backdrop);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity 0.26s ease, visibility 0.26s ease;
  font-family: 'Tajawal', system-ui, -apple-system, sans-serif;
  direction: rtl;
  color: var(--p-text);
}

.portal-overlay.open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
}

.portal-root {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

/* Shared Close Button */
.portal-close-btn {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  border: 1px solid var(--p-border-subtle);
  background: rgba(255, 255, 255, 0.04);
  color: var(--p-text-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
}

.portal-close-btn:hover {
  background: rgba(226, 93, 102, 0.16);
  border-color: rgba(226, 93, 102, 0.45);
  color: #ffd7da;
  transform: scale(1.04);
}

/* Shared Icon Helper */
.p-ico {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  display: block;
}

.p-ico-sm {
  width: 15px;
  height: 15px;
}

/* ========== Floating Toast Notification ========== */
.portal-toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%) translateY(18px);
  z-index: 1200;
  min-width: 260px;
  max-width: min(560px, 92vw);
  padding: 12px 16px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.5;
  box-shadow: 0 18px 42px rgba(0, 0, 0, 0.55);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  border: 1px solid var(--p-border-strong);
  background: #0a261c;
  color: #fff;
}

.portal-toast.show {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
  pointer-events: auto;
}

.portal-toast.ok {
  background: linear-gradient(135deg, #0b3325, #072219);
  border-color: rgba(76, 229, 164, 0.5);
  color: #d8ffed;
}

.portal-toast.err {
  background: linear-gradient(135deg, #3a1418, #220b0e);
  border-color: rgba(226, 93, 102, 0.55);
  color: #ffe0e3;
}

.portal-toast.warn {
  background: linear-gradient(135deg, #382a0e, #211807);
  border-color: rgba(240, 180, 74, 0.55);
  color: #ffedc2;
}

.portal-toast-close {
  background: transparent;
  border: none;
  color: inherit;
  opacity: 0.7;
  cursor: pointer;
  padding: 4px;
  font-size: 1rem;
  line-height: 1;
  border-radius: 6px;
}

.portal-toast-close:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.1);
}

/* ========== Shared Buttons ========== */
.p-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 16px;
  border-radius: 10px;
  border: 1px solid var(--p-border-strong);
  background: rgba(16, 56, 42, 0.72);
  color: var(--p-text);
  font-family: inherit;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.16s ease, background 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease;
}

.p-btn:hover:not(:disabled) {
  background: rgba(24, 78, 59, 0.88);
  border-color: var(--p-gold-light);
  color: #fff;
  transform: translateY(-1px);
}

.p-btn:active:not(:disabled) {
  transform: translateY(0);
}

.p-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.p-btn.gold {
  background: linear-gradient(135deg, #f4db86 0%, #d4af37 58%, #b3871d 100%);
  border-color: rgba(255, 238, 178, 0.7);
  color: #061b13;
  box-shadow: 0 8px 22px rgba(212, 175, 55, 0.25);
}

.p-btn.gold:hover:not(:disabled) {
  box-shadow: 0 10px 26px rgba(212, 175, 55, 0.38);
  color: #04120c;
}

.p-btn.ghost {
  background: rgba(255, 255, 255, 0.04);
  border-color: var(--p-border-subtle);
  color: var(--p-text-secondary);
}

.p-btn.ghost:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.09);
  border-color: var(--p-border-strong);
  color: #fff;
}

.p-btn.danger {
  background: var(--p-danger-soft);
  border-color: rgba(226, 93, 102, 0.36);
  color: #ffb8be;
}

.p-btn.danger:hover:not(:disabled) {
  background: rgba(226, 93, 102, 0.24);
  border-color: rgba(226, 93, 102, 0.7);
  color: #fff;
}

.p-btn.sm {
  min-height: 34px;
  padding: 0 12px;
  font-size: 0.82rem;
  border-radius: 9px;
}

.p-btn.icon-only {
  width: 38px;
  min-height: 38px;
  padding: 0;
}

/* ========== Sign-In Modal Window ========== */
.portal-auth-window {
  position: relative;
  width: min(440px, 100%);
  border-radius: var(--p-radius-xl);
  background:
    radial-gradient(circle at 50% 0%, rgba(212, 175, 55, 0.14), transparent 55%),
    linear-gradient(165deg, #0a281d 0%, #051610 65%, #04100b 100%);
  box-shadow: var(--p-shadow-window);
  padding: 36px 32px 30px;
  text-align: center;
  transform: translateY(16px) scale(0.97);
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.portal-overlay.open .portal-auth-window {
  transform: translateY(0) scale(1);
}

.portal-auth-window .portal-close-btn {
  position: absolute;
  top: 16px;
  left: 16px;
}

.portal-auth-emblem {
  width: 68px;
  height: 68px;
  margin: 0 auto 18px;
  border-radius: 20px;
  background: linear-gradient(145deg, rgba(212, 175, 55, 0.18), rgba(24, 165, 109, 0.18));
  border: 1px solid rgba(243, 217, 130, 0.42);
  display: grid;
  place-items: center;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}

.portal-auth-emblem img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.portal-auth-window h3 {
  font-size: 1.4rem;
  font-weight: 800;
  color: #fff;
  margin-bottom: 8px;
}

.portal-auth-window p {
  color: var(--p-text-secondary);
  font-size: 0.93rem;
  line-height: 1.7;
  margin-bottom: 24px;
}

.portal-google-btn {
  width: 100%;
  min-height: 50px;
  border-radius: 13px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: #ffffff;
  color: #1c2420;
  font-family: inherit;
  font-size: 0.96rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  cursor: pointer;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.32);
  transition: transform 0.18s ease, box-shadow 0.2s ease, opacity 0.2s ease;
}

.portal-google-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.42);
}

.portal-google-btn:disabled {
  opacity: 0.65;
  cursor: wait;
}

.portal-auth-foot {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--p-border-subtle);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 0.8rem;
  color: var(--p-text-muted);
}

/* ========== Executive Full-Screen Admin Console Window ========== */
.adm-window {
  width: min(1440px, 100%);
  height: min(92vh, 960px);
  border-radius: var(--p-radius-xl);
  background: var(--p-bg-shell);
  box-shadow: var(--p-shadow-window);
  display: grid;
  grid-template-columns: 268px minmax(0, 1fr);
  overflow: hidden;
  position: relative;
  transform: translateY(14px) scale(0.985);
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.portal-overlay.open .adm-window {
  transform: translateY(0) scale(1);
}

/* Sidebar */
.adm-sidebar {
  background: linear-gradient(180deg, #04130d 0%, #030e0a 100%);
  border-left: 1px solid var(--p-border);
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  z-index: 20;
}

.adm-brand {
  height: 70px;
  padding: 0 20px;
  border-bottom: 1px solid var(--p-border-subtle);
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.adm-brand-logo {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  border: 1px solid rgba(243, 217, 130, 0.5);
  background: linear-gradient(145deg, #104231, #061d15);
  overflow: hidden;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.adm-brand-logo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.adm-brand-text strong {
  display: block;
  font-size: 0.98rem;
  font-weight: 800;
  color: #fff;
  line-height: 1.25;
}

.adm-brand-text span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--p-emerald-light);
}

.adm-brand-text span::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--p-emerald-light);
  box-shadow: 0 0 8px rgba(76, 229, 164, 0.8);
}

.adm-nav-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 18px 14px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.adm-nav-group-label {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--p-text-muted);
  padding: 0 12px 6px;
  letter-spacing: 0.02em;
}

.adm-nav-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.adm-nav-item {
  width: 100%;
  min-height: 44px;
  padding: 0 12px;
  border-radius: 11px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--p-text-secondary);
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 11px;
  cursor: pointer;
  text-align: right;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
}

.adm-nav-item:hover {
  background: rgba(255, 255, 255, 0.04);
  color: #fff;
}

.adm-nav-item.active {
  background: linear-gradient(90deg, rgba(212, 175, 55, 0.06) 0%, rgba(212, 175, 55, 0.18) 100%);
  border-color: rgba(212, 175, 55, 0.3);
  color: var(--p-gold-light);
  font-weight: 700;
}

.adm-nav-badge {
  margin-right: auto;
  min-width: 22px;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: var(--p-text-secondary);
  font-size: 0.72rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.adm-nav-item.active .adm-nav-badge {
  background: rgba(212, 175, 55, 0.25);
  color: var(--p-gold-light);
}

/* Sidebar Footer Profile */
.adm-sidebar-footer {
  padding: 14px;
  border-top: 1px solid var(--p-border-subtle);
  background: rgba(3, 12, 9, 0.7);
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex-shrink: 0;
}

.adm-profile-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--p-border-subtle);
}

.adm-profile-chip img,
.adm-profile-fallback {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  object-fit: cover;
  border: 1.5px solid var(--p-gold-light);
  flex-shrink: 0;
}

.adm-profile-fallback {
  display: grid;
  place-items: center;
  background: rgba(212, 175, 55, 0.16);
  color: var(--p-gold-light);
  font-weight: 800;
  font-size: 0.95rem;
}

.adm-profile-meta {
  min-width: 0;
  flex: 1;
}

.adm-profile-meta strong {
  display: block;
  font-size: 0.85rem;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-profile-meta span {
  display: block;
  font-size: 0.73rem;
  color: var(--p-gold-light);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-footer-actions {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
}

/* Main Area */
.adm-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  overflow: hidden;
  background:
    radial-gradient(ellipse 700px 360px at 85% 0%, rgba(24, 165, 109, 0.08), transparent 60%),
    radial-gradient(ellipse 600px 320px at 10% 100%, rgba(212, 175, 55, 0.06), transparent 60%),
    var(--p-bg-shell);
}

.adm-topbar {
  height: 70px;
  padding: 0 28px;
  border-bottom: 1px solid var(--p-border-subtle);
  background: var(--p-bg-topbar);
  backdrop-filter: blur(12px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
}

.adm-topbar-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.adm-mobile-menu-btn {
  display: none;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: 1px solid var(--p-border-subtle);
  background: rgba(255, 255, 255, 0.04);
  color: var(--p-gold-light);
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.adm-topbar-title h2 {
  font-size: 1.18rem;
  font-weight: 800;
  color: #fff;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-topbar-title p {
  font-size: 0.78rem;
  color: var(--p-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-topbar-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.adm-live-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  background: var(--p-emerald-soft);
  border: 1px solid rgba(76, 229, 164, 0.3);
  color: var(--p-emerald-light);
  font-size: 0.78rem;
  font-weight: 700;
  white-space: nowrap;
}

.adm-live-pill::before {
  content: "";
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--p-emerald-light);
  animation: pPulse 2s infinite;
}

@keyframes pPulse {
  0% { box-shadow: 0 0 0 0 rgba(76, 229, 164, 0.6); }
  70% { box-shadow: 0 0 0 7px rgba(76, 229, 164, 0); }
  100% { box-shadow: 0 0 0 0 rgba(76, 229, 164, 0); }
}

.adm-workspace {
  flex: 1;
  overflow-y: auto;
  padding: 26px 28px 40px;
  scroll-behavior: smooth;
}

.adm-workspace::-webkit-scrollbar,
.adm-nav-scroll::-webkit-scrollbar,
.usr-body::-webkit-scrollbar {
  width: 8px;
}

.adm-workspace::-webkit-scrollbar-track,
.adm-nav-scroll::-webkit-scrollbar-track,
.usr-body::-webkit-scrollbar-track {
  background: transparent;
}

.adm-workspace::-webkit-scrollbar-thumb,
.adm-nav-scroll::-webkit-scrollbar-thumb,
.usr-body::-webkit-scrollbar-thumb {
  background: rgba(212, 175, 55, 0.22);
  border-radius: 999px;
}

.adm-workspace::-webkit-scrollbar-thumb:hover,
.adm-nav-scroll::-webkit-scrollbar-thumb:hover,
.usr-body::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 175, 55, 0.38);
}

/* Mobile Sidebar Backdrop */
.adm-sidebar-backdrop {
  display: none;
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  z-index: 15;
}

/* ========== Cards & Section Grid System ========== */
.adm-stack {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.adm-card {
  background: linear-gradient(160deg, rgba(10, 34, 25, 0.92), rgba(7, 25, 19, 0.96));
  border: 1px solid var(--p-border);
  border-radius: var(--p-radius-lg);
  padding: 22px;
  box-shadow: var(--p-shadow-card);
}

.adm-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--p-border-subtle);
}

.adm-card-head h3 {
  font-size: 1.04rem;
  font-weight: 800;
  color: #fff;
  line-height: 1.3;
  display: flex;
  align-items: center;
  gap: 8px;
}

.adm-card-head p {
  font-size: 0.83rem;
  color: var(--p-text-muted);
  margin-top: 3px;
}

.adm-card-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--p-border-subtle);
}

/* KPI Grid */
.adm-kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.adm-kpi-grid.cols-4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.adm-kpi {
  background: linear-gradient(155deg, rgba(12, 42, 31, 0.9), rgba(6, 23, 17, 0.95));
  border: 1px solid var(--p-border);
  border-radius: var(--p-radius-lg);
  padding: 18px 20px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  transition: border-color 0.2s ease, transform 0.2s ease;
}

.adm-kpi:hover {
  border-color: var(--p-border-strong);
  transform: translateY(-2px);
}

.adm-kpi-content {
  min-width: 0;
}

.adm-kpi-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--p-text-muted);
  margin-bottom: 6px;
}

.adm-kpi-val {
  font-size: 1.65rem;
  font-weight: 900;
  color: #fff;
  line-height: 1.15;
}

.adm-kpi-val.sm {
  font-size: 1.15rem;
}

.adm-kpi-sub {
  margin-top: 6px;
  font-size: 0.78rem;
  color: var(--p-text-secondary);
}

.adm-kpi-icon {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  background: var(--p-gold-soft);
  border: 1px solid rgba(212, 175, 55, 0.28);
  color: var(--p-gold-light);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.adm-kpi-icon.emerald {
  background: var(--p-emerald-soft);
  border-color: rgba(76, 229, 164, 0.28);
  color: var(--p-emerald-light);
}

/* Status Pills */
.adm-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 700;
  white-space: nowrap;
}

.adm-pill.ok {
  background: var(--p-emerald-soft);
  border: 1px solid rgba(76, 229, 164, 0.34);
  color: var(--p-emerald-light);
}

.adm-pill.gold {
  background: var(--p-gold-soft);
  border: 1px solid rgba(212, 175, 55, 0.36);
  color: var(--p-gold-light);
}

.adm-pill.muted {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--p-border-subtle);
  color: var(--p-text-muted);
}

.adm-pill.danger {
  background: var(--p-danger-soft);
  border: 1px solid rgba(226, 93, 102, 0.36);
  color: #ffb8be;
}

/* Overview Bottom Two-Column Grid */
.adm-two-col {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.adm-sheikh-split {
  display: grid;
  grid-template-columns: minmax(320px, 410px) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}

.adm-quick-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.adm-quick-tile {
  padding: 16px;
  border-radius: 14px;
  border: 1px solid var(--p-border-subtle);
  background: rgba(255, 255, 255, 0.025);
  color: var(--p-text);
  font-family: inherit;
  text-align: right;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: background 0.18s ease, border-color 0.18s ease, transform 0.18s ease;
}

.adm-quick-tile:hover {
  background: var(--p-hover);
  border-color: var(--p-border-strong);
  transform: translateY(-2px);
}

.adm-quick-tile .adm-kpi-icon {
  width: 40px;
  height: 40px;
  border-radius: 11px;
}

.adm-quick-tile strong {
  display: block;
  font-size: 0.9rem;
  color: #fff;
}

.adm-quick-tile span {
  display: block;
  font-size: 0.76rem;
  color: var(--p-text-muted);
  margin-top: 2px;
}

/* ========== Forms ========== */
.adm-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.adm-form-grid.cols-3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.adm-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.adm-field.full {
  grid-column: 1 / -1;
}

.adm-field label {
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--p-text-secondary);
}

.adm-input,
.adm-select,
.adm-textarea {
  width: 100%;
  min-height: 42px;
  padding: 0 13px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.11);
  background: var(--p-bg-input);
  color: #fff;
  font-family: inherit;
  font-size: 0.9rem;
  outline: none;
  transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}

.adm-textarea {
  min-height: 92px;
  padding: 11px 13px;
  resize: vertical;
  line-height: 1.6;
}

.adm-input::placeholder,
.adm-textarea::placeholder {
  color: rgba(132, 160, 150, 0.65);
}

.adm-input:focus,
.adm-select:focus,
.adm-textarea:focus {
  border-color: var(--p-gold);
  box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.16);
  background: #061b13;
}

/* Toggle Switch Row */
.adm-switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--p-border-subtle);
}

.adm-switch-row strong {
  display: block;
  font-size: 0.92rem;
  color: #fff;
}

.adm-switch-row span {
  display: block;
  font-size: 0.78rem;
  color: var(--p-text-muted);
  margin-top: 2px;
}

.adm-toggle {
  position: relative;
  display: inline-block;
  width: 48px;
  height: 26px;
  flex-shrink: 0;
  cursor: pointer;
}

.adm-toggle input {
  opacity: 0;
  width: 0;
  height: 0;
}

.adm-toggle-slider {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.12);
  transition: background 0.22s ease, border-color 0.22s ease;
}

.adm-toggle-slider::after {
  content: "";
  position: absolute;
  top: 2px;
  right: 2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.35);
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}

.adm-toggle input:checked + .adm-toggle-slider {
  background: linear-gradient(135deg, #1db479, #127a51);
  border-color: rgba(243, 217, 130, 0.65);
}

.adm-toggle input:checked + .adm-toggle-slider::after {
  transform: translateX(-22px);
}

/* ========== Sheikhs Upload Zone & Grid ========== */
.adm-upload-zone {
  margin-bottom: 16px;
  padding: 16px;
  border-radius: 14px;
  border: 1.5px dashed rgba(212, 175, 55, 0.38);
  background: rgba(212, 175, 55, 0.04);
  display: flex;
  align-items: center;
  gap: 16px;
}

.adm-sheikh-preview {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--p-gold-light);
  background: linear-gradient(145deg, #104231, #061c14);
  color: var(--p-gold-light);
  font-size: 1.55rem;
  font-weight: 800;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.35);
}

.adm-upload-meta {
  min-width: 0;
  flex: 1;
}

.adm-upload-meta strong {
  display: block;
  font-size: 0.9rem;
  color: #fff;
}

.adm-upload-meta p {
  font-size: 0.77rem;
  color: var(--p-text-muted);
  margin: 3px 0 10px;
  line-height: 1.45;
}

.adm-upload-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.adm-sheikh-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(228px, 1fr));
  gap: 14px;
}

.adm-sheikh-card {
  padding: 15px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.028);
  border: 1px solid var(--p-border-subtle);
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: border-color 0.18s ease, background 0.18s ease, transform 0.18s ease;
}

.adm-sheikh-card:hover {
  border-color: var(--p-border-strong);
  background: rgba(212, 175, 55, 0.045);
  transform: translateY(-2px);
}

.adm-sheikh-card-head {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.adm-sheikh-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  object-fit: cover;
  border: 1.5px solid rgba(243, 217, 130, 0.55);
  background: #0d3627;
  color: var(--p-gold-light);
  display: grid;
  place-items: center;
  font-weight: 800;
  font-size: 1.1rem;
  flex-shrink: 0;
}

.adm-sheikh-info {
  min-width: 0;
  flex: 1;
}

.adm-sheikh-info strong {
  display: block;
  font-size: 0.9rem;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-sheikh-info span {
  display: block;
  font-size: 0.76rem;
  color: var(--p-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.adm-sheikh-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.adm-search-wrap {
  position: relative;
  min-width: 220px;
  max-width: 300px;
  flex: 1;
}

.adm-search-wrap .p-ico {
  position: absolute;
  top: 50%;
  right: 12px;
  transform: translateY(-50%);
  color: var(--p-text-muted);
  pointer-events: none;
}

.adm-search-wrap .adm-input {
  padding-right: 38px;
  min-height: 38px;
  font-size: 0.85rem;
}

/* ========== Ramadan Live Preview Strip ========== */
.adm-ramadan-preview {
  padding: 16px 20px;
  border-radius: 14px;
  background:
    radial-gradient(circle at 8% 50%, rgba(212, 175, 55, 0.16), transparent 55%),
    linear-gradient(135deg, rgba(16, 62, 46, 0.85), rgba(6, 25, 18, 0.95));
  border: 1px solid rgba(243, 217, 130, 0.35);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.adm-ramadan-preview strong {
  font-size: 0.95rem;
  color: var(--p-gold-light);
}

.adm-ramadan-preview p {
  font-size: 0.84rem;
  color: var(--p-text-secondary);
  margin-top: 2px;
}

/* ========== Template Chips ========== */
.adm-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 14px;
}

.adm-chip {
  min-height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--p-border);
  background: rgba(255, 255, 255, 0.04);
  color: var(--p-gold-light);
  font-family: inherit;
  font-size: 0.79rem;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.18s ease, border-color 0.18s ease;
}

.adm-chip:hover {
  background: var(--p-gold-soft);
  border-color: var(--p-gold-light);
}

/* ========== List Rows, Country Bars, Empty States ========== */
.adm-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.adm-list-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.025);
  border: 1px solid var(--p-border-subtle);
}

.adm-list-row-main {
  min-width: 0;
  flex: 1;
}

.adm-list-row-main strong {
  color: #fff;
  font-size: 0.92rem;
}

.adm-list-row-main p {
  color: var(--p-text-secondary);
  font-size: 0.84rem;
  margin-top: 4px;
  line-height: 1.55;
}

.adm-list-row-main small {
  display: block;
  color: var(--p-text-muted);
  font-size: 0.75rem;
  margin-top: 6px;
}

.adm-country-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.adm-country-row {
  display: grid;
  grid-template-columns: minmax(110px, 160px) 1fr 48px;
  align-items: center;
  gap: 12px;
  font-size: 0.88rem;
}

.adm-country-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--p-text);
  font-weight: 600;
}

.adm-bar-track {
  height: 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  overflow: hidden;
}

.adm-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--p-emerald), var(--p-gold-light));
  transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}

.adm-country-count {
  text-align: left;
  color: var(--p-gold-light);
  font-weight: 800;
}

.adm-empty {
  padding: 28px 18px;
  border-radius: 14px;
  border: 1px dashed var(--p-border);
  background: rgba(255, 255, 255, 0.02);
  color: var(--p-text-muted);
  font-size: 0.88rem;
  text-align: center;
  line-height: 1.6;
}

.adm-version-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--p-border-subtle);
}

/* ========== Personal User Account Window ========== */
.usr-window {
  width: min(980px, 100%);
  max-height: 90vh;
  border-radius: var(--p-radius-xl);
  background: var(--p-bg-shell);
  box-shadow: var(--p-shadow-window);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transform: translateY(14px) scale(0.985);
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.portal-overlay.open .usr-window {
  transform: translateY(0) scale(1);
}

.usr-header {
  padding: 20px 24px;
  background: linear-gradient(135deg, rgba(13, 52, 38, 0.96), rgba(6, 23, 17, 0.98));
  border-bottom: 1px solid var(--p-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
}

.usr-identity {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.usr-avatar {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid var(--p-gold-light);
  background: #0d3627;
  color: var(--p-gold-light);
  display: grid;
  place-items: center;
  font-size: 1.25rem;
  font-weight: 800;
  flex-shrink: 0;
}

.usr-meta {
  min-width: 0;
}

.usr-meta h3 {
  font-size: 1.1rem;
  font-weight: 800;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.usr-meta p {
  font-size: 0.8rem;
  color: var(--p-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.usr-header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.usr-body {
  padding: 24px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.usr-detail-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.usr-detail-cell {
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--p-border-subtle);
}

.usr-detail-cell span {
  display: block;
  font-size: 0.74rem;
  color: var(--p-text-muted);
  margin-bottom: 4px;
}

.usr-detail-cell strong {
  display: block;
  font-size: 0.9rem;
  color: #fff;
}

.usr-notes-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.usr-note-card {
  padding: 14px;
  border-radius: 12px;
  background: rgba(212, 175, 55, 0.05);
  border: 1px solid rgba(212, 175, 55, 0.2);
}

.usr-note-card small {
  display: block;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--p-gold-light);
  margin-bottom: 6px;
}

.usr-note-card div {
  font-size: 0.88rem;
  color: var(--p-text);
  line-height: 1.6;
}

/* ========== Responsive Breakpoints ========== */
@media (max-width: 1180px) {
  .adm-sheikh-split {
    grid-template-columns: 1fr;
  }
  .adm-kpi-grid.cols-4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 980px) {
  .portal-overlay {
    padding: 0;
  }
  .adm-window {
    width: 100%;
    height: 100%;
    border-radius: 0;
    grid-template-columns: 1fr;
  }
  .adm-sidebar {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    width: 272px;
    transform: translateX(100%);
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
    box-shadow: -12px 0 36px rgba(0, 0, 0, 0.55);
  }
  .adm-window.sidebar-open .adm-sidebar {
    transform: translateX(0);
  }
  .adm-window.sidebar-open .adm-sidebar-backdrop {
    display: block;
  }
  .adm-mobile-menu-btn {
    display: inline-flex;
  }
  .adm-topbar {
    padding: 0 16px;
  }
  .adm-live-pill {
    display: none;
  }
  .adm-workspace {
    padding: 18px 16px 32px;
  }
  .adm-two-col {
    grid-template-columns: 1fr;
  }
  .adm-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .usr-window {
    width: 100%;
    max-height: 100%;
    height: 100%;
    border-radius: 0;
  }
  .usr-detail-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .portal-auth-window {
    margin: 16px;
    width: min(420px, calc(100% - 32px));
  }
}

@media (max-width: 640px) {
  .adm-kpi-grid,
  .adm-kpi-grid.cols-4,
  .adm-form-grid,
  .adm-form-grid.cols-3,
  .adm-quick-grid,
  .usr-detail-grid,
  .usr-notes-grid {
    grid-template-columns: 1fr;
  }
  .adm-upload-zone {
    flex-direction: column;
    text-align: center;
  }
  .adm-upload-btns {
    justify-content: center;
  }
  .adm-country-row {
    grid-template-columns: 110px 1fr 40px;
  }
  .usr-header {
    padding: 14px 16px;
  }
  .usr-header-actions .p-btn-text-hide {
    display: none;
  }
  .usr-body {
    padding: 16px;
  }
  .nav-portal-icon-btn {
    width: 40px;
    height: 40px;
  }
}
