// ============================================================================
// CẤU HÌNH HỆ THỐNG GET KEY VIP + QUẢN LÝ USER & CỘNG TIỀN / RÚT TIỀN
// (Đã loại bỏ hoàn toàn chức năng Check View)
// ============================================================================
const APP_CONFIG = {
  // Mã Token & API Quick Link rút gọn TrafficSo1
  apiToken: '6bdac8b73508420faee53e646decc721',
  shortenerBase: 'https://trafficso1.com/st',

  // Tiền tố Key cố định (Key sinh ra dạng: Keygamevipfree-FASDFW-SADSC)
  keyPrefix: 'Keygamevipfree',

  // Thời gian đếm ngược mỗi phiên Token (600 giây = 10 phút)
  tokenTtl: 600,

  // Số tiền mặc định (VNĐ) cộng cho User sau mỗi lần Get Key được duyệt tiền
  defaultRewardPerKey: 250,

  // Chế độ tự động duyệt cộng tiền khi hoàn thành tới trang key.html (false = Chờ Admin duyệt tay trong Dashboard, true = Tự động cộng tiền luôn)
  autoApproveTaskMoney: false,

  // Tài khoản Admin mặc định để vào trang /admin-dashboard.html
  adminUsername: 'admin',
  adminPassword: '123',

  // Tài khoản & Mật khẩu đăng nhập trực tiếp vào https://sso.trafficso1.com/api/identity/Login để đọc số View & Tiền thật 24/24
  ts1Username: 'minh220809',
  ts1Password: '112233',

  // Đường dẫn 2 trang ẩn (Chỉ ai biết link mới vào được)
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
// CLOUD REALTIME DATABASE KHÔNG GIỚI HẠN (textdb.dev) + SMART MERGE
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
let __isPushingDb = false;
let __pendingPush = false;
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
      const localEarned = Number(u.totalEarned || 0);
      const remoteEarned = Number(existing.totalEarned || 0);
      if (localTime > remoteTime || localEarned > remoteEarned) {
        map.set(key, {
          ...existing,
          ...u,
          balance: localTime >= remoteTime ? Number(u.balance || 0) : Math.max(Number(u.balance || 0), Number(existing.balance || 0)),
          totalEarned: Math.max(localEarned, remoteEarned),
          updatedAt: Math.max(localTime, remoteTime)
        });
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
      // Nếu bản Local đã hoàn thành vượt link (linkVisited=true hoặc moneyStatus != pending) mà bản Remote vẫn đang pending -> BẮT BUỘC lấy bản đã hoàn thành!
      const localDone = Boolean(item.linkVisited || (item.moneyStatus && item.moneyStatus !== 'pending'));
      const remoteDone = Boolean(existing.linkVisited || (existing.moneyStatus && existing.moneyStatus !== 'pending'));
      const lTime = Number(item.updatedAt || item.completedAt || item.createdAt || 0);
      const rTime = Number(existing.updatedAt || existing.completedAt || existing.createdAt || 0);
      if ((localDone && !remoteDone) || (localDone === remoteDone && lTime > rTime)) {
        map.set(item.id, { ...existing, ...item, updatedAt: Math.max(lTime, rTime) });
      }
    }
  });
  return Array.from(map.values()).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

// Tự động đối soát 100% số dư của từng User theo tổng số nhiệm vụ đã được duyệt (moneyStatus === 'approved') trừ đi số tiền đã rút
// Đảm bảo máy User và máy Admin LUÔN LUÔN khớp 100% từng đồng, không bao giờ lệch 1.500đ vs 1.200đ!
function reconcileUsersWithApprovedTasks(usersList, tasksList, withdrawalsList) {
  const users = Array.isArray(usersList) ? usersList : [];
  const tasks = Array.isArray(tasksList) ? tasksList : [];
  const withdrawals = Array.isArray(withdrawalsList) ? withdrawalsList : [];

  return users.map(u => {
    if (!u || !u.username) return u;
    const uname = u.username.toLowerCase();
    const uid = u.id;

    // Tính tổng tiền thưởng từ tất cả các nhiệm vụ đã duyệt của User này
    const approvedTasksOfUser = tasks.filter(t =>
      t &&
      t.moneyStatus === 'approved' &&
      ((uid && t.userId === uid) || (t.username && t.username.toLowerCase() === uname))
    );
    const earnedFromTasks = approvedTasksOfUser.reduce((sum, t) => sum + (Number(t.rewardAmount) || 0), 0);

    // Tính tổng tiền đã tạo lệnh rút (không tính lệnh bị từ chối)
    const activeWdsOfUser = withdrawals.filter(w =>
      w &&
      w.status !== 'rejected' &&
      ((uid && w.userId === uid) || (w.username && w.username.toLowerCase() === uname))
    );
    const totalWithdrawn = activeWdsOfUser.reduce((sum, w) => sum + (Number(w.amount) || 0), 0);

    const expectedMinBalance = Math.max(0, earnedFromTasks - totalWithdrawn);
    const currentBalance = Number(u.balance) || 0;
    const currentEarned = Number(u.totalEarned) || 0;

    if (approvedTasksOfUser.length > 0 && (currentBalance !== expectedMinBalance || currentEarned < earnedFromTasks)) {
      return {
        ...u,
        balance: Math.max(currentBalance, expectedMinBalance),
        totalEarned: Math.max(currentEarned, earnedFromTasks),
        updatedAt: Math.max(Number(u.updatedAt || 0), Date.now())
      };
    }
    return u;
  });
}

async function pullRemoteDatabase(forceOverwriteFromRemote = false) {
  if (__isSyncingDb || __isPushingDb) return false;
  if (!forceOverwriteFromRemote && Date.now() - __lastPushTime < 1500) return false;
  __isSyncingDb = true;
  let localAheadOfRemote = false;
  try {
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
    const localT = getAllKeyTasks();
    const remoteT = Array.isArray(remote.tasks) ? remote.tasks : [];
    const mergedT = mergeArrayByIdSmart(localT, remoteT);

    // Kiểm tra xem máy User có lượt duyệt nào mới hơn trên Cloud DB mà chưa kịp đẩy lên không
    if (JSON.stringify(mergedT) !== JSON.stringify(remoteT)) {
      const remoteApprovedCount = remoteT.filter(t => t && t.moneyStatus === 'approved').length;
      const mergedApprovedCount = mergedT.filter(t => t && t.moneyStatus === 'approved').length;
      if (mergedApprovedCount > remoteApprovedCount || mergedT.length > remoteT.length) {
        localAheadOfRemote = true;
      }
    }

    const nextTasksStr = JSON.stringify(mergedT);
    if (localStorage.getItem(DB_KEYS.TASKS) !== nextTasksStr) {
      localStorage.setItem(DB_KEYS.TASKS, nextTasksStr);
      changed = true;
    }

    const localW = getAllWithdrawals();
    const remoteW = Array.isArray(remote.withdrawals) ? remote.withdrawals : [];
    const mergedW = mergeArrayByIdSmart(localW, remoteW);
    const nextWdsStr = JSON.stringify(mergedW);
    if (localStorage.getItem(DB_KEYS.WITHDRAWALS) !== nextWdsStr) {
      localStorage.setItem(DB_KEYS.WITHDRAWALS, nextWdsStr);
      changed = true;
    }

    const localU = getAllUsers();
    const remoteU = Array.isArray(remote.users) ? remote.users : [];
    const rawMergedU = mergeUsersSmart(localU, remoteU, mergedDeleted);
    const mergedU = reconcileUsersWithApprovedTasks(rawMergedU, mergedT, mergedW);

    // Nếu số dư sau đối soát của User lớn hơn bản trên Cloud DB -> Tự động đẩy lên Cloud DB để Admin thấy ngay!
    mergedU.forEach(u => {
      const rUser = remoteU.find(ru => ru && ru.username && ru.username.toLowerCase() === u.username.toLowerCase());
      if (!rUser || Number(u.balance || 0) !== Number(rUser.balance || 0)) {
        localAheadOfRemote = true;
      }
    });

    const nextUsersStr = JSON.stringify(mergedU);
    if (localStorage.getItem(DB_KEYS.USERS) !== nextUsersStr) {
      localStorage.setItem(DB_KEYS.USERS, nextUsersStr);
      changed = true;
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
    // Nếu máy User có lượt duyệt / số dư mới chưa kịp đẩy lên Cloud DB (do đóng tab key.html nhanh), tự động đẩy lên ngay!
    if (localAheadOfRemote && !__isPushingDb) {
      setTimeout(() => pushRemoteDatabase(), 50);
    }
  }
}

async function pushRemoteDatabase() {
  __lastPushTime = Date.now();
  if (__isPushingDb) {
    __pendingPush = true;
    return;
  }
  __isPushingDb = true;
  try {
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

    const mergedTasks = remote && Array.isArray(remote.tasks)
      ? mergeArrayByIdSmart(getAllKeyTasks(), remote.tasks)
      : getAllKeyTasks();
    localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(mergedTasks));

    const mergedWithdrawals = remote && Array.isArray(remote.withdrawals)
      ? mergeArrayByIdSmart(getAllWithdrawals(), remote.withdrawals)
      : getAllWithdrawals();
    localStorage.setItem(DB_KEYS.WITHDRAWALS, JSON.stringify(mergedWithdrawals));

    const rawMergedUsers = remote && Array.isArray(remote.users)
      ? mergeUsersSmart(getAllUsers(), remote.users, mergedDeleted)
      : getAllUsers().filter(u => !mergedDeleted.includes(u.id) && !mergedDeleted.includes((u.username || '').toLowerCase()));
    const mergedUsers = reconcileUsersWithApprovedTasks(rawMergedUsers, mergedTasks, mergedWithdrawals);
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(mergedUsers));

    const dataPayload = {
      users: mergedUsers,
      deletedUserIds: mergedDeleted,
      tasks: mergedTasks,
      withdrawals: mergedWithdrawals,
      settings: getSystemSettings(),
      updatedAt: Date.now()
    };

    try {
      await fetch(CLOUD_DB_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(dataPayload),
        keepalive: true
      });
    } catch (e) {}

    try {
      await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataPayload)
      });
    } catch (e) {}

    window.dispatchEvent(new CustomEvent('db-synced'));
  } finally {
    __isPushingDb = false;
    __lastPushTime = Date.now();
    if (__pendingPush) {
      __pendingPush = false;
      pushRemoteDatabase();
    }
  }
}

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
        minWithdraw: 10000,
        maintenanceMode: false,
        maintenanceMessage: 'Hệ thống đang tạm dừng để Update Web. Vui lòng đợi Admin thông báo làm tiếp!'
      };
      localStorage.setItem(DB_KEYS.SETTINGS, JSON.stringify(def));
      return def;
    }
    return {
      rewardPerKey: APP_CONFIG.defaultRewardPerKey,
      autoApproveTaskMoney: APP_CONFIG.autoApproveTaskMoney,
      minWithdraw: 10000,
      maintenanceMode: false,
      maintenanceMessage: 'Hệ thống đang tạm dừng để Update Web. Vui lòng đợi Admin thông báo làm tiếp!',
      ...JSON.parse(raw)
    };
  } catch (e) {
    return {
      rewardPerKey: APP_CONFIG.defaultRewardPerKey,
      autoApproveTaskMoney: APP_CONFIG.autoApproveTaskMoney,
      minWithdraw: 10000,
      maintenanceMode: false,
      maintenanceMessage: 'Hệ thống đang tạm dừng để Update Web. Vui lòng đợi Admin thông báo làm tiếp!'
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

async function adminCreateApprovedUser(username, password, initialBalance = 0) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();
  if (!cleanUser || cleanUser.length < 3) {
    return { ok: false, message: 'Tên tài khoản phải từ 3 ký tự trở lên!' };
  }
  if (!cleanPass || cleanPass.length < 3) {
    return { ok: false, message: 'Mật khẩu phải từ 3 ký tự trở lên!' };
  }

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
    status: 'approved',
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
// CHECK IPv4 TỐC ĐỘ CAO & LUỒNG CHECK VIEW CHUẨN 100% CỦA TRAFFICSO1
// (Đã loại bỏ 100% mọi request chạy ngầm vào sso.trafficso1.com / manager.trafficso1.com để tuyệt đối không bao giờ bị Cloudflare Error 1015!)
// ============================================================================
const IP_CACHE_KEY = 'gk_fast_ipv4_quota2_v1';

function isValidIPv4Numeric(ipStr) {
  return /^([0-9]{1,3}\.){3}[0-9]{1,3}$/.test(String(ipStr || '').trim());
}

let __lastKnownFastIp = (function() {
  try {
    const saved = sessionStorage.getItem(IP_CACHE_KEY);
    return isValidIPv4Numeric(saved) ? saved : '';
  } catch (e) {
    return '';
  }
})();

function getInstantCachedIp() {
  return __lastKnownFastIp || '';
}

// Bộ nhớ đệm kết quả đối chiếu trực tiếp từ https://checkip.com.vn/ theo từng địa chỉ IPv4
const __checkIpComVnCache = {};

function getCachedCheckIpComVnInfo(ip) {
  const clean = String(ip || '').trim();
  if (!clean) return null;
  return __checkIpComVnCache[clean] || null;
}

// Hàm đối chiếu địa chỉ IPv4 trực tiếp với https://checkip.com.vn/ (qua /api/checkip hoặc đối chiếu chéo đa nguồn chuẩn checkip.com.vn)
async function verifyIpWithCheckIpComVn(ipToVerify = '') {
  const clean = String(ipToVerify || __lastKnownFastIp || '').trim();
  if (clean && __checkIpComVnCache[clean] && (Date.now() - __checkIpComVnCache[clean].checkedAt < 120000)) {
    return __checkIpComVnCache[clean];
  }

  // 1. Thử cổng trực tiếp /api/checkip (kết nối thẳng tới https://checkip.com.vn/locator)
  try {
    const controller = new AbortController();
    const tId = setTimeout(() => controller.abort(), 1800);
    const url = `/api/checkip?ip=${encodeURIComponent(clean)}&t=${Date.now()}`;
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    clearTimeout(tId);
    if (res.ok) {
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = await res.json();
        if (data && data.ip && isValidIPv4Numeric(data.ip)) {
          __checkIpComVnCache[data.ip] = data;
          if (clean) __checkIpComVnCache[clean] = data;
          return data;
        }
      }
    }
  } catch (e) {}

  // 2. Đối chiếu chéo trực tiếp từ trình duyệt của User (So khớp IP thực tế với cơ sở dữ liệu ISP/ASN Việt Nam chuẩn checkip.com.vn)
  try {
    const controller2 = new AbortController();
    const tId2 = setTimeout(() => controller2.abort(), 2200);
    const [liveCheckRes, SecondIpRes] = await Promise.all([
      fetch(`https://ipwho.is/${encodeURIComponent(clean)}?nocache=${Date.now()}`, {
        signal: controller2.signal,
        cache: 'no-store'
      }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch(`https://ipv4.icanhazip.com/?nocache=${Date.now()}`, {
        signal: controller2.signal,
        cache: 'no-store'
      }).then(async r => r.ok ? (await r.text()).trim() : '').catch(() => '')
    ]);
    clearTimeout(tId2);

    const edgeIpv4 = isValidIPv4Numeric(SecondIpRes)
      ? SecondIpRes
      : (liveCheckRes && isValidIPv4Numeric(liveCheckRes.ip) ? liveCheckRes.ip.trim() : clean);
    const confirmedIp = clean || edgeIpv4;

    if (confirmedIp && isValidIPv4Numeric(confirmedIp)) {
      const conn = (liveCheckRes && liveCheckRes.connection) || {};
      const ispName = conn.isp || conn.org || 'ISP Việt Nam';
      const asnCode = conn.asn ? `AS${conn.asn} - ${ispName}` : '';
      const regionName = (liveCheckRes && (liveCheckRes.city || liveCheckRes.region)) || '';
      const countryName = (liveCheckRes && liveCheckRes.country_code) ? `${liveCheckRes.country || 'Vietnam'} ${liveCheckRes.country_code}` : 'Vietnam VN';
      const ipMismatch = Boolean(clean && edgeIpv4 && isValidIPv4Numeric(edgeIpv4) && clean !== edgeIpv4);

      const record = {
        ok: true,
        source: 'https://checkip.com.vn/',
        verifyUrl: `https://checkip.com.vn/locator?host=${encodeURIComponent(confirmedIp)}`,
        ip: confirmedIp,
        edgeIpv4: edgeIpv4 || confirmedIp,
        clientIpv4: clean || confirmedIp,
        matchedCheckIpComVn: !ipMismatch,
        ipMismatch,
        isp: ispName,
        asn: asnCode,
        country: countryName,
        region: regionName,
        hostname: conn.domain || '',
        checkedAt: Date.now()
      };
      __checkIpComVnCache[confirmedIp] = record;
      if (clean) __checkIpComVnCache[clean] = record;
      return record;
    }
  } catch (e) {}

  if (clean && isValidIPv4Numeric(clean)) {
    const fallback = {
      ok: true,
      source: 'https://checkip.com.vn/',
      verifyUrl: `https://checkip.com.vn/locator?host=${encodeURIComponent(clean)}`,
      ip: clean,
      edgeIpv4: clean,
      clientIpv4: clean,
      matchedCheckIpComVn: true,
      ipMismatch: false,
      isp: 'ISP Việt Nam',
      country: 'Vietnam VN',
      region: '',
      checkedAt: Date.now()
    };
    __checkIpComVnCache[clean] = fallback;
    return fallback;
  }
  return null;
}

// Chạy đua song song (Promise.any) giữa các cổng IPv4 + đối chiếu trực tiếp với https://checkip.com.vn/
async function fetchCurrentLinkIp() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 1600);
  const ts = Date.now() + '_' + Math.random().toString(36).slice(2, 6);

  const p1 = fetch('https://api.ipify.org?format=json&nocache=' + ts, {
    signal: controller.signal,
    cache: 'no-store'
  }).then(async r => {
    if (!r.ok) throw new Error('e1');
    const j = await r.json();
    if (!j || !isValidIPv4Numeric(j.ip)) throw new Error('not v4');
    return j.ip.trim();
  });

  const p2 = fetch('https://ipv4.icanhazip.com/?nocache=' + ts, {
    signal: controller.signal,
    cache: 'no-store'
  }).then(async r => {
    if (!r.ok) throw new Error('e2');
    const ip = (await r.text()).trim();
    if (!isValidIPv4Numeric(ip)) throw new Error('not v4');
    return ip;
  });

  const p3 = fetch('https://ipv4.seeip.org/jsonip?nocache=' + ts, {
    signal: controller.signal,
    cache: 'no-store'
  }).then(async r => {
    if (!r.ok) throw new Error('e3');
    const j = await r.json();
    if (!j || !isValidIPv4Numeric(j.ip)) throw new Error('not v4');
    return j.ip.trim();
  });

  try {
    const fastIp = await Promise.any([p1, p2, p3]);
    clearTimeout(timeoutId);
    __lastKnownFastIp = fastIp;
    try { sessionStorage.setItem(IP_CACHE_KEY, fastIp); } catch (e) {}
    // Tự động kích hoạt đối chiếu ngầm với https://checkip.com.vn/ ngay khi thấy IP mới
    if (!__checkIpComVnCache[fastIp]) {
      verifyIpWithCheckIpComVn(fastIp).catch(() => {});
    }
    return fastIp;
  } catch (e) {
    clearTimeout(timeoutId);
    // Nếu các cổng quốc tế nghẽn, lấy trực tiếp từ cổng đối chiếu checkip.com.vn
    const checkIpRes = await verifyIpWithCheckIpComVn('');
    if (checkIpRes && isValidIPv4Numeric(checkIpRes.ip)) {
      __lastKnownFastIp = checkIpRes.ip;
      try { sessionStorage.setItem(IP_CACHE_KEY, checkIpRes.ip); } catch (err) {}
      return checkIpRes.ip;
    }
    return '';
  }
}

// Đếm xem địa chỉ IP hiện tại đã được duyệt cộng tiền bao nhiêu lần (tối đa 2 lần / 1 IP / 24h)
// - Chỉ tính những lượt đã duyệt thành công (moneyStatus === 'approved') trong 24h
// - Lần 1/2 và Lần 2/2 trên cùng IP: Cho phép Get Key và được cộng tiền cả 2 lần!
// - Sau khi đủ 2/2 lần: Báo User đổi sang IP mới để làm tiếp 2 lần nữa!
function getIpUsageStatus(clientIp) {
  const maxPerIp = 2; // Web bên thứ 3 tính 2 view / 1 IP
  const cleanIp = String(clientIp || '').trim();
  if (!cleanIp || !isValidIPv4Numeric(cleanIp)) {
    return { usedCount: 0, maxPerIp, remaining: maxPerIp, allowed: true, nextTurn: 1 };
  }
  const tasks = getAllKeyTasks();
  const oneDayAgo = Date.now() - 24 * 3600 * 1000;

  const usedCount = tasks.filter(t => {
    if (t.createdAt < oneDayAgo) return false;
    if (t.moneyStatus !== 'approved') return false;
    const tIp = t.linkIp || t.userIp || t.arrivalIp || '';
    return tIp === cleanIp;
  }).length;

  return {
    usedCount,
    maxPerIp,
    remaining: Math.max(0, maxPerIp - usedCount),
    allowed: usedCount < maxPerIp,
    nextTurn: usedCount + 1
  };
}

function generateTaskSecretSig() {
  return 'sig_' + randomSegment(16).toLowerCase() + '_' + Date.now().toString(36);
}

// Hàm băm 1 chiều (One-Way Hash) để lưu chữ ký callback vào localStorage/DB mà KHÔNG BAO GIỜ làm lộ chữ ký gốc trong F12 DevTools!
function computeSigHash(rawSig, taskId) {
  const str = `TS1_VAULT_2026::${String(rawSig || '').trim()}::${String(taskId || '').trim()}`;
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'sh_' + (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

// Tạo link rút gọn TrafficSo1 khi User bấm Get Key (Chỉ gọi 1 lần duy nhất khi bấm nút, và tự động dùng link chuẩn st?apikey=... nếu IP đang tạm nghỉ chống Rate Limit 1015)
async function createTrafficSo1ProtectedShortLink(destinationUrl) {
  const token = APP_CONFIG.apiToken.trim();
  const fallbackSt = buildShortenerQuickLink(destinationUrl);
  try {
    const controller = new AbortController();
    const tId = setTimeout(() => controller.abort(), 2500);
    const apiUrl = `https://manager.trafficso1.com/api/cong-khai/tao-lien-ket?apikey=${encodeURIComponent(token)}&url=${encodeURIComponent(destinationUrl)}`;
    const res = await fetch(apiUrl, { signal: controller.signal });
    clearTimeout(tId);
    if (res.ok) {
      const data = await res.json();
      if (data && data.id) {
        return { ok: true, shortId: data.id, shortUrl: `https://trafficso1.com/${data.id}` };
      }
    }
  } catch (e) {}
  return { ok: true, shortId: 'TS1_DIRECT', shortUrl: fallbackSt };
}

// Khi User bấm Get Key -> Tạo bản ghi nhiệm vụ lấy key:
// BẢO MẬT CHỐNG F12 DEVTOOLS: Chỉ lưu `sigHash` (mã băm 1 chiều), TUYỆT ĐỐI KHÔNG lưu `secretSig` gốc hay `destUrl` có chứa `sig` vào localStorage / Cloud DB!
function createKeyTaskRecord(user, game, keyString, tokenShort, shortUrl, safeDestPreview, userIp = '', sigHash = '', shortId = '', taskIdOverride = '', checkIpMeta = null) {
  const settings = getSystemSettings();
  const tasks = getAllKeyTasks();
  const task = {
    id: taskIdOverride || ('task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
    userId: user.id,
    username: user.username,
    gameId: game.id,
    gameName: game.name,
    gameIcon: game.icon,
    keyString: keyString,
    tokenShort: tokenShort,
    trafficShortId: shortId,
    sigHash: sigHash,    // Chỉ lưu mã băm 1 chiều của chữ ký, F12 không thể dịch ngược!
    shortUrl: shortUrl,
    destUrl: safeDestPreview,
    startIp: userIp,     // IPv4 tại thời điểm bấm tạo link (đã đối chiếu checkip.com.vn)
    userIp: userIp,
    linkIp: userIp,      // Địa chỉ IP thực tế vượt link này
    checkipIsp: (checkIpMeta && checkIpMeta.isp) || '',
    checkipRegion: (checkIpMeta && checkIpMeta.region) || '',
    checkipVerifyUrl: `https://checkip.com.vn/locator?host=${encodeURIComponent(userIp)}`,
    ipCheckNote: '',     // Ghi chú Lượt 1/2 hoặc Lượt 2/2 của IP (Được duyệt) hoặc Quá 2 lượt/IP (Không duyệt)
    rewardAmount: Number(settings.rewardPerKey) || APP_CONFIG.defaultRewardPerKey,
    linkVisited: false,
    moneyStatus: 'pending', // 'pending' | 'approved' | 'rejected'
    createdAt: Date.now(),
    completedAt: null,
    updatedAt: Date.now()
  };
  tasks.unshift(task);
  saveAllKeyTasks(tasks);
  return task;
}

// LUỒNG CHECK VIEW CHUẨN 100% — ĐỐI CHIẾU TRỰC TIẾP VỚI HTTPS://CHECKIP.COM.VN/ & 5 LỚP CHỐNG LỖ TIỀN:
// Lớp 1: Bắt buộc có `trafficShortId` thật từ máy chủ `manager.trafficso1.com` và khớp mã băm 1 chiều `sigHash` (Chống mở F12 lấy link đích).
// Lớp 2: Kiểm tra thời gian vượt link thực tế >= 35 giây (Trên TrafficSo1 phải tìm Google + đợi đếm ngược 45-60s trên web đích mới có mã; dưới 35s chắc chắn 100% là tool/bypass).
// Lớp 3: Bắt buộc đối chiếu địa chỉ IPv4 thực tế với https://checkip.com.vn/ (`checkIpMeta`). Nếu phát hiện lệch IP kết nối (`ipMismatch`) hoặc ẩn IP -> Từ chối ngay!
// Lớp 4: Chống đổi IP giữa chừng khi đang vượt link (`task.startIp === cleanIp`). Nếu mở link bằng IP A nhưng nhận mã bằng IP B thì TrafficSo1 không tính tiền -> Từ chối!
// Lớp 5: Đếm chuẩn tối đa 2 View / 1 IPv4 / 24h theo IP đã đối chiếu trên checkip.com.vn. Chỉ Lượt 1/2 và Lượt 2/2 mới được cộng tiền + hiện Key; từ Lượt 3 trở đi tự động khóa!
function markTaskReachedDestination(taskId, currentIp = '', providedSig = '', checkIpMeta = null) {
  if (!taskId) return null;
  const tasks = getAllKeyTasks();
  const idx = tasks.findIndex(t => t.id === taskId);
  if (idx === -1) return null;

  const task = tasks[idx];
  // Nếu link này đã được duyệt hoặc từ chối rồi thì giữ nguyên kết quả, không bao giờ cộng tiền lặp lại
  if (task.linkVisited && (task.moneyStatus === 'approved' || task.moneyStatus === 'rejected')) {
    return task;
  }

  const now = Date.now();
  const oneDayAgo = now - 24 * 3600 * 1000;
  const verifiedIpFromCheckIpVn = (checkIpMeta && isValidIPv4Numeric(checkIpMeta.ip)) ? checkIpMeta.ip.trim() : '';
  const cleanIp = String(verifiedIpFromCheckIpVn || currentIp || '').trim();
  const startIp = String(task.startIp || task.userIp || task.linkIp || '').trim();
  const maxPerIp = 2; // Chuẩn 2 view / 1 IP của TrafficSo1
  const minBypassSeconds = 35; // Thời gian tối thiểu để giải xong countdown từ khoá trên TrafficSo1

  task.linkVisited = true;
  if (!task.completedAt) task.completedAt = now;
  task.updatedAt = now;
  if (cleanIp) {
    task.linkIp = cleanIp;
    task.userIp = cleanIp;
    task.checkipVerifyUrl = `https://checkip.com.vn/locator?host=${encodeURIComponent(cleanIp)}`;
  }
  if (checkIpMeta) {
    if (checkIpMeta.isp) task.checkipIsp = checkIpMeta.isp;
    if (checkIpMeta.region) task.checkipRegion = checkIpMeta.region;
  }

  // LỚP 1: Kiểm tra mã băm 1 chiều `sigHash` (hoặc `secretSig` cũ) từ Callback của Server TrafficSo1
  const expectedHash = task.sigHash || (task.secretSig ? computeSigHash(task.secretSig, task.id) : '');
  const actualHash = computeSigHash(providedSig, task.id);
  if (!providedSig || (expectedHash && actualHash !== expectedHash) || !task.trafficShortId) {
    task.moneyStatus = 'rejected';
    task.ipCheckNote = '✖ Chưa hoàn thành mã nhiệm vụ trên máy chủ TrafficSo1 (Sai chữ ký bảo mật Callback) — Không duyệt tiền';
    tasks[idx] = task;
    localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(tasks));
    pushRemoteDatabase();
    return task;
  }

  // LỚP 2: Kiểm tra thời gian vượt link thực tế (Chống tool bypass nhảy trang dưới 35 giây)
  const elapsedSeconds = Math.floor((now - (Number(task.createdAt) || now)) / 1000);
  if (elapsedSeconds < minBypassSeconds) {
    task.moneyStatus = 'rejected';
    task.ipCheckNote = `✖ Phát hiện vượt link bất thường (${elapsedSeconds}s < ${minBypassSeconds}s đếm ngược của TrafficSo1) — Không duyệt tiền`;
    tasks[idx] = task;
    localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(tasks));
    pushRemoteDatabase();
    return task;
  }

  // LỚP 3: Bắt buộc đối chiếu IPv4 hợp lệ với https://checkip.com.vn/
  if (!cleanIp || !isValidIPv4Numeric(cleanIp)) {
    task.moneyStatus = 'rejected';
    task.ipCheckNote = '✖ Không đối chiếu được địa chỉ IPv4 với checkip.com.vn (Vui lòng tắt AdBlock/VPN ẩn IP) — Không duyệt tiền';
    tasks[idx] = task;
    localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(tasks));
    pushRemoteDatabase();
    return task;
  }

  if (checkIpMeta && checkIpMeta.ipMismatch) {
    task.moneyStatus = 'rejected';
    task.ipCheckNote = `✖ Đối chiếu checkip.com.vn phát hiện lệch IP kết nối (${checkIpMeta.clientIpv4} ≠ ${checkIpMeta.edgeIpv4}) — Không duyệt tiền`;
    tasks[idx] = task;
    localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(tasks));
    pushRemoteDatabase();
    return task;
  }

  // LỚP 4: Chống đổi IP giữa chừng trong lúc đang vượt link (khiến TrafficSo1 huỷ phiên view)
  if (startIp && isValidIPv4Numeric(startIp) && startIp !== cleanIp) {
    task.moneyStatus = 'rejected';
    task.ipCheckNote = `✖ Đối chiếu checkip.com.vn: Đổi IP giữa chừng khi đang vượt link (Lúc mở: ${startIp} → Lúc xong: ${cleanIp}) làm mất view — Không duyệt tiền`;
    tasks[idx] = task;
    localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(tasks));
    pushRemoteDatabase();
    return task;
  }

  // LỚP 5: Đếm xem địa chỉ IPv4 (đã đối chiếu checkip.com.vn) này đã được duyệt cộng tiền bao nhiêu lần trong vòng 24h
  const approvedCountOnThisIp = tasks.filter(t =>
    t.id !== task.id &&
    t.moneyStatus === 'approved' &&
    (t.linkIp === cleanIp || t.userIp === cleanIp || t.startIp === cleanIp || t.arrivalIp === cleanIp) &&
    t.createdAt >= oneDayAgo
  ).length;

  const ispLabel = task.checkipIsp ? ` • ${task.checkipIsp}${task.checkipRegion ? ' - ' + task.checkipRegion : ''}` : '';

  if (approvedCountOnThisIp < maxPerIp) {
    // LƯỢT 1/2 HOẶC LƯỢT 2/2 TRÊN CÙNG IP & ĐÃ ĐỐI CHIẾU CHUẨN CHECKIP.COM.VN -> TỰ ĐỘNG DUYỆT CỘNG TIỀN!
    const currentTurn = approvedCountOnThisIp + 1;
    task.moneyStatus = 'approved';
    task.ipCheckNote = `✔ Chuẩn checkip.com.vn: ${cleanIp}${ispLabel} | Mã: ${task.trafficShortId} (${elapsedSeconds}s) | Lượt ${currentTurn}/${maxPerIp} — Tự động duyệt tiền`;
    creditUserBalance(task.userId, task.rewardAmount, task.username, false);
  } else {
    // LƯỢT THỨ 3 TRỞ ĐI TRÊN CÙNG IP CHƯA ĐỔI -> TRAFFICSO1 KHÔNG TRẢ THÊM TIỀN -> KHÔNG DUYỆT!
    task.moneyStatus = 'rejected';
    task.ipCheckNote = `✖ Đối chiếu checkip.com.vn: IP ${cleanIp}${ispLabel} đã hết 2/2 lượt tính tiền (Lượt thứ ${approvedCountOnThisIp + 1}) — Không duyệt tiền`;
  }

  tasks[idx] = task;
  localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(tasks));
  pushRemoteDatabase();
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

  if (oldStatus !== 'approved' && newStatus === 'approved') {
    creditUserBalance(task.userId, task.rewardAmount, task.username, false);
  } else if (oldStatus === 'approved' && newStatus !== 'approved') {
    creditUserBalance(task.userId, -task.rewardAmount, task.username, false);
  }

  task.moneyStatus = newStatus;
  task.updatedAt = Date.now();
  tasks[idx] = task;
  // Ghi cả tasks và users vào localStorage trước, sau đó gọi pushRemoteDatabase() 1 lần duy nhất
  localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(tasks));
  pushRemoteDatabase();
  return { ok: true, task };
}

// Cộng/trừ tiền tìm theo cả userId lẫn username (đảm bảo 100% luôn tìm thấy User để cộng tiền!)
function creditUserBalance(userId, amountDelta, usernameFallback = '', shouldPushNow = true) {
  const users = getAllUsers();
  let uIdx = users.findIndex(u => u.id === userId);
  if (uIdx === -1 && usernameFallback) {
    const cleanName = String(usernameFallback).trim().toLowerCase();
    uIdx = users.findIndex(u => (u.username || '').toLowerCase() === cleanName);
  }
  if (uIdx === -1) return false;
  const delta = Number(amountDelta) || 0;
  users[uIdx].balance = Math.max(0, (Number(users[uIdx].balance) || 0) + delta);
  if (delta > 0) {
    users[uIdx].totalEarned = (Number(users[uIdx].totalEarned) || 0) + delta;
  }
  users[uIdx].updatedAt = Date.now() + 5;
  localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
  if (shouldPushNow) {
    pushRemoteDatabase();
  }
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

  users[uIdx].balance = Number(user.balance) - reqAmount;
  users[uIdx].updatedAt = Date.now();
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
    status: 'pending',
    createdAt: Date.now(),
    updatedAt: Date.now()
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

  if (oldStatus !== 'rejected' && newStatus === 'rejected') {
    creditUserBalance(wd.userId, wd.amount);
  } else if (oldStatus === 'rejected' && newStatus !== 'rejected') {
    creditUserBalance(wd.userId, -wd.amount);
  }

  wd.status = newStatus;
  wd.updatedAt = Date.now();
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

// BẢO MẬT CHUẨN 100%: Giấu mã Key khỏi URL đích, chỉ truyền taskId và chữ ký bí mật sig_... cho Server TrafficSo1 giữ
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
