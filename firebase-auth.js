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

// ---- 邀請碼：每個帳號一組，第一次需要時分配，之後永遠不變 ----
// 存在 Firestore 的 invites/{uid}（自己的邀請碼）和 inviteCodes/{code}（反查是誰的，確保不重複），
// 安全規則只允許「建立一次」，不能修改或刪除。
const FS_URL = 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 拿掉容易看錯的 I、O、0、1
function makeInviteCode() {
  const a = new Uint32Array(8);
  crypto.getRandomValues(a);
  return [...a].map((n) => CODE_CHARS[n % CODE_CHARS.length]).join('');
}
export async function ensureInviteCode() {
  await ready;
  const user = auth.currentUser;
  if (!user) return '';
  const fs = await import(FS_URL);
  const db = fs.getFirestore(app);
  const mine = fs.doc(db, 'invites', user.uid);
  const snap = await fs.getDoc(mine);
  if (snap.exists()) return snap.data().code;
  for (let i = 0; i < 6; i++) {
    const code = makeInviteCode();
    const result = await fs.runTransaction(db, async (t) => {
      const again = await t.get(mine);
      if (again.exists()) return again.data().code;       // 別的分頁剛好先分配好了
      const taken = await t.get(fs.doc(db, 'inviteCodes', code));
      if (taken.exists()) return '';                      // 撞號：換一組再試
      t.set(fs.doc(db, 'inviteCodes', code), { uid: user.uid });
      t.set(mine, { code, createdAt: fs.serverTimestamp() });
      return code;
    });
    if (result) return result;
  }
  throw new Error('邀請碼分配失敗，請稍後再試。');
}

// ---- 好友 ----
// profiles/{uid}：給好友看的公開資料（暱稱、目前的頭像造型）
// friendships/{from_to}：好友邀請；對方按「確定添加好友」後 status 變成 accepted
async function store() {
  await ready;
  const fs = await import(FS_URL);
  return { fs, db: fs.getFirestore(app), me: auth.currentUser };
}
function needLogin() {
  const e = new Error('請先登入。');
  e.code = 'pickool/need-login';
  return e;
}

export async function publishProfile(name, avatar, partner = '') {
  const { fs, db, me } = await store();
  if (!me) return;
  await fs.setDoc(fs.doc(db, 'profiles', me.uid), {
    name: String(name || '').slice(0, 40),
    avatar: avatar || {},
    partner: String(partner || '').slice(0, 20),
    updatedAt: fs.serverTimestamp(),
  });
}

const profileCache = new Map();
export async function getProfile(uid, fresh = false) {
  if (!fresh && profileCache.has(uid)) return profileCache.get(uid);
  const { fs, db } = await store();
  const snap = await fs.getDoc(fs.doc(db, 'profiles', uid));
  const p = snap.exists() ? { uid, ...snap.data() } : { uid, name: '', avatar: {} };
  profileCache.set(uid, p);
  return p;
}

export async function findByInviteCode(code) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  const snap = await fs.getDoc(fs.doc(db, 'inviteCodes', String(code).trim().toUpperCase()));
  if (!snap.exists()) return null;
  const uid = snap.data().uid;
  profileCache.delete(uid);
  return { ...(await getProfile(uid)), self: uid === me.uid };
}

export async function sendFriendRequest(toUid) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  await fs.setDoc(fs.doc(db, 'friendships', `${me.uid}_${toUid}`), {
    from: me.uid, to: toUid, status: 'pending', createdAt: fs.serverTimestamp(),
  });
}

export async function acceptFriend(id) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  await fs.updateDoc(fs.doc(db, 'friendships', id), { status: 'accepted', acceptedAt: fs.serverTimestamp() });
}

export async function removeFriendship(id) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  await fs.deleteDoc(fs.doc(db, 'friendships', id));
}

/* 即時監聽和自己有關的好友關係：cb([{ id, uid(對方), status, incoming }]) */
export async function watchFriendships(cb, onError) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  const col = fs.collection(db, 'friendships');
  const parts = { in: [], out: [] };
  const emit = () => cb([...parts.in, ...parts.out]);
  const listen = (field, key, incoming) => fs.onSnapshot(fs.query(col, fs.where(field, '==', me.uid)), (snap) => {
    parts[key] = snap.docs.map((d) => {
      const x = d.data();
      return { id: d.id, uid: incoming ? x.from : x.to, status: x.status, incoming, t: x.createdAt?.toMillis?.() || 0 };
    });
    emit();
  }, onError);
  const a = listen('to', 'in', true), b = listen('from', 'out', false);
  return () => { a(); b(); };
}

export function currentUid() { return auth.currentUser?.uid || ''; }

/* 等 Firebase 確認登入狀態（換裝置、重新整理時要一點時間還原），最多等 timeout 毫秒 */
export async function waitForUser(timeout = 8000) {
  await ready;
  if (auth.currentUser) return auth.currentUser;
  return new Promise((resolve) => {
    const off = auth.onAuthStateChanged((u) => { if (u) { off(); resolve(u); } });
    setTimeout(() => { off(); resolve(auth.currentUser); }, timeout);
  });
}

/* 好友列用：每個聊天室最新的一則訊息 */
export async function watchLastMessage(otherUid, cb, onError) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  const q = fs.query(
    fs.collection(db, 'chats', [me.uid, otherUid].sort().join('_'), 'messages'),
    fs.orderBy('createdAt', 'desc'),
    fs.limit(1),
  );
  return fs.onSnapshot(q, (snap) => {
    const d = snap.docs[0];
    if (!d) return cb(null);
    const x = d.data({ serverTimestamps: 'estimate' });
    cb({ text: x.text || '', mine: x.from === me.uid, at: x.createdAt?.toMillis?.() || Date.now() });
  }, onError);
}

// ---- 聊天室：chats/{兩人的 uid 排序後用 _ 連起來}/messages ----
// 只有已經成為好友的兩個人能讀寫；reactions 是 { uid: 心情符號代號 }，每個人只能改自己的
const chatId = (a, b) => [a, b].sort().join('_');

export async function watchChat(otherUid, cb, onError) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  const q = fs.query(
    fs.collection(db, 'chats', chatId(me.uid, otherUid), 'messages'),
    fs.orderBy('createdAt'),
    fs.limitToLast(300),
  );
  return fs.onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => {
      const x = d.data({ serverTimestamps: 'estimate' });
      return {
        id: d.id,
        from: x.from,
        mine: x.from === me.uid,
        text: x.text || '',
        at: x.createdAt?.toMillis?.() || Date.now(),
        reactions: x.reactions || {},
        replyTo: x.replyTo || null,
        pending: d.metadata.hasPendingWrites,
      };
    }));
  }, onError);
}

/* 傳訊息：可以附上回覆的訊息 */
export async function sendMessage(otherUid, text, extra = {}) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  const data = {
    from: me.uid,
    text: String(text || '').slice(0, 500),
    createdAt: fs.serverTimestamp(),
    reactions: {},
  };
  if (extra.replyTo) data.replyTo = extra.replyTo;
  await fs.addDoc(fs.collection(db, 'chats', chatId(me.uid, otherUid), 'messages'), data);
}

/* 對訊息表達心情；key 傳空字串就是收回 */
export async function reactMessage(otherUid, messageId, key) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  await fs.updateDoc(fs.doc(db, 'chats', chatId(me.uid, otherUid), 'messages', messageId), {
    [`reactions.${me.uid}`]: key ? key : fs.deleteField(),
  });
}

/* 收回訊息（不限時間） */
export async function unsendMessage(otherUid, message) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  await fs.deleteDoc(fs.doc(db, 'chats', chatId(me.uid, otherUid), 'messages', message.id));
}

/* ---- 已讀：chats/{chatId} 文件裡的 reads.{uid} ＝ 這個人最後一次看聊天室的時間 ---- */
const readTime = (snap, uid) => {
  const t = snap.exists() ? snap.data({ serverTimestamps: 'estimate' })?.reads?.[uid] : null;
  return t?.toMillis?.() || 0;
};

/* 即時監聽兩個人的已讀時間：cb({ mine, theirs })（毫秒，沒看過是 0） */
export async function watchReads(otherUid, cb, onError) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  return fs.onSnapshot(fs.doc(db, 'chats', chatId(me.uid, otherUid)), (snap) => {
    cb({ mine: readTime(snap, me.uid), theirs: readTime(snap, otherUid) });
  }, onError);
}

/* 自己看過聊天室了：記下現在的時間 */
export async function markRead(otherUid) {
  const { fs, db, me } = await store();
  if (!me) throw needLogin();
  await fs.setDoc(fs.doc(db, 'chats', chatId(me.uid, otherUid)), {
    reads: { [me.uid]: fs.serverTimestamp() },
  }, { merge: true });
}

/* 未讀訊息：每位好友「最新一則是對方傳的、而且比我最後看聊天室的時間還新」就是未讀
   cb({ [好友 uid]: true/false })；首頁頭像的紅點、好友列的粗體和藍點都用這個 */
export async function watchUnread(cb, onError) {
  const user = await waitForUser();
  if (!user) throw needLogin();
  const { fs, db } = await store();
  const me = user.uid;
  const friends = new Map();   // uid → { last, read, stops }
  const emit = () => {
    const out = {};
    friends.forEach((f, uid) => { out[uid] = Boolean(f.last && !f.last.mine && f.last.at > f.read); });
    cb(out);
  };
  const add = (uid) => {
    const f = { last: null, read: 0, stops: [] };
    friends.set(uid, f);
    const id = chatId(me, uid);
    f.stops.push(fs.onSnapshot(fs.query(
      fs.collection(db, 'chats', id, 'messages'), fs.orderBy('createdAt', 'desc'), fs.limit(1),
    ), (snap) => {
      const x = snap.docs[0]?.data({ serverTimestamps: 'estimate' });
      f.last = x ? { mine: x.from === me, at: x.createdAt?.toMillis?.() || Date.now() } : null;
      emit();
    }, onError));
    f.stops.push(fs.onSnapshot(fs.doc(db, 'chats', id), (snap) => {
      f.read = readTime(snap, me);
      emit();
    }, onError));
  };
  const stopLinks = await watchFriendships((links) => {
    const accepted = new Set(links.filter((l) => l.status === 'accepted').map((l) => l.uid));
    friends.forEach((f, uid) => {
      if (accepted.has(uid)) return;
      f.stops.forEach((stop) => stop());
      friends.delete(uid);
    });
    accepted.forEach((uid) => { if (!friends.has(uid)) add(uid); });
    emit();
  }, onError);
  return () => {
    stopLinks();
    friends.forEach((f) => f.stops.forEach((stop) => stop()));
    friends.clear();
  };
}

// 給 cloud-sync.js（Firestore 跨裝置同步）共用同一個 Firebase 實例
export { app, auth, ready };
