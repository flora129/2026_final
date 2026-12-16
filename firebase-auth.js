// PickooL × Firebase 會員登入（Email／密碼、Google）
// 由 auth.js 在需要時用 import() 載入，其他頁面不必直接引用這支檔案。
// Firebase 的網頁設定（apiKey 等）本來就是公開的，安全性靠 Firebase 主控台的
// 「授權網域」與安全規則把關，可以放在前端。
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  signOut,
  sendEmailVerification,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  getRedirectResult,
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';

const firebaseConfig = {
  apiKey: 'AIzaSyBX_s_SKt71ODGycUxhUn1s_r3EC-nVlvM',
  authDomain: 'pickool.firebaseapp.com',
  projectId: 'pickool',
  storageBucket: 'pickool.firebasestorage.app',
  messagingSenderId: '320880600102',
  appId: '1:320880600102:web:0d42121195eb78f36db2e7',
  measurementId: 'G-0K3BX7PTDM',
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
auth.languageCode = 'zh-TW';           // 驗證信、Google 視窗用中文
// 等 Firebase 從瀏覽器還原上次的登入狀態，才能改密碼等需要目前使用者的動作
const ready = setPersistence(auth, browserLocalPersistence).catch(() => {}).then(() => auth.authStateReady());

// Analytics：瀏覽器支援才開（本機 file:// 或被擋時會自動略過）
import('https://www.gstatic.com/firebasejs/11.10.0/firebase-analytics.js')
  .then(async ({ getAnalytics, isSupported }) => { if (await isSupported()) getAnalytics(app); })
  .catch(() => {});

const MESSAGES = {
  'auth/email-already-in-use': '這個 Email 已經註冊過了，請直接登入。',
  'auth/invalid-email': 'Email 格式不正確，例如 you@example.com。',
  'auth/missing-email': '請先輸入 Email。',
  'auth/weak-password': '密碼至少要 6 個字元。',
  'auth/missing-password': '請輸入密碼。',
  'auth/invalid-credential': 'Email 或密碼不正確，請再檢查一次。',
  'auth/invalid-login-credentials': 'Email 或密碼不正確，請再檢查一次。',
  'auth/wrong-password': 'Email 或密碼不正確，請再檢查一次。',
  'auth/user-not-found': 'Email 或密碼不正確，請再檢查一次。',
  'auth/user-disabled': '這個帳號已被停用。',
  'auth/too-many-requests': '嘗試次數太多了，請稍等一下再試。',
  'auth/network-request-failed': '連不上網路，請確認連線後再試一次。',
  'auth/popup-closed-by-user': '已取消 Google 登入。',
  'auth/cancelled-popup-request': '已取消 Google 登入。',
  'auth/popup-blocked': '登入視窗被瀏覽器擋住了，請允許這個網站開啟彈出式視窗。',
  'auth/account-exists-with-different-credential': '這個 Email 已用其他方式註冊，請改用 Email 密碼登入。',
  'auth/operation-not-allowed': '這種登入方式還沒在 Firebase 開啟。',
  'auth/configuration-not-found': 'Firebase 還沒開啟 Authentication 登入功能。',
  'auth/unauthorized-domain': '這個網址還沒加入 Firebase 的授權網域，暫時無法登入。',
  'auth/requires-recent-login': '為了安全，請重新登入後再修改密碼。',
  'auth/invalid-action-code': '這個確認連結已經用過或失效了，請回到註冊重新寄一封。',
  'auth/expired-action-code': '這個確認連結已過期，請回到註冊重新寄一封。',
  'auth/invalid-continue-uri': '確認連結的網址設定有誤，請聯絡網站管理員。',
  'auth/unauthorized-continue-uri': '這個網址還沒加入 Firebase 的授權網域，無法寄確認信。',
  'auth/missing-continue-uri': '確認連結的網址設定有誤，請聯絡網站管理員。',
  'pickool/email-not-verified': '這個 Email 還沒驗證，請先到信箱點驗證信裡的連結，再回來登入。',
};
export function message(error) {
  return MESSAGES[error?.code] || '登入服務暫時有問題，請稍後再試。';
}
// 統一包裝錯誤：保留 Firebase 的 code，訊息換成中文
const wrap = (fn) => async (...args) => {
  await ready;
  try { return await fn(...args); } catch (error) {
    const e = new Error(error?.code?.startsWith('pickool/') && error.message && !MESSAGES[error.code] ? error.message : message(error));
    e.code = error?.code;
    throw e;
  }
};

const profile = (user, providerId) => ({
  uid: user.uid,
  email: (user.email || '').toLowerCase(),
  name: user.displayName || '',
  photo: user.photoURL || '',
  provider: providerId || user.providerData?.[0]?.providerId || 'password',
});

const notVerified = () => {
  const e = new Error(MESSAGES['pickool/email-not-verified']);
  e.code = 'pickool/email-not-verified';
  return e;
};

// ---- 註冊（先驗證信箱、再建立帳號）----
// 1) 寄「確認信」：信裡的連結點下去才會建立帳號，亂填的信箱收不到信就永遠不會產生帳號
export const sendSignupLink = wrap(async (email, continueUrl) => {
  await sendSignInLinkToEmail(auth, email, { url: continueUrl, handleCodeInApp: true });
});
// 2) 使用者點了確認信的連結回到網站
export const isSignupLink = (href) => isSignInWithEmailLink(auth, href);
export const finishSignup = wrap(async (email, href) => {
  const { user } = await signInWithEmailLink(auth, email, href);
  return profile(user, 'password');
});
// 3) 設定密碼與暱稱（之後就能用 Email＋密碼登入）
export const setPasswordAndName = wrap(async (password, name) => {
  const user = auth.currentUser;
  if (!user) {
    const e = new Error('auth/requires-recent-login');
    e.code = 'auth/requires-recent-login';
    throw e;
  }
  if (password) await updatePassword(user, password);
  if (name) await updateProfile(user, { displayName: name });
});

// 登入頁一打開就先把 Google 彈出視窗需要的元件準備好：
// 不然第一次按的時候要先下載元件，視窗開得太慢會被瀏覽器當成廣告擋掉
// 備援：有時（尤其 Safari）Google 視窗已經登入成功，但結果沒有順利傳回這個頁面，
// 使用者得再按一次。這裡直接監聽 Firebase 的登入狀態，只要出現 Google 帳號就當作登入成功。
export function watchGoogleSignIn(cb) {
  return auth.onAuthStateChanged((u) => {
    if (u && u.providerData?.some((p) => p.providerId === 'google.com')) cb(profile(u, 'google.com'));
  });
}
export const warmUp = () => ready.then(() => getRedirectResult(auth)).catch(() => {});

// （舊流程，保留給之前建立、還沒驗證的帳號用）註冊：建立帳號 → 寄驗證信 → 先登出
export const register = wrap(async (name, email, password) => {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  if (name) await updateProfile(user, { displayName: name });
  await sendEmailVerification(user);
  await signOut(auth);
  return { verify: true, email: (user.email || email).toLowerCase(), name };
});

// Email 登入：信箱還沒驗證就不讓進（Google 帳號由 Google 驗證，不受影響）
export const login = wrap(async (email, password) => {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  if (!user.emailVerified) {
    await user.reload().catch(() => {});
    if (!auth.currentUser?.emailVerified) {
      await signOut(auth);
      throw notVerified();
    }
  }
  return profile(auth.currentUser, 'password');
});

// 重寄驗證信（需要帳號密碼，避免被拿來亂寄信）
export const resendVerification = wrap(async (email, password) => {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  if (!user.emailVerified) await sendEmailVerification(user);
  await signOut(auth);
  return { verified: user.emailVerified };
});

export const loginWithGoogle = wrap(async () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const { user } = await signInWithPopup(auth, provider);
  return profile(user, 'google.com');
});

export const resetPassword = wrap(async (email) => {
  await sendPasswordResetEmail(auth, email);
});

export const changePassword = wrap(async (currentPassword, newPassword) => {
  const user = auth.currentUser;
  if (!user || !user.email) {
    const e = new Error('auth/requires-recent-login');
    e.code = 'auth/requires-recent-login';
    throw e;
  }
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
  await updatePassword(user, newPassword);
});

export const updateName = wrap(async (name) => {
  if (auth.currentUser && name) await updateProfile(auth.currentUser, { displayName: name });
});

export const logout = wrap(async () => { await signOut(auth); });

// 給 cloud-sync.js（Firestore 跨裝置同步）共用同一個 Firebase 實例
export { app, auth, ready };
