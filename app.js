// ============================================================================
// CẤU HÌNH HỆ THỐNG GET KEY VIP + QUẢN LÝ USER & CỘNG TIỀN / RÚT TIỀN
// ============================================================================
const APP_CONFIG = {
  // Mã Token & API Quick Link rút gọn TrafficSo1 (từ ảnh của bạn)
  apiToken: '6bdac8b73508420faee53e646decc721',
  shortenerBase: 'https://trafficso1.com/st',

  // Tiền tố Key cố định (Key sinh ra dạng: Keygamevipfree-FASDFW-SADSC)
  keyPrefix: 'Keygamevipfree',

  // Thời gian đếm ngược mỗi phiên Token (600 giây = 10 phút)
  tokenTtl: 600,

  // Số tiền mặc định (VNĐ) cộng cho User sau mỗi lần Get Key được duyệt tiền
  defaultRewardPerKey: 250,

  // Chế độ Tự động Check View từ bên thứ 3 (TrafficSo1):
  // - true: Hệ thống tự động kiểm tra xem lượt vượt link đó có hợp lệ để bên thứ 3 tính View trả tiền cho bạn không (kiểm tra chữ ký bảo mật sig, thời gian vượt link tối thiểu, chống bypass, chống trùng IP/phiên). Nếu đạt chuẩn View tính tiền -> Tự động duyệt cộng tiền cho User!
  autoVerifyThirdPartyView: true,

  // Thời gian tối thiểu (giây) để hoàn thành 1 lượt vượt link thật trên TrafficSo1 (Nếu < số giây này nghĩa là dùng tool bypass hoặc mở thẳng link đích -> bên thứ 3 không trả tiền -> Không cộng tiền cho User)
  minViewDurationSeconds: 35,

  // Giới hạn tối đa số View được tính tiền trên cùng 1 Thiết bị / IP trong 24 giờ (Giống quy định tính tiền 1-2 view/IP/ngày của TrafficSo1)
  maxPaidViewsPerDevicePerDay: 2,

  // Cookie userInfo / Bearer AccessToken của tài khoản TrafficSo1 (minh220809) để đọc trực tiếp Tổng View & Tổng Tiền từ manager.trafficso1.com
  defaultTrafficSo1Cookie: '%7B%22username%22%3A%22minh220809%22%2C%22email%22%3A%22minh220809%40gmail.com%22%2C%22fullname%22%3A%22minh220809%201%22%2C%22userId%22%3A%2248a0888d-f9d9-4acb-9f16-ef3fc3109ac7%22%2C%22userType%22%3A0%2C%22accessToken%22%3A%22Bearer%20eyJhbGciOiJSUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJfODhCNXNCVElQQ3I1Ni1STEliYkdxVFU0RzRreXNoa1g0QXg4aVlqWWdnIn0.eyJleHAiOjE3OTU4NDYyMTgsImlhdCI6MTc5NTgzMTgxOCwianRpIjoiMjgxYjg3MjItYzAxOS00NzRjLWIzNGEtMDcyOWU2OTRjYTYyIiwiaXNzIjoiaHR0cDovLzE1NC4yMTIuMTYxLjYyOjgwODgvcmVhbG1zL3RyYWZmaWNzbzEiLCJhdWQiOiJhY2NvdW50Iiwic3ViIjoiNDhhMDg4OGQtZjlkOS00YWNiLTlmMTYtZWYzZmMzMTA5YWM3IiwidHlwIjoiQmVhcmVyIiwiYXpwIjoidHJhZmZpY3NvMSIsInNlc3Npb25fc3RhdGUiOiIzNzU4OTlhYS05YWIwLTQzZGUtODM4MS03YTY3OTY0NWJiZWYiLCJhY3IiOiIxIiwicmVhbG1fYWNjZXNzIjp7InJvbGVzIjpbImRlZmF1bHQtcm9sZXMtdHJhZmZpY3NvMSIsIm9mZmxpbmVfYWNjZXNzIiwidW1hX2F1dGhvcml6YXRpb24iXX0sInJlc291cmNlX2FjY2VzcyI6eyJhY2NvdW50Ijp7InJvbGVzIjpbIm1hbmFnZS1hY2NvdW50IiwibWFuYWdlLWFjY291bnQtbGlua3MiLCJ2aWV3LXByb2ZpbGUiXX19LCJzY29wZSI6Im9wZW5pZCBlbWFpbCBwcm9maWxlIiwic2lkIjoiMzc1ODk5YWEtOWFiMC00M2RlLTgzODEtN2E2Nzk2NDViYmVmIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsIm5hbWUiOiJtaW5oMjIwODA5IDEiLCJwcmVmZXJyZWRfdXNlcm5hbWUiOiJtaW5oMjIwODA5IiwiZ2l2ZW5fbmFtZSI6Im1pbmgyMjA4MDkiLCJmYW1pbHlfbmFtZSI6IjEiLCJlbWFpbCI6Im1pbmgyMjA4MDlAZ21haWwuY29tIn0.p1tg5O4Nvnj9E4UakuU8aB28Fqv-vyjLxip3GmE8O9TQ57-aiYHnrslKCjvaoAKPnndzbSp-YL_UvfEbJNl-JUQnpXCYS8y3MwVbY4c3U28snld4DXXB8-FjjVhhiOZZrtLhEq-8aulCLMPgfHGR5HRZb-NDnOz6lZUFDvgSsD9yuR1u-nKXp42Tm0pJitALHjjwgn1XQfNUWANWPJqQLF5uMyuzahjDUVq6VHVVqmN_7RlIxtS1WFX-lrvaz186x4L5x5aNVIFmBIN864kl9zpC0M9moUW3LP1YANX-mWB2dU4QzUZkCMjWHtGfNTrs5Z19Qr-wbkHHEGhrz6Jx-Q%22%7D',

  // Chế độ tự động duyệt tiền bất chấp (false = phải qua bộ lọc Check View thật hoặc Admin duyệt)
  autoApproveTaskMoney: false,

  // Tài khoản Admin mặc định để vào trang /admin-dashboard.html
  adminUsername: 'admin',
  adminPassword: '123',

  // Đường dẫn 2 trang ẩn (Chỉ ai biết link mới vào được, tuyệt đối không gắn nút trên giao diện User)
  hiddenWithdrawPath: '/rut-tien-vip.html',
  hiddenHistoryPath: '/lich-su-nhiem-vu.html'
};

// Danh sách 12 Game kèm Logo HD (App Store / CH Play)
const GAMES_LIST = [
  { id: 'free-fire', name: 'Free Fire', hours: 24, devices: 1, icon: 'icons/free-fire.png' },
  { id: 'lien-quan', name: 'Liên Quân', hours: 24, devices: 1, icon: 'icons/lien-quan.png' },
  { id: '8-ball-pool', name: '8 Ball Pool', hours: 24, devices: 1, icon: 'icons/8-ball-pool.png' },
  { id: 'pubg-mobile', name: 'Pubg Mobile', hours: 24, devices: 1, icon: 'icons/pubg-mobile.png' },
  { id: 'play-together-vng', name: 'Play Together VNG', hours: 24, devices: 1, icon: 'icons/play-together-vng.png' },
  { id: 'delta-force', name: 'Delta Force', hours: 24, devices: 1, icon: 'icons/delta-force.png' },
  { id: 'counter-flame', name: 'Counter Flame', hours: 24, devices: 1, icon: 'icons/counter-flame.png' },
  { id: 'fc-mobile', name: 'Fc Mobile', hours: 24, devices: 1, icon: 'icons/fc-mobile.png' },
  { id: 'call-of-duty', name: 'Call of Duty', hours: 24, devices: 1, icon: 'icons/call-of-duty.png' },
  { id: 'toc-chien-wr', name: 'Tốc Chiến ( WR )', hours: 24, devices: 1, icon: 'icons/toc-chien-wr.png' },
  { id: 'ds-gaming', name: 'Ds Gaming', hours: 24, devices: 1, icon: 'icons/ds-gaming.png' },
  { id: 'ds-games-ipa', name: 'Ds Games IPA', hours: 24, devices: 1, icon: 'icons/ds-games-ipa.png' }
];

// ============================================================================
// CLOUD REALTIME DATABASE KHÔNG GIỚI HẠN (textdb.dev) + SMART MERGE CHỐNG MẤT TÀI KHOẢN MỚI
// ============================================================================
const CLOUD_DB_URL = 'https://textdb.dev/api/data/webkey_cheat_gtraffic_v1';

const DB_KEYS = {
  USERS: 'gk_system_users_v1',
  DELETED_USERS: 'gk_system_deleted_users_v1',
  CURRENT_USER: 'gk_system_current_user_v1',
  CURRENT_USERNAME: 'gk_system_current_username_v1',
  TASKS: 'gk_system_key_tasks_v1',
  WITHDRAWALS: 'gk_system_withdrawals_v1',
  SETTINGS: 'gk_system_admin_settings_v1',
  ADMIN_SESSION: 'gk_system_admin_logged_v1'
};

let __isSyncingDb = false;
let __lastPushTime = 0;

function getDeletedUserIds() {
  try {
    const raw = localStorage.getItem(DB_KEYS.DELETED_USERS);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveDeletedUserIds(ids) {
  localStorage.setItem(DB_KEYS.DELETED_USERS, JSON.stringify(ids));
}

// Gộp (merge) thông minh danh sách User giữa máy hiện tại và Cloud Database:
// - Không bao giờ làm mất tài khoản vừa mới đăng ký ở bất kỳ máy nào!
// - Giữ nguyên trạng thái Admin vừa duyệt (approved/banned) và số dư mới nhất (theo updatedAt)!
// - Lọc bỏ những tài khoản đã bị Admin bấm "Xoá TK" (deletedIds)!
function mergeUsersSmart(localUsers, remoteUsers, deletedIds = []) {
  const delSet = new Set(Array.isArray(deletedIds) ? deletedIds : []);
  const map = new Map();

  (Array.isArray(remoteUsers) ? remoteUsers : []).forEach(u => {
    if (!u || !u.username || delSet.has(u.id) || delSet.has(u.username.toLowerCase())) return;
    map.set(u.username.toLowerCase(), { ...u });
  });

  (Array.isArray(localUsers) ? localUsers : []).forEach(u => {
    if (!u || !u.username || delSet.has(u.id) || delSet.has(u.username.toLowerCase())) return;
    const key = u.username.toLowerCase();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...u });
    } else {
      const localTime = Number(u.updatedAt || u.createdAt || 0);
      const remoteTime = Number(existing.updatedAt || existing.createdAt || 0);
      if (localTime > remoteTime) {
        map.set(key, { ...existing, ...u });
      }
    }
  });

  return Array.from(map.values()).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

function mergeArrayByIdSmart(localArr, remoteArr) {
  const map = new Map();
  (Array.isArray(remoteArr) ? remoteArr : []).forEach(item => {
    if (item && item.id) map.set(item.id, { ...item });
  });
  (Array.isArray(localArr) ? localArr : []).forEach(item => {
    if (!item || !item.id) return;
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, { ...item });
    } else {
      const lTime = Number(item.updatedAt || item.completedAt || item.createdAt || 0);
      const rTime = Number(existing.updatedAt || existing.completedAt || existing.createdAt || 0);
      if (lTime > rTime) {
        map.set(item.id, { ...existing, ...item });
      }
    }
  });
  return Array.from(map.values()).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

async function pullRemoteDatabase(forceOverwriteFromRemote = false) {
  if (__isSyncingDb) return false;
  if (!forceOverwriteFromRemote && Date.now() - __lastPushTime < 600) return false;
  __isSyncingDb = true;
  try {
    let remote = null;
    // 1. Đọc từ Cloud Database textdb.dev (Không giới hạn số request/ngày, CORS *)
    try {
      const rCloud = await fetch(CLOUD_DB_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if (rCloud.ok) {
        const text = await rCloud.text();
        if (text && text.trim().startsWith('{')) {
          remote = JSON.parse(text);
        }
      }
    } catch (e) {}

    // 2. Fallback sang /api/db nếu chạy offline trên local
    if (!remote) {
      try {
        const rLocal = await fetch('/api/db?t=' + Date.now(), { cache: 'no-store' });
        if (rLocal.ok) {
          remote = await rLocal.json();
        }
      } catch (e) {}
    }

    if (!remote || typeof remote !== 'object') return false;

    const mergedDeleted = Array.from(new Set([
      ...getDeletedUserIds(),
      ...(Array.isArray(remote.deletedUserIds) ? remote.deletedUserIds : [])
    ]));
    saveDeletedUserIds(mergedDeleted);

    let changed = false;
    if (Array.isArray(remote.users)) {
      const localU = getAllUsers();
      const mergedU = mergeUsersSmart(localU, remote.users, mergedDeleted);
      const nextStr = JSON.stringify(mergedU);
      if (localStorage.getItem(DB_KEYS.USERS) !== nextStr) {
        localStorage.setItem(DB_KEYS.USERS, nextStr);
        changed = true;
      }
    }
    if (Array.isArray(remote.tasks)) {
      const localT = getAllKeyTasks();
      const mergedT = mergeArrayByIdSmart(localT, remote.tasks);
      const nextStr = JSON.stringify(mergedT);
      if (localStorage.getItem(DB_KEYS.TASKS) !== nextStr) {
        localStorage.setItem(DB_KEYS.TASKS, nextStr);
        changed = true;
      }
    }
    if (Array.isArray(remote.withdrawals)) {
      const localW = getAllWithdrawals();
      const mergedW = mergeArrayByIdSmart(localW, remote.withdrawals);
      const nextStr = JSON.stringify(mergedW);
      if (localStorage.getItem(DB_KEYS.WITHDRAWALS) !== nextStr) {
        localStorage.setItem(DB_KEYS.WITHDRAWALS, nextStr);
        changed = true;
      }
    }
    if (remote.settings && typeof remote.settings === 'object') {
      const nextStr = JSON.stringify(remote.settings);
      if (localStorage.getItem(DB_KEYS.SETTINGS) !== nextStr) {
        localStorage.setItem(DB_KEYS.SETTINGS, nextStr);
        changed = true;
      }
    }

    if (changed) {
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('db-synced'));
    }
    return true;
  } catch (e) {
    return false;
  } finally {
    __isSyncingDb = false;
  }
}

async function pushRemoteDatabase() {
  __lastPushTime = Date.now();
  // Trước khi đẩy lên Cloud, kéo bản mới nhất trên Cloud về gộp chung để không bao giờ ghi đè làm mất tài khoản người khác vừa đăng ký!
  let remote = null;
  try {
    const rCloud = await fetch(CLOUD_DB_URL + '?t=' + Date.now(), { cache: 'no-store' });
    if (rCloud.ok) {
      const text = await rCloud.text();
      if (text && text.trim().startsWith('{')) {
        remote = JSON.parse(text);
      }
    }
  } catch (e) {}

  const mergedDeleted = Array.from(new Set([
    ...getDeletedUserIds(),
    ...(remote && Array.isArray(remote.deletedUserIds) ? remote.deletedUserIds : [])
  ]));
  saveDeletedUserIds(mergedDeleted);

  const mergedUsers = remote && Array.isArray(remote.users)
    ? mergeUsersSmart(getAllUsers(), remote.users, mergedDeleted)
    : getAllUsers().filter(u => !mergedDeleted.includes(u.id) && !mergedDeleted.includes((u.username || '').toLowerCase()));
  localStorage.setItem(DB_KEYS.USERS, JSON.stringify(mergedUsers));

  const mergedTasks = remote && Array.isArray(remote.tasks)
    ? mergeArrayByIdSmart(getAllKeyTasks(), remote.tasks)
    : getAllKeyTasks();
  localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(mergedTasks));

  const mergedWithdrawals = remote && Array.isArray(remote.withdrawals)
    ? mergeArrayByIdSmart(getAllWithdrawals(), remote.withdrawals)
    : getAllWithdrawals();
  localStorage.setItem(DB_KEYS.WITHDRAWALS, JSON.stringify(mergedWithdrawals));

  const dataPayload = {
    users: mergedUsers,
    deletedUserIds: mergedDeleted,
    tasks: mergedTasks,
    withdrawals: mergedWithdrawals,
    settings: getSystemSettings(),
    updatedAt: Date.now()
  };

  // 1. Lưu lên Cloud Database textdb.dev (BẮT BUỘC dùng đúng 'text/plain' không kèm ';charset=utf-8' để textdb.dev nhận 200 OK 100%)
  try {
    await fetch(CLOUD_DB_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify(dataPayload)
    });
  } catch (e) {}

  // 2. Lưu đồng thời về local server.py (nếu đang chạy local)
  try {
    await fetch('/api/db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dataPayload)
    });
  } catch (e) {}

  window.dispatchEvent(new CustomEvent('db-synced'));
}

// Tự động kết nối Cloud Database ngay khi mở trang và đồng bộ liên tục mỗi 1 giây (1000ms)
if (typeof window !== 'undefined') {
  pullRemoteDatabase(true);
  setInterval(() => pullRemoteDatabase(false), 1000);
}

function getSystemSettings() {
  try {
    const raw = localStorage.getItem(DB_KEYS.SETTINGS);
    if (!raw) {
      const def = {
        rewardPerKey: APP_CONFIG.defaultRewardPerKey,
        autoApproveTaskMoney: APP_CONFIG.autoApproveTaskMoney,
        autoVerifyThirdPartyView: APP_CONFIG.autoVerifyThirdPartyView,
        minViewDurationSeconds: APP_CONFIG.minViewDurationSeconds,
        maxPaidViewsPerDevicePerDay: APP_CONFIG.maxPaidViewsPerDevicePerDay,
        trafficSo1AccessToken: APP_CONFIG.defaultTrafficSo1Cookie,
        minWithdraw: 10000
      };
      localStorage.setItem(DB_KEYS.SETTINGS, JSON.stringify(def));
      return def;
    }
    const parsed = JSON.parse(raw);
    if (!parsed.trafficSo1AccessToken) {
      parsed.trafficSo1AccessToken = APP_CONFIG.defaultTrafficSo1Cookie;
    }
    return {
      rewardPerKey: APP_CONFIG.defaultRewardPerKey,
      autoApproveTaskMoney: APP_CONFIG.autoApproveTaskMoney,
      autoVerifyThirdPartyView: APP_CONFIG.autoVerifyThirdPartyView,
      minViewDurationSeconds: APP_CONFIG.minViewDurationSeconds,
      maxPaidViewsPerDevicePerDay: APP_CONFIG.maxPaidViewsPerDevicePerDay,
      trafficSo1AccessToken: APP_CONFIG.defaultTrafficSo1Cookie,
      minWithdraw: 10000,
      ...parsed
    };
  } catch (e) {
    return {
      rewardPerKey: APP_CONFIG.defaultRewardPerKey,
      autoApproveTaskMoney: APP_CONFIG.autoApproveTaskMoney,
      autoVerifyThirdPartyView: APP_CONFIG.autoVerifyThirdPartyView,
      minViewDurationSeconds: APP_CONFIG.minViewDurationSeconds,
      maxPaidViewsPerDevicePerDay: APP_CONFIG.maxPaidViewsPerDevicePerDay,
      trafficSo1AccessToken: APP_CONFIG.defaultTrafficSo1Cookie,
      minWithdraw: 10000
    };
  }
}

function saveSystemSettings(s) {
  localStorage.setItem(DB_KEYS.SETTINGS, JSON.stringify(s));
  pushRemoteDatabase();
}

function getAllUsers() {
  try {
    const raw = localStorage.getItem(DB_KEYS.USERS);
    if (!raw) {
      const seed = [
        {
          id: 'u_demo1',
          username: 'uservip',
          password: '123',
          status: 'approved',
          balance: 15000,
          totalEarned: 15000,
          createdAt: Date.now() - 3600000 * 5
        },
        {
          id: 'u_demo2',
          username: 'newmember',
          password: '123',
          status: 'pending',
          balance: 0,
          totalEarned: 0,
          createdAt: Date.now() - 1800000
        }
      ];
      localStorage.setItem(DB_KEYS.USERS, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

function saveAllUsers(users) {
  localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
  pushRemoteDatabase();
}

function getCurrentUser() {
  try {
    const uid = localStorage.getItem(DB_KEYS.CURRENT_USER);
    const uname = localStorage.getItem(DB_KEYS.CURRENT_USERNAME);
    if (!uid && !uname) return null;
    const users = getAllUsers();
    let found = users.find(u => u.id === uid);
    if (!found && uname) {
      found = users.find(u => u.username.toLowerCase() === uname.toLowerCase());
      if (found) localStorage.setItem(DB_KEYS.CURRENT_USER, found.id);
    }
    return found || null;
  } catch (e) {
    return null;
  }
}

// Admin trực tiếp tạo tài khoản mới cho Member (Tài khoản do Admin tạo sẽ được DUYỆT LUÔN 'approved', không cần duyệt lại!)
async function adminCreateApprovedUser(username, password, initialBalance = 0) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();
  if (!cleanUser || cleanUser.length < 3) {
    return { ok: false, message: 'Tên tài khoản phải từ 3 ký tự trở lên!' };
  }
  if (!cleanPass || cleanPass.length < 3) {
    return { ok: false, message: 'Mật khẩu phải từ 3 ký tự trở lên!' };
  }

  // Nếu tên tài khoản này từng bị xoá trước đây thì gỡ khỏi danh sách deletedUserIds
  const delIds = getDeletedUserIds().filter(id => id !== cleanUser);
  saveDeletedUserIds(delIds);

  const users = getAllUsers();
  if (users.some(u => u.username.toLowerCase() === cleanUser)) {
    return { ok: false, message: `Tài khoản "${cleanUser}" đã tồn tại trong hệ thống!` };
  }

  const initBal = Math.max(0, Number(initialBalance) || 0);
  const newUser = {
    id: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    username: cleanUser,
    password: cleanPass,
    status: 'approved', // ĐƯỢC DUYỆT LUÔN NGAY KHI ADMIN TẠO!
    balance: initBal,
    totalEarned: initBal,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  users.unshift(newUser);
  localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
  await pushRemoteDatabase();
  return { ok: true, user: newUser, message: `Đã tạo và kích hoạt ngay tài khoản "${cleanUser}"!` };
}

function loginUser(username, password) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();
  const users = getAllUsers();
  const found = users.find(u => u.username.toLowerCase() === cleanUser && u.password === cleanPass);
  if (!found) {
    return { ok: false, message: 'Sai tên tài khoản hoặc mật khẩu!' };
  }
  localStorage.setItem(DB_KEYS.CURRENT_USER, found.id);
  localStorage.setItem(DB_KEYS.CURRENT_USERNAME, found.username);
  return { ok: true, user: found, message: 'Đăng nhập thành công!' };
}

function logoutUser() {
  localStorage.removeItem(DB_KEYS.CURRENT_USER);
  localStorage.removeItem(DB_KEYS.CURRENT_USERNAME);
}

// Xoá vĩnh viễn tài khoản của member khỏi hệ thống (Lưu cả vào danh sách deletedUserIds để không bị phục hồi khi merge Cloud DB)
function adminDeleteUser(userId) {
  const users = getAllUsers();
  const target = users.find(u => u.id === userId);
  if (!target) return { ok: false, message: 'Không tìm thấy tài khoản!' };

  const delIds = getDeletedUserIds();
  if (!delIds.includes(target.id)) delIds.push(target.id);
  if (!delIds.includes(target.username.toLowerCase())) delIds.push(target.username.toLowerCase());
  saveDeletedUserIds(delIds);

  const remainingUsers = users.filter(u => u.id !== userId);
  saveAllUsers(remainingUsers);

  // Nếu tài khoản đang đăng nhập ở trình duyệt này bị xoá thì đăng xuất luôn
  if (localStorage.getItem(DB_KEYS.CURRENT_USER) === userId) {
    localStorage.removeItem(DB_KEYS.CURRENT_USER);
    localStorage.removeItem(DB_KEYS.CURRENT_USERNAME);
  }
  return { ok: true, username: target.username };
}

// ============================================================================
// QUẢN LÝ NHIỆM VỤ LẤY KEY (KEY TASKS) & DUYỆT TIỀN
// ============================================================================
function getAllKeyTasks() {
  try {
    const raw = localStorage.getItem(DB_KEYS.TASKS);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

function saveAllKeyTasks(tasks) {
  localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(tasks));
  pushRemoteDatabase();
}

// ============================================================================
// CHECK IP TỐC ĐỘ SIÊU TỐC — BẮT BUỘC CHỈ LẤY IPv4 DẠNG SỐ (VD: 171.236.56.12)
// ============================================================================
const IP_CACHE_KEY = 'gk_fast_client_ipv4_cache_v2';

function isValidIPv4Numeric(ipStr) {
  return /^([0-9]{1,3}\.){3}[0-9]{1,3}$/.test(String(ipStr || '').trim());
}

let __cachedClientIpInfo = (function() {
  try {
    const raw = sessionStorage.getItem(IP_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && isValidIPv4Numeric(parsed.ip)) return parsed;
    }
  } catch (e) {}
  return null;
})();

function getInstantCachedIp() {
  return (__cachedClientIpInfo && isValidIPv4Numeric(__cachedClientIpInfo.ip)) ? __cachedClientIpInfo.ip : '';
}

// 1. Lấy IPv4 Public trực tiếp qua WebRTC STUN Google (< 40-80ms)
function detectPublicIpViaWebRTC() {
  return new Promise((resolve, reject) => {
    const RTCPeer = window.RTCPeerConnection || window.webkitRTCPeerConnection || window.mozRTCPeerConnection;
    if (!RTCPeer) return reject(new Error('no webrtc'));
    let pc = null;
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { if (pc) pc.close(); } catch (e) {}
        reject(new Error('webrtc timeout'));
      }
    }, 800);

    try {
      pc = new RTCPeer({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      pc.createDataChannel('');
      pc.onicecandidate = (e) => {
        if (!e || !e.candidate || !e.candidate.candidate || settled) return;
        const cand = e.candidate.candidate;
        const matches = cand.match(/([0-9]{1,3}(\.[0-9]{1,3}){3})/g);
        if (matches) {
          for (const ip of matches) {
            if (
              isValidIPv4Numeric(ip) &&
              !ip.startsWith('10.') &&
              !ip.startsWith('192.168.') &&
              !ip.startsWith('127.') &&
              !ip.startsWith('0.') &&
              !/^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip)
            ) {
              settled = true;
              clearTimeout(timer);
              try { pc.close(); } catch (err) {}
              return resolve({ ip, isProxy: false, hasKeyword: true, source: 'webrtc-stun' });
            }
          }
        }
      };
      pc.createOffer().then(offer => pc.setLocalDescription(offer)).catch(() => {});
    } catch (err) {
      clearTimeout(timer);
      reject(err);
    }
  });
}

async function detectClientIpFast(forceFresh = false) {
  if (!forceFresh && __cachedClientIpInfo && isValidIPv4Numeric(__cachedClientIpInfo.ip)) {
    return __cachedClientIpInfo;
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 1500);
  const ts = Date.now();

  // Chỉ sử dụng các cổng chuyên IPv4 để LUÔN LUÔN trả về IP dạng số (VD: 171.236.56.12), tuyệt đối không lấy IPv6 (2a09:bac2...)
  const fetchIpifyV4 = async () => {
    const r = await fetch('https://api.ipify.org?format=json&t=' + ts, { signal: controller.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('ipify fail');
    const j = await r.json();
    if (!j || !isValidIPv4Numeric(j.ip)) throw new Error('not ipv4');
    return { ip: j.ip.trim(), isProxy: false, hasKeyword: true, source: 'ipify-v4' };
  };

  const fetchIcanhazipV4 = async () => {
    const r = await fetch('https://ipv4.icanhazip.com/?t=' + ts, { signal: controller.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('icanhaz fail');
    const ip = (await r.text()).trim();
    if (!isValidIPv4Numeric(ip)) throw new Error('not ipv4');
    return { ip, isProxy: false, hasKeyword: true, source: 'icanhazip-v4' };
  };

  const fetchSeeipV4 = async () => {
    const r = await fetch('https://ipv4.seeip.org/jsonip?t=' + ts, { signal: controller.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('seeip fail');
    const j = await r.json();
    if (!j || !isValidIPv4Numeric(j.ip)) throw new Error('not ipv4');
    return { ip: j.ip.trim(), isProxy: false, hasKeyword: true, source: 'seeip-v4' };
  };

  const fetchCloudflareV4Only = async () => {
    const r = await fetch('https://1.1.1.1/cdn-cgi/trace?t=' + ts, { signal: controller.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('cf fail');
    const txt = await r.text();
    const m = txt.match(/ip=([^\r\n]+)/);
    if (!m || !isValidIPv4Numeric(m[1].trim())) throw new Error('cf returned ipv6');
    return { ip: m[1].trim(), isProxy: false, hasKeyword: true, source: '1.1.1.1-v4' };
  };

  try {
    const res = await Promise.any([
      detectPublicIpViaWebRTC(),
      fetchIpifyV4(),
      fetchIcanhazipV4(),
      fetchSeeipV4(),
      fetchCloudflareV4Only()
    ]);
    clearTimeout(timeoutId);
    __cachedClientIpInfo = res;
    try { sessionStorage.setItem(IP_CACHE_KEY, JSON.stringify(res)); } catch (e) {}
    return res;
  } catch (e) {
    clearTimeout(timeoutId);
    return (__cachedClientIpInfo && isValidIPv4Numeric(__cachedClientIpInfo.ip))
      ? __cachedClientIpInfo
      : { ip: '', isProxy: false, hasKeyword: true, source: 'fallback' };
  }
}

// Kiểm tra xem IP hiện tại (hoặc Thiết bị hiện tại) đã vượt đủ số lần tối đa (mặc định 2 lần) trong 24h chưa
// ĐỒNG THỜI CHẶN MỞ 2 PHIÊN SONG SONG & BẮT BUỘC COOLDOWN GIỮA 2 LẦN VƯỢT LINK
function checkIpQuotaBeforeGetKey(clientIp, userId) {
  const settings = getSystemSettings();
  const maxDailyViews = Number(settings.maxPaidViewsPerDevicePerDay) || 2;
  const tasks = getAllKeyTasks();
  const currentFp = getDeviceFingerprint();
  const now = Date.now();
  const oneDayAgo = now - 24 * 3600 * 1000;

  // 1. Đếm các lượt đã vượt thành công trong 24h qua của cùng IP hoặc cùng Thiết bị
  const completedToday = tasks.filter(t => {
    if (t.createdAt < oneDayAgo) return false;
    if (!t.linkVisited && t.moneyStatus !== 'approved') return false;
    const sameIp = clientIp && t.userIp && t.userIp === clientIp;
    const sameDevice = t.deviceFp && t.deviceFp === currentFp;
    return sameIp || sameDevice;
  });

  const usedCount = completedToday.length;

  // 2. Kiểm tra Cooldown (chống spam mở liên tiếp làm TrafficSo1 nuốt view): Cách nhau ít nhất 60 giây sau khi vừa hoàn thành 1 lượt
  if (completedToday.length > 0) {
    const latestCompletedAt = Math.max(...completedToday.map(t => Number(t.completedAt || t.createdAt || 0)));
    const elapsedSec = Math.floor((now - latestCompletedAt) / 1000);
    if (elapsedSec < 60) {
      return {
        allowed: false,
        isCooldown: true,
        waitSeconds: 60 - elapsedSec,
        usedCount,
        maxDailyViews,
        nextAttemptNumber: usedCount + 1
      };
    }
  }

  return {
    allowed: usedCount < maxDailyViews,
    isCooldown: false,
    waitSeconds: 0,
    usedCount,
    maxDailyViews,
    nextAttemptNumber: usedCount + 1
  };
}

// Kiểm tra trình duyệt giả lập / Headless Bot (WebDriver)
function isAutomatedHeadlessBrowser() {
  try {
    if (navigator.webdriver) return true;
    if (!navigator.languages || navigator.languages.length === 0) return true;
    return false;
  } catch (e) {
    return false;
  }
}

// Tách tự động Bearer accessToken từ chuỗi Cookie userInfo (%7B%22username... hoặc JSON hoặc Bearer...)
function extractTrafficSo1BearerToken(rawInput) {
  if (!rawInput) return '';
  let str = String(rawInput).trim();
  try {
    if (str.includes('%7B') || str.includes('%22')) {
      str = decodeURIComponent(str);
    }
  } catch (e) {}
  try {
    if (str.startsWith('{')) {
      const parsed = JSON.parse(str);
      if (parsed && parsed.accessToken) {
        return parsed.accessToken.trim();
      }
    }
  } catch (e) {}
  const match = str.match(/Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/i);
  if (match) return match[0];
  if (str.startsWith('eyJ')) return 'Bearer ' + str;
  return str;
}

// Tự động đăng nhập lại vào sso.trafficso1.com để làm mới Bearer Token khi hết hạn (nếu Admin đã lưu Username + Password TrafficSo1)
async function autoRefreshTrafficSo1BearerToken() {
  const settings = getSystemSettings();
  if (!settings.ts1LoginUser || !settings.ts1LoginPass) return '';
  try {
    const res = await fetch('https://sso.trafficso1.com/api/identity/Login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: settings.ts1LoginUser.trim(),
        password: settings.ts1LoginPass.trim(),
        client_id: 'trafficso1',
        realms: 'trafficso1'
      })
    });
    if (!res.ok) return '';
    const data = await res.json();
    const rawToken = (data && (data.access_token || (data.resultData && data.resultData.accessToken) || data.accessToken)) || '';
    if (rawToken) {
      const bearer = rawToken.startsWith('Bearer ') ? rawToken : `Bearer ${rawToken}`;
      settings.trafficSo1AccessToken = bearer;
      saveSystemSettings(settings);
      return bearer;
    }
  } catch (e) {}
  return '';
}

// GỌI API THỐNG KÊ TRAFFICSO1 CÓ BỘ ĐỆM CHỐNG RATE LIMIT 1015 (Tối đa 1 lần / 60 giây và chỉ gọi đúng 1 request nhẹ nhất)
let __ts1StatsCache = null;
let __ts1StatsLastFetchAt = 0;

async function fetchTrafficSo1AccountStats(rawTokenOrCookie, forceRefresh = false) {
  // Nếu vừa lấy trong vòng 60 giây và không bấm nút thủ công -> Trả về ngay từ bộ đệm để tuyệt đối không bị Cloudflare Error 1015
  if (!forceRefresh && __ts1StatsCache && (Date.now() - __ts1StatsLastFetchAt < 60000)) {
    return __ts1StatsCache;
  }

  const settings = getSystemSettings();
  let bearer = extractTrafficSo1BearerToken(rawTokenOrCookie || settings.trafficSo1AccessToken || APP_CONFIG.defaultTrafficSo1Cookie);
  if (!bearer) {
    bearer = await autoRefreshTrafficSo1BearerToken();
  }
  if (!bearer) return { ok: false, error: 'Chưa cấu hình Cookie userInfo / AccessToken' };

  const headers = { Authorization: bearer };
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const firstDay = `${yyyy}${mm}01`;
  const lastDate = new Date(yyyy, now.getMonth() + 1, 0).getDate();
  const lastDay = `${yyyy}${mm}${String(lastDate).padStart(2, '0')}`;
  const todayIsoPrefix = `${yyyy}-${mm}-${String(now.getDate()).padStart(2, '0')}`;

  try {
    // Chỉ gọi 1 request duy nhất lay-tong-tien-theo-thoi-gian (chứa sẵn cả view hôm nay lẫn tổng view cả tháng) để tiết kiệm 75% số request lên TrafficSo1!
    const tRes = await fetch(`https://manager.trafficso1.com/api/nguoi-dung/lay-tong-tien-theo-thoi-gian?fromdate=${firstDay}&todate=${lastDay}`, {
      headers,
      cache: 'no-store'
    });

    if (!tRes.ok) {
      return __ts1StatsCache || { ok: false, error: 'Đang tạm nghỉ tránh Rate Limit TrafficSo1 hoặc Token hết hạn' };
    }

    const tJson = await tRes.json();
    const timeSeries = (tJson && Array.isArray(tJson.data)) ? tJson.data : [];
    const todayRow = timeSeries.find(row => row && row.day && row.day.startsWith(todayIsoPrefix)) || null;

    let monthViews = 0;
    let monthEarn = 0;
    timeSeries.forEach(row => {
      monthViews += Number(row.vi || row.value || 0);
      monthEarn += Number(row.income || 0);
    });
    monthEarn = Math.round(monthEarn * 1000) / 1000;

    const result = {
      ok: true,
      userInfo: { user_name: settings.ts1LoginUser || 'minh220809' },
      totalPaidViewsMonth: monthViews,
      totalEarnUSDMonth: monthEarn,
      availableUSD: monthEarn,
      todayPaidViews: todayRow ? Number(todayRow.vi || todayRow.value || 0) : 0,
      todayEarnUSD: todayRow ? Number(todayRow.income || 0) : 0,
      linksData: []
    };

    __ts1StatsCache = result;
    __ts1StatsLastFetchAt = Date.now();
    return result;
  } catch (e) {
    return __ts1StatsCache || { ok: false, error: 'Đang bảo vệ chống Rate Limit TrafficSo1' };
  }
}

// KIỂM TRA TRỰC TIẾP TRÊN SERVER TRAFFICSO1 XEM MÃ LINK RÚT GỌN (shortId) ĐÃ ĐƯỢC GIẢI MÃ XONG CHƯA:
// Theo mã nguồn DcttLwg7.js của TrafficSo1:
// - Khi link CHƯA làm xong nhiệm vụ: API lay-thong-tin-nhiem-vu trả về F.data_keyword (từ khoá Google) và KHÔNG trả về F.data_link.url
// - Khi link ĐÃ làm xong nhiệm vụ (TrafficSo1 đã cộng tiền): F.data_keyword trở thành null hoặc F.data_link.url xuất hiện (hoặc F.expiry_type === 2)
async function verifyLinkCompletedOnTrafficSo1Server(shortId) {
  if (!shortId) return { verified: false, detail: 'Không có mã Short ID' };
  try {
    const res = await fetch(`https://client.trafficso1.com/api/url/lay-thong-tin-nhiem-vu?id=${encodeURIComponent(shortId)}&deviceType=1&t=${Date.now()}`, {
      cache: 'no-store'
    });
    if (!res.ok) return { verified: false, detail: 'Không kết nối được API TrafficSo1' };
    const F = await res.json();
    const unlockedUrl = !!(F && F.data_link && F.data_link.url);
    const noMoreKeyword = !!(F && !F.data_keyword);
    const isExpiredCompleted = !!(F && F.expiry_type == 2);

    if (unlockedUrl || noMoreKeyword || isExpiredCompleted) {
      return {
        verified: true,
        ip: F.ip || '',
        isProxy: !!F.is_proxy,
        detail: 'Server TrafficSo1 xác nhận mã link #' + shortId + ' đã hoàn thành nhiệm vụ 100%!'
      };
    }
    return {
      verified: false,
      ip: (F && F.ip) || '',
      isProxy: !!(F && F.is_proxy),
       stillHasKeyword: !!(F && F.data_keyword),
      detail: 'Server TrafficSo1 báo mã link #' + shortId + ' vẫn chưa nhập xong mã nhiệm vụ!'
    };
  } catch (e) {
    return { verified: null, detail: 'Không thể truy vấn trực tiếp client.trafficso1.com' };
  }
}

function getDeviceFingerprint() {
  let fp = localStorage.getItem('gk_device_fp_v1');
  if (!fp) {
    fp = 'dev_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
    localStorage.setItem('gk_device_fp_v1', fp);
  }
  return fp;
}

// Tạo chữ ký bảo mật một lần (Secret Signature) chỉ gắn bên trong link rút gọn gửi cho TrafficSo1
function generateTaskSecretSig() {
  return 'sig_' + randomSegment(12).toLowerCase() + '_' + Date.now().toString(36);
}

// Khi User bấm Get Key -> Tạo bản ghi nhiệm vụ lấy key kèm chữ ký chống bypass
function createKeyTaskRecord(user, game, keyString, tokenShort, shortUrl, destUrl, secretSig = '') {
  const settings = getSystemSettings();
  const tasks = getAllKeyTasks();
  const task = {
    id: 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    userId: user.id,
    username: user.username,
    gameId: game.id,
    gameName: game.name,
    gameIcon: game.icon,
    keyString: keyString,
    tokenShort: tokenShort,
    shortUrl: shortUrl,
    destUrl: destUrl,
    secretSig: secretSig || generateTaskSecretSig(),
    deviceFp: getDeviceFingerprint(),
    rewardAmount: Number(settings.rewardPerKey) || APP_CONFIG.defaultRewardPerKey,
    linkVisited: false,      // Đã mở tới trang đích key.html hay chưa
    clickedShortlinkAt: null,// Thời điểm thực tế User bấm vào link rút gọn
    viewDurationSec: 0,      // Tổng số giây thực tế User vượt link trên bên thứ 3
    referrerHost: '',        // Nguồn chuyển hướng tới trang key.html
    viewCheckResult: 'Đang chờ User vượt link...', // Chi tiết kết quả Check View
    isPaidViewByThirdParty: false, // Bên thứ 3 có trả tiền cho view này không
    moneyStatus: 'pending',  // 'pending' (Chờ duyệt tiền) | 'approved' (Đã cộng tiền) | 'rejected' (Từ chối cộng tiền)
    createdAt: Date.now(),
    completedAt: null
  };
  tasks.unshift(task);
  saveAllKeyTasks(tasks);
  return task;
}

// Ghi nhận thời điểm User thực sự bấm vào nút "Bắt Đầu Vượt Link"
function markTaskShortlinkClicked(taskId) {
  if (!taskId) return;
  const tasks = getAllKeyTasks();
  const idx = tasks.findIndex(t => t.id === taskId);
  if (idx === -1) return;
  if (!tasks[idx].clickedShortlinkAt) {
    tasks[idx].clickedShortlinkAt = Date.now();
    saveAllKeyTasks(tasks);
  }
}

// HỆ THỐNG CHECK VIEW THẬT KHI USER TỚI TRANG ĐÍCH KEY.HTML:
// Kiểm tra 7 lớp bảo mật để đảm bảo bên thứ 3 (TrafficSo1) thực sự trả tiền cho lượt vượt link này
function verifyAndMarkTaskReachedDestination(taskId, providedSig, documentReferrer, arrivalIpInfo = null) {
  if (!taskId) return null;
  const tasks = getAllKeyTasks();
  const settings = getSystemSettings();
  const idx = tasks.findIndex(t => t.id === taskId);
  if (idx === -1) return null;

  const task = tasks[idx];
  // Nếu nhiệm vụ này đã hoàn tất kiểm tra từ trước (User F5 lại trang key.html) thì giữ nguyên kết quả cũ, không cộng tiền 2 lần
  if (task.linkVisited && task.completedAt) {
    return task;
  }

  const now = Date.now();
  const startTime = task.clickedShortlinkAt || task.createdAt;
  const durationSec = Math.max(1, Math.round((now - startTime) / 1000));
  const currentFp = getDeviceFingerprint();
  const arrivalIp = (arrivalIpInfo && arrivalIpInfo.ip) ? arrivalIpInfo.ip : '';
  const arrivalProxy = !!(arrivalIpInfo && arrivalIpInfo.isProxy);

  task.linkVisited = true;
  task.completedAt = now;
  task.viewDurationSec = durationSec;
  task.arrivalIp = arrivalIp || task.userIp || '';
  task.referrerHost = documentReferrer ? (function() {
    try { return new URL(documentReferrer).hostname; } catch(e) { return documentReferrer; }
  })() : 'Trực tiếp / Ẩn Referrer';

  const minSec = Number(settings.minViewDurationSeconds) || 35;
  const maxDailyViews = Number(settings.maxPaidViewsPerDevicePerDay) || 2;

  // Đếm xem IP / Thiết bị / User này hôm nay đã được tính bao nhiêu View trả tiền rồi (trong vòng 24h)
  const oneDayAgo = now - 24 * 3600 * 1000;
  const checkIp = arrivalIp || task.userIp;
  const paidViewsToday = tasks.filter(t =>
    t.id !== task.id &&
    t.moneyStatus === 'approved' &&
    t.createdAt >= oneDayAgo &&
    (t.deviceFp === currentFp || t.userId === task.userId || (checkIp && t.userIp === checkIp))
  ).length;

  // KIỂM TRA 7 LỚP BẢO VỆ BÊN THỨ 3 TÍNH VIEW TRẢ TIỀN:
  let isValidThirdPartyPaidView = true;
  let reason = '';

  // Lớp 1: Chống trình duyệt Bot / Headless Auto
  if (isAutomatedHeadlessBrowser()) {
    isValidThirdPartyPaidView = false;
    reason = 'Phát hiện trình duyệt tự động (Bot / Headless WebDriver) -> Bên thứ 3 không tính tiền';
  }
  // Lớp 2: Phải có chữ ký callback một lần hợp lệ từ link rút gọn (Chống gõ thẳng URL key.html)
  else if (!providedSig || (task.secretSig && providedSig !== task.secretSig)) {
    isValidThirdPartyPaidView = false;
    reason = 'Không đi qua Link Rút Gọn (Sai chữ ký Callback - Bên thứ 3 không tính tiền)';
  }
  // Lớp 3: Kiểm tra VPN / Proxy ở cả lúc bắt đầu và lúc về đích
  else if (task.isProxyIp || arrivalProxy) {
    isValidThirdPartyPaidView = false;
    reason = `TrafficSo1 phát hiện IP (${arrivalIp || task.userIp || 'VPN/Proxy'}) dùng VPN/Proxy -> Bên thứ 3 không trả tiền`;
  }
  // Lớp 4: Chống bật/tắt 4G hoặc đổi IP giữa chừng khi đang vượt link (IP lúc lấy link khác IP lúc nhận key -> TrafficSo1 hủy tính view)
  else if (task.userIp && arrivalIp && task.userIp !== arrivalIp) {
    isValidThirdPartyPaidView = false;
    reason = `Đổi địa chỉ IP giữa chừng lúc vượt link (${task.userIp} → ${arrivalIp}) -> Bên thứ 3 hủy tính tiền`;
  }
  // Lớp 5: Kiểm tra chiến dịch từ khoá Google Traffic của IP
  else if (task.hasKeywordCampaign === false) {
    isValidThirdPartyPaidView = false;
    reason = 'TrafficSo1 báo IP này đã hết chiến dịch từ khoá Google Traffic -> Bên thứ 3 không trả tiền';
  }
  // Lớp 6: Thời gian vượt link phải >= minViewDurationSeconds và không quá 15 phút (Chống tool Bypass vượt nhanh 1-15 giây)
  else if (!task.clickedShortlinkAt || durationSec < minSec) {
    isValidThirdPartyPaidView = false;
    reason = `Vượt link quá nhanh (${durationSec}s < ${minSec}s tối thiểu) - Nghi vấn Bypass / Bên thứ 3 không trả tiền`;
  }
  // Lớp 7: Chống nhảy thẳng từ trang nội bộ & Giới hạn tối đa View tính tiền / 1 IP / 24h
  else if (task.referrerHost && (task.referrerHost === window.location.hostname)) {
    isValidThirdPartyPaidView = false;
    reason = `Truy cập thẳng nội bộ (${task.referrerHost}) không qua trang rút gọn - Bên thứ 3 không trả tiền`;
  }
  else if (paidViewsToday >= maxDailyViews) {
    isValidThirdPartyPaidView = false;
    reason = `Vượt quá giới hạn ${maxDailyViews} View tính tiền/ngày trên cùng IP ${checkIp || ''} (Lượt thứ ${paidViewsToday + 1}) - Bên thứ 3 không trả thêm tiền`;
  } else {
    isValidThirdPartyPaidView = true;
    reason = `✔ View Hợp Lệ [Mã Link: ${task.trafficShortId || 'Auto'} | IP: ${checkIp || 'VN'} | ${durationSec}s | Lượt ${paidViewsToday + 1}/${maxDailyViews}] - Bên thứ 3 có tính tiền`;
  }

  task.isPaidViewByThirdParty = isValidThirdPartyPaidView;
  task.viewCheckResult = reason;

  // QUY TẮC BẮT BUỘC: Chỉ khi được tính tiền (isValidThirdPartyPaidView === true) mới cộng tiền và cho phép hiện Key!
  // Nếu không được tính tiền -> Từ chối cộng tiền và ẩn Key luôn!
  if (isValidThirdPartyPaidView) {
    if (task.moneyStatus === 'pending') {
      task.moneyStatus = 'approved';
      creditUserBalance(task.userId, task.rewardAmount);
    }
  } else {
    task.moneyStatus = 'rejected';
  }

  tasks[idx] = task;
  saveAllKeyTasks(tasks);
  return task;
}

// Admin duyệt tiền hoặc từ chối tiền cho 1 lần Get Key
function adminUpdateTaskMoneyStatus(taskId, newStatus) {
  const tasks = getAllKeyTasks();
  const idx = tasks.findIndex(t => t.id === taskId);
  if (idx === -1) return { ok: false, message: 'Không tìm thấy nhiệm vụ!' };

  const task = tasks[idx];
  const oldStatus = task.moneyStatus;
  if (oldStatus === newStatus) {
    return { ok: true, task };
  }

  // Nếu chuyển từ chưa duyệt -> approved thì cộng tiền cho User
  if (oldStatus !== 'approved' && newStatus === 'approved') {
    creditUserBalance(task.userId, task.rewardAmount);
  }
  // Nếu chuyển từ approved -> rejected/pending thì trừ lại tiền đã cộng
  else if (oldStatus === 'approved' && newStatus !== 'approved') {
    creditUserBalance(task.userId, -task.rewardAmount);
  }

  task.moneyStatus = newStatus;
  tasks[idx] = task;
  saveAllKeyTasks(tasks);
  return { ok: true, task };
}

function creditUserBalance(userId, amountDelta) {
  const users = getAllUsers();
  const uIdx = users.findIndex(u => u.id === userId);
  if (uIdx === -1) return false;
  const delta = Number(amountDelta) || 0;
  users[uIdx].balance = Math.max(0, (Number(users[uIdx].balance) || 0) + delta);
  if (delta > 0) {
    users[uIdx].totalEarned = (Number(users[uIdx].totalEarned) || 0) + delta;
  }
  users[uIdx].updatedAt = Date.now();
  saveAllUsers(users);
  return true;
}

// ============================================================================
// QUẢN LÝ RÚT TIỀN ẨN (WITHDRAWALS)
// ============================================================================
function getAllWithdrawals() {
  try {
    const raw = localStorage.getItem(DB_KEYS.WITHDRAWALS);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    return [];
  }
}

function saveAllWithdrawals(list) {
  localStorage.setItem(DB_KEYS.WITHDRAWALS, JSON.stringify(list));
  pushRemoteDatabase();
}

function createWithdrawalRequest(userId, amount, bankName, accountNumber, accountHolder) {
  const users = getAllUsers();
  const settings = getSystemSettings();
  const uIdx = users.findIndex(u => u.id === userId);
  if (uIdx === -1) return { ok: false, message: 'Không tìm thấy tài khoản!' };

  const user = users[uIdx];
  const reqAmount = Number(amount) || 0;
  const minW = Number(settings.minWithdraw) || 10000;

  if (reqAmount < minW) {
    return { ok: false, message: `Số tiền rút tối thiểu là ${formatVND(minW)}!` };
  }
  if (reqAmount > (Number(user.balance) || 0)) {
    return { ok: false, message: 'Số dư của bạn không đủ để thực hiện lệnh rút này!' };
  }

  // Trừ số dư tạm giữ khi tạo lệnh rút
  users[uIdx].balance = Number(user.balance) - reqAmount;
  saveAllUsers(users);

  const withdrawals = getAllWithdrawals();
  const newReq = {
    id: 'wd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    userId: user.id,
    username: user.username,
    amount: reqAmount,
    bankName: String(bankName || '').trim(),
    accountNumber: String(accountNumber || '').trim(),
    accountHolder: String(accountHolder || '').trim().toUpperCase(),
    status: 'pending', // 'pending' (Chờ thanh toán) | 'approved' (Đã chuyển khoản) | 'rejected' (Từ chối & Hoàn tiền)
    createdAt: Date.now()
  };
  withdrawals.unshift(newReq);
  saveAllWithdrawals(withdrawals);
  return { ok: true, withdrawal: newReq, message: 'Tạo lệnh rút tiền thành công! Vui lòng chờ Admin duyệt.' };
}

function adminUpdateWithdrawalStatus(wdId, newStatus) {
  const list = getAllWithdrawals();
  const idx = list.findIndex(w => w.id === wdId);
  if (idx === -1) return { ok: false };

  const wd = list[idx];
  const oldStatus = wd.status;
  if (oldStatus === newStatus) return { ok: true };

  // Nếu từ chối lệnh rút thì hoàn lại số dư cho User
  if (oldStatus !== 'rejected' && newStatus === 'rejected') {
    creditUserBalance(wd.userId, wd.amount);
  } else if (oldStatus === 'rejected' && newStatus !== 'rejected') {
    creditUserBalance(wd.userId, -wd.amount);
  }

  wd.status = newStatus;
  list[idx] = wd;
  saveAllWithdrawals(list);
  return { ok: true, withdrawal: wd };
}

// ============================================================================
// HÀM SINH KEY RANDOM VÔ HẠN & LINK RÚT GỌN
// ============================================================================
function randomSegment(length = 6) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  const randomValues = new Uint32Array(length);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(randomValues);
    for (let i = 0; i < length; i++) {
      result += chars[randomValues[i] % chars.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      result += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return result;
}

function generateRandomVipKey() {
  const part1 = randomSegment(6);
  const part2 = randomSegment(5);
  return `${APP_CONFIG.keyPrefix}-${part1}-${part2}`;
}

function generateSessionTokenHex() {
  const hex = '0123456789ABCDEF';
  let full = '';
  for (let i = 0; i < 24; i++) {
    full += hex[Math.floor(Math.random() * hex.length)];
  }
  return {
    full,
    short: `${full.slice(0, 6)}...${full.slice(-4)}`
  };
}

// BẢO MẬT CAO CẤP: GIẤU HOÀN TOÀN MÃ KEY KHỎI ĐƯỜNG DẪN URL ĐÍCH!
// URL đích gửi cho TrafficSo1 chỉ chứa taskId và chữ ký sig (Tuyệt đối không có &key=... trên thanh địa chỉ để chống User copy trộm Key trên URL khi vượt lỗi)
function buildDestinationUrl(game, keyString, taskId = '', secretSig = '') {
  const dest = new URL('key.html', window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '/'));
  dest.searchParams.set('gameId', game.id);
  if (taskId) {
    dest.searchParams.set('taskId', taskId);
  }
  if (secretSig) {
    dest.searchParams.set('sig', secretSig);
  }
  return dest.toString();
}

function buildShortenerQuickLink(destinationUrl) {
  const base = APP_CONFIG.shortenerBase.trim();
  const token = APP_CONFIG.apiToken.trim();
  return `${base}?apikey=${encodeURIComponent(token)}&url=${encodeURIComponent(destinationUrl)}`;
}

// GỌI API TẠO LINK TRAFFICSO1 (CHỈ GỌI ĐÚNG 1 REQUEST DUY NHẤT KHI USER BẤM GET KEY ĐỂ KHÔNG BỊ CLOUDFLARE 1015 RATE LIMIT)
async function createOfficialTrafficSo1Link(destinationUrl) {
  const token = APP_CONFIG.apiToken.trim();
  const fallbackSt = buildShortenerQuickLink(destinationUrl);
  try {
    const apiUrl = `https://manager.trafficso1.com/api/cong-khai/tao-lien-ket?apikey=${encodeURIComponent(token)}&url=${encodeURIComponent(destinationUrl)}`;
    const res = await fetch(apiUrl);
    if (!res.ok) {
      return { shortId: '', shortUrl: fallbackSt, ip: '', isProxy: false, hasKeyword: true };
    }
    const data = await res.json();
    if (data && data.id) {
      const shortId = data.id;
      const shortUrl = `https://trafficso1.com/${shortId}`;
      return { shortId, shortUrl, ip: '', isProxy: false, hasKeyword: true };
    }
  } catch (e) {}
  return { shortId: '', shortUrl: fallbackSt, ip: '', isProxy: false, hasKeyword: true };
}

function formatDurationText(hours) {
  const h = Number(hours) || 24;
  return h % 24 === 0 ? `${h / 24} Ngày` : `${h} Giờ`;
}

function formatVND(amount) {
  return (Number(amount) || 0).toLocaleString('vi-VN') + ' đ';
}

function formatDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function showToast(message, type = 'success') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `tizi-toast ${type === 'success' ? 'success' : 'error'}`;
  toast.innerHTML = `
    <span style="font-size:1.1rem;">${type === 'success' ? '✔' : '⚠'}</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3400);
}
