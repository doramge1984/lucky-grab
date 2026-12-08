/* =========================================================
   럭키 그랩 공통 코드 — 큰 화면 · 폰 · 관리자가 함께 씀
   - Firebase 실시간 데이터베이스로 폰과 큰 화면을 연결
   - ?local=1 을 붙이면 Firebase 없이 같은 브라우저 안에서만 연결 (연습·시연용)
   ========================================================= */
// ▼ Firebase 설정값 (Firebase 콘솔 → 프로젝트 설정 → 내 앱 → SDK 설정 및 구성). 비우면 자동으로 연습 모드.
export const FB = {
  apiKey: "AIzaSyBgctclLch_KomPSZAO_O5uV3lwhRqE5uM",
  authDomain: "face-tree.firebaseapp.com",
  databaseURL: "https://face-tree-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "face-tree",
  storageBucket: "face-tree.firebasestorage.app",
  messagingSenderId: "595846227889",
  appId: "1:595846227889:web:d1d0de3e0dbff731dd3f90",
};

const qs = new URLSearchParams(location.search);
export const ROOM = ((qs.get('room') || 'main').replace(/[^a-z0-9_-]/gi, '').slice(0, 24)) || 'main';
export const LOCAL = qs.get('local') === '1' || !FB.apiKey;
export const ROOT = 'luckygrab/' + ROOM;
export const PASSWORD = '1111';            // 진행자 비밀번호
export const CREDIT = '© FlowDX · ai@flowdx.kr';

// 처음 기본값 — 실제 값은 관리자 페이지에서 바꿔요
export const DEFAULT_CONFIG = {
  title: '럭키 그랩',
  titleEn: 'LUCKY GRAB',
  people: 30,                              // 예상 인원 (= 제비 수)
  prizes: [{ name: '행운 선물', count: 3 }],  // 선물 등급 (위에서부터 1등, 2등…)
  claim: 'onsite',                         // 'onsite' = 진행자에게 화면 보여주기 · 'link' = 링크(카톡 오픈채팅 등)
  claimUrl: '',
  once: true,                              // 한 폰에 한 번만
  playSec: 20,                             // 한 사람 조종 시간(초)
  seed: 0,
};

export const PLAYER_COLORS = [
  { key: 'p1', name: '1P', ko: '민트', color: '#3EF0C8', deep: '#0A6B5A' },
  { key: 'p2', name: '2P', ko: '핑크', color: '#FF5FA8', deep: '#7A1747' },
];
export const TIER_COLORS = ['#FFC93C', '#C9D3E6', '#F0A46B', '#9EE6FF', '#C7A6FF'];

export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function deviceId() {
  try {
    let d = localStorage.getItem('lg-dev');
    if (!d) { d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem('lg-dev', d); }
    return d;
  } catch (e) { return 'd' + Math.random().toString(36).slice(2, 10); }
}
export function makeCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)]; return c; }

// 같은 폴더의 다른 페이지 주소 (room 유지, local 유지)
export function pageUrl(file) {
  const u = new URL(file, location.href.split('#')[0].split('?')[0]);
  if (ROOM !== 'main') u.searchParams.set('room', ROOM);
  if (qs.get('local') === '1') u.searchParams.set('local', '1');
  return u.href;
}

/* ---------- 제비 상자: 인원수만큼 제비, 그중 선물 등급 번호(1,2,…)가 섞여 있음. 0 = 꽝 ---------- */
export function makeDeck(cfg) {
  const total = Math.max(1, cfg.people | 0), d = [];
  (cfg.prizes || []).forEach((p, i) => { for (let k = 0; k < (p.count | 0); k++) d.push(String(i + 1)); });
  while (d.length < total) d.push('0');
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d.join('');
}

/* =========================================================
   저장소 — Firebase 또는 연습 모드(같은 브라우저 안 BroadcastChannel)
   on(path, cb) → 해제 함수 / get / set / update / remove
   ========================================================= */
export async function connect() { return LOCAL ? localStore() : firebaseStore(); }

async function firebaseStore() {
  const [app, api] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js')]);
  const db = api.getDatabase(app.initializeApp(FB));
  const r = (p) => api.ref(db, p ? ROOT + '/' + p : ROOT);
  const connRef = api.ref(db, '.info/connected');
  return {
    local: false,
    on: (p, cb) => api.onValue(r(p), (s) => cb(s.val())),
    get: async (p) => (await api.get(r(p))).val(),
    set: (p, v) => api.set(r(p), v),
    update: (p, v) => api.update(r(p), v),
    remove: (p) => api.remove(r(p)),
    onDisconnectRemove: (p) => api.onDisconnect(r(p)).remove(),
    onConnected: (cb) => api.onValue(connRef, (s) => cb(!!s.val())),
    serverOffset: (cb) => api.onValue(api.ref(db, '.info/serverTimeOffset'), (s) => cb(s.val() || 0)),
  };
}

function localStore() {
  const KEY = 'lg-local-' + ROOM, ch = 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
  const subs = new Set();
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
  let tree = read();
  const at = (t, p) => { if (!p) return t; let o = t; for (const k of p.split('/')) { if (o == null || typeof o !== 'object') return null; o = o[k]; } return o ?? null; };
  const clone = (v) => v == null ? null : JSON.parse(JSON.stringify(v));
  const notify = () => { for (const s of subs) { const v = at(tree, s.p), j = JSON.stringify(v); if (j !== s.last) { s.last = j; s.cb(clone(v)); } } };
  const put = (p, v) => {
    const ks = p.split('/'); let o = tree;
    for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    if (v == null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = clone(v);
  };
  const commit = () => { try { localStorage.setItem(KEY, JSON.stringify(tree)); } catch (e) {} if (ch) ch.postMessage(1); notify(); };
  if (ch) ch.onmessage = () => { tree = read(); notify(); };
  addEventListener('storage', (e) => { if (e.key === KEY) { tree = read(); notify(); } });
  return {
    local: true,
    on: (p, cb) => { const s = { p, cb, last: undefined }; subs.add(s); setTimeout(() => { const v = at(tree, p); s.last = JSON.stringify(v); cb(clone(v)); }, 0); return () => subs.delete(s); },
    get: async (p) => clone(at(tree, p)),
    set: async (p, v) => { put(p, v); commit(); },
    update: async (p, v) => { for (const [k, x] of Object.entries(v)) put(p ? p + '/' + k : k, x); commit(); },
    remove: async (p) => { put(p, null); commit(); },
    onDisconnectRemove: () => {},
    onConnected: (cb) => setTimeout(() => cb(true), 0),
    serverOffset: (cb) => setTimeout(() => cb(0), 0),
  };
}
