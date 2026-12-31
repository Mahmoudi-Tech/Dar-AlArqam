// Shared Firebase config, auth helpers, formatting & XSS utilities for Dar Al-Arqam Portal
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const ADMIN_EMAIL = "virusahlawy@gmail.com";
export const DATABASE_ID = "ai-studio-android-5cde37dc-0900-476a-a70a-c31b1d80c823";

const firebaseConfig = {
  apiKey: "AIzaSyDI02cyRV8gK8wU-nZQqmd1TCEuzipWIGw",
  authDomain: "mahmouditech-fef52.firebaseapp.com",
  projectId: "mahmouditech-fef52",
  storageBucket: "mahmouditech-fef52.firebasestorage.app",
  messagingSenderId: "511011880847"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, DATABASE_ID);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export {
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp
};

export function isVerifiedAdmin(user) {
  return Boolean(
    user &&
    typeof user.email === "string" &&
    user.email.trim().toLowerCase() === ADMIN_EMAIL &&
    user.emailVerified === true
  );
}

export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function safeImgSrc(url, base64) {
  const b64 = String(base64 ?? "").trim();
  if (b64 && /^[A-Za-z0-9+/=]+$/.test(b64)) {
    return "data:image/jpeg;base64," + b64;
  }
  const u = String(url ?? "").trim();
  if (u && (u.startsWith("https://") || u.startsWith("http://"))) {
    return u;
  }
  return "";
}

export function fmtDateAr(val) {
  if (!val) return "—";
  try {
    let dt = null;
    if (typeof val.toDate === "function") dt = val.toDate();
    else if (typeof val === "number" && val > 0) dt = new Date(val);
    else if (typeof val === "string") dt = new Date(val);
    if (!dt || Number.isNaN(dt.getTime())) return "—";
    return dt.toLocaleString("ar-EG", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch {
    return "—";
  }
}

export function flagFromCode(code) {
  const cc = String(code || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(cc)) return "🌍";
  const a = 127397 + cc.charCodeAt(0);
  const b = 127397 + cc.charCodeAt(1);
  return String.fromCodePoint(a, b);
}

export function sanitizeDocId(raw) {
  const clean = String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  return (clean || ("sheikh_" + Date.now())).slice(0, 120);
}

/**
 * Resizes and JPEG-compresses any chosen image File via HTML5 canvas
 * so the resulting Base64 string fits safely inside Firestore rules (<= 250000 chars).
 */
export async function compressImageFileToBase64(file, maxDim = 360, maxChars = 195000) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("تعذرت قراءة ملف الصورة"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("ملف الصورة غير صالح"));
    el.src = dataUrl;
  });

  const sizes = [maxDim, 280, 220, 180];
  const qualities = [0.82, 0.7, 0.56, 0.42];

  for (const dim of sizes) {
    const scale = Math.min(1, dim / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#082723";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    for (const q of qualities) {
      const out = canvas.toDataURL("image/jpeg", q);
      const b64 = out.split(",")[1] || "";
      if (b64.length > 0 && b64.length <= maxChars) {
        return { base64: b64, dataUrl: out, kb: Math.round((b64.length * 0.75) / 1024) };
      }
    }
  }
  throw new Error("حجم الصورة كبير جداً بعد الضغط، يرجى اختيار صورة أصغر.");
}
