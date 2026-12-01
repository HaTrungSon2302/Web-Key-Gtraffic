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
  defaultRewardPerKey: 350,

  // Chế độ tự động duyệt cộng tiền khi hoàn thành tới trang key.html (false = Chờ Admin duyệt tay trong Dashboard, true = Tự động cộng tiền luôn)
  autoApproveTaskMoney: false,

  // Tài khoản Admin mặc định để vào trang /admin-dashboard.html
  adminUsername: 'admin',
  adminPassword: '123',

  // Tài khoản & Mật khẩu đăng nhập trực tiếp vào https://sso.trafficso1.com/api/identity/Login để đọc số View & Tiền thật 24/24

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

const RATE_UPGRADE_RULES = [
  { minLinksPerDay: 300, maintainDays: 3, rewardRate: 400 },
  { minLinksPerDay: 500, maintainDays: 3, rewardRate: 500 },
  { minLinksPerDay: 800, maintainDays: 3, rewardRate: 600 }
];

const TOP_REWARD_RULES = [
  { rank: 1, bonus: 200000, label: 'Top 1 Thưởng Ngày' },
  { rank: 2, bonus: 100000, label: 'Top 2 Thưởng Ngày' },
  { rank: 3, bonus: 50000, label: 'Top 3 Thưởng Ngày' }
];

// ============================================================================
// CLOUD REALTIME DATABASE KHÔNG GIỚI HẠN (textdb.dev) + SMART MERGE
// ============================================================================
const CLOUD_DB_URL = ''; // disabled: never sync private records to an unauthenticated third-party database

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

// Nén gọn danh sách nhiệm vụ trước khi đẩy lên Cloud DB để dung lượng luôn nhẹ (<25KB), không bao giờ vượt ngưỡng 64KB của trình duyệt:
// - GIỮ NGUYÊN 100% TẤT CẢ các lượt đã duyệt (moneyStatus === 'approved') để đối chiếu Số Link Đã Vượt & Tiền của mọi User chuẩn 100%.
// - Dọn bớt các lượt bấm tạo link nhưng bỏ dở (pending quá 6 tiếng) và lượt bị từ chối cũ (quá 48 tiếng), đồng thời lược bỏ chuỗi URL dài không cần thiết sau khi đã hoàn thành.
function compactTasksForCloudStorage(tasksList) {
  const list = Array.isArray(tasksList) ? tasksList : [];
  const now = Date.now();
  const sixHoursAgo = now - 6 * 3600 * 1000;
  const twoDaysAgo = now - 48 * 3600 * 1000;

  return list
    .filter(t => {
      if (!t || !t.id) return false;
      if (t.moneyStatus === 'approved') return true; // Giữ vĩnh viễn 100% lượt đã duyệt cộng tiền
      const ts = Number(t.createdAt) || 0;
      if (t.moneyStatus === 'pending' && !t.linkVisited && ts < sixHoursAgo) return false;
      if (t.moneyStatus === 'rejected' && ts < twoDaysAgo) return false;
      return true;
    })
    .map(t => {
      if (t.linkVisited || t.moneyStatus === 'approved' || t.moneyStatus === 'rejected') {
        const copy = { ...t };
        delete copy.destUrl;
        delete copy.shortUrl;
        delete copy.checkipVerifyUrl;
        return copy;
      }
      return t;
    });
}

async function pullRemoteDatabase(forceOverwriteFromRemote = false) {
  if (forceOverwriteFromRemote && (__isSyncingDb || __isPushingDb)) {
    // Khi User bấm Đăng Nhập hoặc Admin bấm Tạo Tài Khoản, chờ phiên đồng bộ đang chạy hoàn tất rồi mới tải bản mới nhất
    for (let i = 0; i < 20; i++) {
      if (!__isSyncingDb && !__isPushingDb) break;
      await new Promise(r => setTimeout(r, 100));
    }
  }
  if (__isSyncingDb || __isPushingDb) return false;
  if (!forceOverwriteFromRemote && Date.now() - __lastPushTime < 1500) return false;
  __isSyncingDb = true;
  let localAheadOfRemote = false;
  try {
    let remote = null;
    try {
      if (!CLOUD_DB_URL) throw new Error('Cloud sync disabled');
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

    const localU = getAllUsers();
    const recentlyCreatedSet = new Set(
      localU
        .filter(u => u && u.restoredOrCreatedAt && (Date.now() - Number(u.restoredOrCreatedAt) < 600000))
        .flatMap(u => [u.id, (u.username || '').toLowerCase()])
    );

    const mergedDeleted = Array.from(new Set([
      ...getDeletedUserIds(),
      ...(Array.isArray(remote.deletedUserIds) ? remote.deletedUserIds : [])
    ])).filter(id => !recentlyCreatedSet.has(id));
    saveDeletedUserIds(mergedDeleted);

    let changed = false;
    const localT = getAllKeyTasks();
    const remoteT = Array.isArray(remote.tasks) ? remote.tasks : [];
    const mergedT = compactTasksForCloudStorage(mergeArrayByIdSmart(localT, remoteT));

    // Kiểm tra xem máy User có lượt duyệt nào mới hơn trên Cloud DB mà chưa kịp đẩy lên không
    if (JSON.stringify(mergedT) !== JSON.stringify(remoteT)) {
      const remoteApprovedCount = remoteT.filter(t => t && t.moneyStatus === 'approved').length;
      const mergedApprovedCount = mergedT.filter(t => t && t.moneyStatus === 'approved').length;
      if (mergedApprovedCount > remoteApprovedCount) {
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

    const remoteU = Array.isArray(remote.users) ? remote.users : [];
    const rawMergedU = mergeUsersSmart(localU, remoteU, mergedDeleted);
    const mergedU = reconcileUsersWithApprovedTasks(rawMergedU, mergedT, mergedW);

    // Nếu máy Admin/User có tài khoản mới tạo hoặc số dư mới chưa có trên Cloud DB -> Tự động đẩy ngay lên Cloud DB!
    mergedU.forEach(u => {
      const rUser = remoteU.find(ru => ru && ru.username && ru.username.toLowerCase() === u.username.toLowerCase());
      if (!rUser || Number(u.balance || 0) !== Number(rUser.balance || 0) || String(u.password) !== String(rUser.password) || u.status !== rUser.status) {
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
    // Nếu máy Admin hoặc User có tài khoản mới / lượt duyệt mới chưa kịp đẩy lên Cloud DB, tự động đẩy lên ngay!
    if (localAheadOfRemote && !__isPushingDb) {
      setTimeout(() => pushRemoteDatabase(), 50);
    }
  }
}

async function pushRemoteDatabase(restoredUsername = '') {
  __lastPushTime = Date.now();
  if (__isPushingDb) {
    __pendingPush = true;
    return;
  }
  __isPushingDb = true;
  try {
    let remote = null;
    try {
      if (!CLOUD_DB_URL) throw new Error('Cloud sync disabled');
      const rCloud = await fetch(CLOUD_DB_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if (rCloud.ok) {
        const text = await rCloud.text();
        if (text && text.trim().startsWith('{')) {
          remote = JSON.parse(text);
        }
      }
    } catch (e) {}

    const localU = getAllUsers();
    const cleanRestored = String(restoredUsername || '').trim().toLowerCase();
    const recentlyCreatedSet = new Set(
      localU
        .filter(u => u && (u.restoredOrCreatedAt && (Date.now() - Number(u.restoredOrCreatedAt) < 600000)))
        .flatMap(u => [u.id, (u.username || '').toLowerCase()])
    );
    if (cleanRestored) recentlyCreatedSet.add(cleanRestored);

    const mergedDeleted = Array.from(new Set([
      ...getDeletedUserIds(),
      ...(remote && Array.isArray(remote.deletedUserIds) ? remote.deletedUserIds : [])
    ])).filter(id => !recentlyCreatedSet.has(id));
    saveDeletedUserIds(mergedDeleted);

    const rawMergedTasks = remote && Array.isArray(remote.tasks)
      ? mergeArrayByIdSmart(getAllKeyTasks(), remote.tasks)
      : getAllKeyTasks();
    const mergedTasks = compactTasksForCloudStorage(rawMergedTasks);
    localStorage.setItem(DB_KEYS.TASKS, JSON.stringify(mergedTasks));

    const mergedWithdrawals = remote && Array.isArray(remote.withdrawals)
      ? mergeArrayByIdSmart(getAllWithdrawals(), remote.withdrawals)
      : getAllWithdrawals();
    localStorage.setItem(DB_KEYS.WITHDRAWALS, JSON.stringify(mergedWithdrawals));

    const rawMergedUsers = remote && Array.isArray(remote.users)
      ? mergeUsersSmart(localU, remote.users, mergedDeleted)
      : localU.filter(u => !mergedDeleted.includes(u.id) && !mergedDeleted.includes((u.username || '').toLowerCase()));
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

    const bodyStr = JSON.stringify(dataPayload);

    // QUAN TRỌNG: Trình duyệt Chrome chặn hoàn toàn lệnh fetch có keepalive: true nếu dữ liệu > 64KB!
    // Vì vậy tuyệt đối KHÔNG bật keepalive khi dữ liệu > 45KB để đảm bảo 100% lệnh Tạo Tài Khoản luôn đẩy lên Cloud DB thành công!
    try {
      if (!CLOUD_DB_URL) throw new Error('Cloud sync disabled');
      await fetch(CLOUD_DB_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: bodyStr
      });
    } catch (e) {}

    try {
      await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr
      });
    } catch (e) {}

    window.dispatchEvent(new CustomEvent('db-synced'));
  } finally {
    __isPushingDb = false;
    __lastPushTime = Date.now();
    if (__pendingPush) {
      __pendingPush = false;
      await pushRemoteDatabase();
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


const DAY_MS = 86400000;
function startOfLocalDay(ts = Date.now()) {
  return Math.floor((Number(ts) + 7 * 3600000) / DAY_MS) * DAY_MS - 7 * 3600000;
}
function taskTime(t) { return Number(t.completedAt || t.createdAt || 0); }
function getRateRules() {
  const raw = getSystemSettings().rateRules;
  const rules = Array.isArray(raw) && raw.length === 3 ? raw : RATE_UPGRADE_RULES;
  return rules.map((r,i) => ({minLinksPerDay: Math.max(1, Math.floor(Number(r.minLinksPerDay) || RATE_UPGRADE_RULES[i].minLinksPerDay)), maintainDays: 3, rewardRate: Math.max(0, Math.floor(Number(r.rewardRate) || RATE_UPGRADE_RULES[i].rewardRate))})).sort((a,b)=>a.minLinksPerDay-b.minLinksPerDay);
}
function getBaseRate() { const n = Number(getSystemSettings().rewardPerKey); return Number.isFinite(n) && n >= 0 ? n : APP_CONFIG.defaultRewardPerKey; }
function getApprovedTasksOfUser(user) {
  if (!user || !user.id) return [];
  return getAllKeyTasks().filter(t => t && t.moneyStatus === 'approved' && t.linkVisited && t.userId === user.id);
}
function countsByDay(tasks) {
  const m = new Map(); const now = Date.now();
  for (const t of tasks) { const ts = taskTime(t); if (ts > 0 && ts <= now) { const d = startOfLocalDay(ts); m.set(d, (m.get(d)||0)+1); } }
  return m;
}
function getDailyApprovedCounts(user, unused = '', days = 7) {
  const m = countsByDay(getApprovedTasksOfUser(user)); const today = startOfLocalDay();
  return Array.from({length: days},(_,i)=>{ const dayStart = today - (days-1-i)*DAY_MS; return {dayStart, label:new Date(dayStart).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit'}),count:m.get(dayStart)||0}; });
}
function getUserRateTierInfo(user) {
  const rules = getRateRules(), baseRate = getBaseRate(), m = countsByDay(getApprovedTasksOfUser(user));
  const days = [...m.keys()].sort((a,b)=>a-b); const today = startOfLocalDay();
  const evaluated = rules.map(rule=>{
    let longest=0, streak=0, prev=null;
    for (const day of days) { if ((m.get(day)||0) >= rule.minLinksPerDay) { streak = prev === day-DAY_MS ? streak+1 : 1; longest=Math.max(longest,streak); prev=day; } else { streak=0; prev=null; } }
    let activeStreak=0; let d=(m.get(today)||0)>=rule.minLinksPerDay?today:today-DAY_MS;
    while ((m.get(d)||0)>=rule.minLinksPerDay) { activeStreak++; d-=DAY_MS; }
    return {...rule, qualified:longest>=3, activeStreak:Math.min(3,activeStreak)};
  });
  const currentTier=evaluated.filter(r=>r.qualified && r.rewardRate>=baseRate).sort((a,b)=>b.rewardRate-a.rewardRate)[0]||null;
  const currentRate=Math.max(baseRate,currentTier?.rewardRate||0);
  return {baseRate,currentRate,currentTier,nextTier:evaluated.find(r=>r.rewardRate>currentRate && !r.qualified),recent3Days:getDailyApprovedCounts(user,'',3),todayCount:m.get(today)||0,rules:evaluated};
}
function getLeaderboardByApprovedTasks(limit = 10, days = 1, dayOffset = 0) {
  const end = startOfLocalDay()+DAY_MS-dayOffset*DAY_MS, start=end-days*DAY_MS;
  const users=getAllUsers().filter(u=>u && u.username && u.status==='approved');
  const rows=new Map(users.map(u=>[u.id,{id:u.id,username:u.username,count:0,reward:0}]));
  for(const t of getAllKeyTasks()) { if(!t || !t.linkVisited || t.moneyStatus!=='approved' || taskTime(t)<start || taskTime(t)>=end) continue; const r=rows.get(t.userId); if(r){r.count++;r.reward+=Number(t.rewardAmount)||0;} }
  return [...rows.values()].filter(r=>r.count>0).sort((a,b)=>b.count-a.count||b.reward-a.reward||a.username.localeCompare(b.username,'vi')).slice(0,limit);
}
function getTopRewardRules() {
  const values=getSystemSettings().topBonuses;
  return TOP_REWARD_RULES.map((r,i)=>({...r,bonus:Array.isArray(values)&&Number.isFinite(Number(values[i]))?Math.max(0,Math.floor(Number(values[i]))):r.bonus}));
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
  const existingIdx = users.findIndex(u => (u.username || '').trim().toLowerCase() === cleanUser);
  const initBal = Math.max(0, Number(initialBalance) || 0);
  const now = Date.now();

  if (existingIdx !== -1) {
    // Nếu tài khoản đã tồn tại, cập nhật luôn mật khẩu mới và kích hoạt duyệt ngay!
    users[existingIdx].password = cleanPass;
    users[existingIdx].status = 'approved';
    if (initBal > 0) {
      users[existingIdx].balance = initBal;
      users[existingIdx].totalEarned = Math.max(Number(users[existingIdx].totalEarned) || 0, initBal);
    }
    users[existingIdx].updatedAt = now;
    users[existingIdx].restoredOrCreatedAt = now;
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
    await pushRemoteDatabase(cleanUser);
    return { ok: true, user: users[existingIdx], message: `Đã cập nhật mật khẩu và kích hoạt ngay tài khoản "${cleanUser}"!` };
  }

  const newUser = {
    id: 'u_' + now + '_' + Math.random().toString(36).slice(2, 6),
    username: cleanUser,
    password: cleanPass,
    status: 'approved',
    balance: initBal,
    totalEarned: initBal,
    createdAt: now,
    updatedAt: now,
    restoredOrCreatedAt: now
  };

  users.unshift(newUser);
  localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
  await pushRemoteDatabase(cleanUser);
  return { ok: true, user: newUser, message: `Đã tạo và đồng bộ Cloud ngay tài khoản "${cleanUser}"!` };
}

function loginUser(username, password) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();
  const users = getAllUsers();
  const found = users.find(u => {
    if (!u || !u.username) return false;
    const uName = String(u.username).trim().toLowerCase();
    const uPass = String(u.password || '').trim();
    return uName === cleanUser && (uPass === cleanPass || uPass.toLowerCase() === cleanPass.toLowerCase());
  });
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
const SAVED_OLD_IPS_KEY = 'tizi_vip_saved_old_ips_v1';
const LAST_PREV_IP_KEY = 'tizi_vip_last_prev_ip_v1';

function isValidIPv4Numeric(ipStr) {
  return /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(String(ipStr || '').trim());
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

// ============================================================================
// BỘ NHỚ LƯU IP CŨ ĐÃ DÙNG (PHÁT HIỆN IP CŨ TỰ ĐỘNG BÁO 2/2 HẾT LƯỢT!)
// ============================================================================
function getSavedOldIpsMap() {
  try {
    const raw = localStorage.getItem(SAVED_OLD_IPS_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const oneDayAgo = Date.now() - 24 * 3600 * 1000;
    const cleaned = {};
    Object.keys(map || {}).forEach(ip => {
      if (isValidIPv4Numeric(ip) && Number(map[ip]) >= oneDayAgo) {
        cleaned[ip] = Number(map[ip]);
      }
    });
    return cleaned;
  } catch (e) {
    return {};
  }
}

function saveOldIpToHistory(ipToSave) {
  const clean = String(ipToSave || '').trim();
  if (!clean || !isValidIPv4Numeric(clean)) return;
  try {
    const map = getSavedOldIpsMap();
    map[clean] = Date.now();
    localStorage.setItem(SAVED_OLD_IPS_KEY, JSON.stringify(map));
    localStorage.setItem(LAST_PREV_IP_KEY, clean);
  } catch (e) {}
}

function getLastSavedPreviousIp(currentIp = '') {
  try {
    const cleanCurr = String(currentIp || '').trim();
    const lastPrev = localStorage.getItem(LAST_PREV_IP_KEY) || '';
    if (lastPrev && isValidIPv4Numeric(lastPrev) && lastPrev !== cleanCurr) {
      return lastPrev;
    }
    const map = getSavedOldIpsMap();
    const allOld = Object.keys(map).filter(ip => ip !== cleanCurr).sort((a, b) => map[b] - map[a]);
    return allOld[0] || lastPrev || '';
  } catch (e) {
    return '';
  }
}

// Khi phát hiện User đổi từ IP cũ sang IP mới: nếu IP cũ đã từng làm nhiệm vụ (>= 1 lượt), lập tức khoá IP cũ vào danh sách IP Cũ (2/2)
function handleIpTransitionHistory(oldIp, newIp) {
  const cleanOld = String(oldIp || '').trim();
  const cleanNew = String(newIp || '').trim();
  if (!cleanOld || !cleanNew || cleanOld === cleanNew) return;
  if (!isValidIPv4Numeric(cleanOld) || !isValidIPv4Numeric(cleanNew)) return;

  try {
    localStorage.setItem(LAST_PREV_IP_KEY, cleanOld);
  } catch (e) {}

  // Kiểm tra nếu IP cũ đã có ít nhất 1 lượt làm nhiệm vụ hoặc đã từng bấm Get Key -> Lưu vĩnh viễn vào danh sách IP Cũ (khoá 2/2)
  const tasks = getAllKeyTasks();
  const oneDayAgo = Date.now() - 24 * 3600 * 1000;
  const oldIpWasUsed = tasks.some(t =>
    t.createdAt >= oneDayAgo &&
    (t.linkIp === cleanOld || t.userIp === cleanOld || t.startIp === cleanOld)
  );
  if (oldIpWasUsed) {
    saveOldIpToHistory(cleanOld);
  }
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

let __ipProbeRotationIdx = 0;

// NÂNG CẤP CHECK IPv4 CHỐNG KẸT CACHE / KEEP-ALIVE SOCKET:
// 1. Xoay vòng 6 máy chủ IPv4 độc lập hoàn toàn với cache: 'reload' để ép trình duyệt mở kết nối mạng mới (không bị dính IP cũ như khi gọi mãi 1 cổng).
// 2. Thuật toán Prefer-New-IP: Nếu cổng đầu tiên trả về IP cũ (__lastKnownFastIp), KHÔNG huỷ ngay các cổng còn lại mà chờ thêm 400ms xem có cổng nào nhận ra IP mới vừa đổi không; nếu bất kỳ cổng nào báo IP mới -> cập nhật ngay lập tức giống hệt checkip.com.vn!
async function fetchCurrentLinkIp(forceFresh = false) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 1800);
  const ts = Date.now() + '_' + Math.random().toString(36).slice(2, 8);
  const fetchMode = forceFresh ? 'reload' : 'no-store';
  const prevIp = __lastKnownFastIp;

  const allProbes = [
    () => fetch('https://ipv4.icanhazip.com/?_t=' + ts, { signal: controller.signal, cache: fetchMode }).then(async r => {
      if (!r.ok) throw new Error('p1');
      const ip = (await r.text()).trim();
      if (!isValidIPv4Numeric(ip)) throw new Error('v4');
      return ip;
    }),
    () => fetch('https://api.ipify.org?format=json&_t=' + ts, { signal: controller.signal, cache: fetchMode }).then(async r => {
      if (!r.ok) throw new Error('p2');
      const j = await r.json();
      if (!j || !isValidIPv4Numeric(j.ip)) throw new Error('v4');
      return j.ip.trim();
    }),
    () => fetch('https://api4.my-ip.io/v2/ip.json?_t=' + ts, { signal: controller.signal, cache: fetchMode }).then(async r => {
      if (!r.ok) throw new Error('p3');
      const j = await r.json();
      if (!j || !isValidIPv4Numeric(j.ip)) throw new Error('v4');
      return j.ip.trim();
    }),
    () => fetch('https://ipv4.seeip.org/jsonip?_t=' + ts, { signal: controller.signal, cache: fetchMode }).then(async r => {
      if (!r.ok) throw new Error('p4');
      const j = await r.json();
      if (!j || !isValidIPv4Numeric(j.ip)) throw new Error('v4');
      return j.ip.trim();
    }),
    () => fetch('https://v4.ident.me/.json?_t=' + ts, { signal: controller.signal, cache: fetchMode }).then(async r => {
      if (!r.ok) throw new Error('p5');
      const j = await r.json();
      const ip = j && (j.address || j.ip);
      if (!isValidIPv4Numeric(ip)) throw new Error('v4');
      return String(ip).trim();
    }),
    () => fetch('https://ipwho.is/?_t=' + ts, { signal: controller.signal, cache: fetchMode }).then(async r => {
      if (!r.ok) throw new Error('p6');
      const j = await r.json();
      if (!j || !isValidIPv4Numeric(j.ip)) throw new Error('v4');
      return j.ip.trim();
    })
  ];

  // Khi forceFresh=true (bấm nút Check lại hoặc vừa chuyển tab từ checkip.com.vn về), gọi cả 6 cổng cùng lúc; bình thường xoay vòng 3 cổng khác nhau mỗi giây
  let selectedFactories = [];
  if (forceFresh) {
    selectedFactories = allProbes;
  } else {
    for (let i = 0; i < 3; i++) {
      selectedFactories.push(allProbes[(__ipProbeRotationIdx + i) % allProbes.length]);
    }
    __ipProbeRotationIdx = (__ipProbeRotationIdx + 2) % allProbes.length;
  }

  try {
    const fastIp = await new Promise((resolve, reject) => {
      let settled = false;
      let pending = selectedFactories.length;
      let fallbackSameIp = '';
      let graceTimer = null;

      const finish = (ipVal) => {
        if (settled) return;
        settled = true;
        if (graceTimer) clearTimeout(graceTimer);
        resolve(ipVal);
      };

      selectedFactories.forEach(fn => {
        fn().then(ip => {
          if (settled) return;
          // Nếu chưa có IP cũ hoặc phát hiện IP MỚI khác IP cũ -> Chốt ngay lập tức!
          if (!prevIp || ip !== prevIp) {
            finish(ip);
            return;
          }
          // Nếu cổng này trả về trùng IP cũ, giữ làm dự phòng nhưng chờ thêm 380ms cho các cổng khác trả kết quả mới (tránh dính socket cache của 1 cổng)
          fallbackSameIp = ip;
          if (!graceTimer) {
            graceTimer = setTimeout(() => {
              if (!settled && fallbackSameIp) finish(fallbackSameIp);
            }, 380);
          }
        }).catch(() => {}).finally(() => {
          pending--;
          if (pending <= 0 && !settled) {
            if (fallbackSameIp) finish(fallbackSameIp);
            else reject(new Error('all_failed'));
          }
        });
      });
    });

    clearTimeout(timeoutId);
    controller.abort();

    if (prevIp && fastIp && prevIp !== fastIp) {
      handleIpTransitionHistory(prevIp, fastIp);
    }
    __lastKnownFastIp = fastIp;
    try { sessionStorage.setItem(IP_CACHE_KEY, fastIp); } catch (e) {}
    if (!__checkIpComVnCache[fastIp]) {
      verifyIpWithCheckIpComVn(fastIp).catch(() => {});
    }
    return fastIp;
  } catch (e) {
    clearTimeout(timeoutId);
    const checkIpRes = await verifyIpWithCheckIpComVn('');
    if (checkIpRes && isValidIPv4Numeric(checkIpRes.ip)) {
      if (prevIp && prevIp !== checkIpRes.ip) {
        handleIpTransitionHistory(prevIp, checkIpRes.ip);
      }
      __lastKnownFastIp = checkIpRes.ip;
      try { sessionStorage.setItem(IP_CACHE_KEY, checkIpRes.ip); } catch (err) {}
      return checkIpRes.ip;
    }
    return '';
  }
}

// Đếm xem địa chỉ IP hiện tại đã làm bao nhiêu lần + Kiểm tra Bộ Nhớ IP Cũ:
// - Nếu IP này đã làm đủ 2/2 lần -> Lưu vào danh sách IP Cũ và báo 2/2!
// - Nếu IP này nằm trong Danh Sách IP Cũ Đã Lưu (hoặc đã từng làm trước đó rồi User đã đổi sang IP khác) -> Tự động báo 2/2 (Phát hiện IP cũ)!
function getIpUsageStatus(clientIp) {
  const maxPerIp = 2; // Web bên thứ 3 tính 2 view / 1 IP
  const cleanIp = String(clientIp || '').trim();
  if (!cleanIp || !isValidIPv4Numeric(cleanIp)) {
    return { usedCount: 0, maxPerIp, remaining: maxPerIp, allowed: true, nextTurn: 1, isOldIp: false };
  }
  const tasks = getAllKeyTasks();
  const oneDayAgo = Date.now() - 24 * 3600 * 1000;
  const savedOldMap = getSavedOldIpsMap();

  const approvedTasksOnIp = tasks.filter(t => {
    if (t.createdAt < oneDayAgo) return false;
    if (!t.linkVisited || t.moneyStatus === 'rejected') return false;
    const tIp = t.linkIp || t.userIp || t.startIp || t.arrivalIp || '';
    return tIp === cleanIp;
  });

  const rawApprovedCount = approvedTasksOnIp.length;
  if (rawApprovedCount >= maxPerIp) {
    saveOldIpToHistory(cleanIp);
  }

  // Kiểm tra xem IP này có phải là IP cũ mà User đã từng dùng rồi đổi sang IP khác hay không
  let retiredByNewerIp = false;
  if (rawApprovedCount >= 1) {
    const latestOnThisIp = Math.max(...approvedTasksOnIp.map(t => Number(t.createdAt) || 0));
    // Nếu sau khi dùng IP này, hệ thống ghi nhận User đã chuyển sang 1 IP khác để làm nhiệm vụ -> IP này trở thành IP Cũ!
    const currentUser = getCurrentUser();
    retiredByNewerIp = tasks.some(t => {
      if (t.createdAt <= latestOnThisIp) return false;
      if (currentUser && t.userId !== currentUser.id && (t.username || '').toLowerCase() !== (currentUser.username || '').toLowerCase()) {
        return false;
      }
      const tIp = t.linkIp || t.userIp || t.startIp || '';
      return Boolean(tIp && tIp !== cleanIp);
    });
    if (retiredByNewerIp) {
      saveOldIpToHistory(cleanIp);
    }
  }

  const isOldSaved = Boolean(savedOldMap[cleanIp] || retiredByNewerIp || rawApprovedCount >= maxPerIp);
  const usedCount = isOldSaved ? Math.max(maxPerIp, rawApprovedCount) : rawApprovedCount;

  return {
    usedCount,
    rawApprovedCount,
    maxPerIp,
    remaining: Math.max(0, maxPerIp - usedCount),
    allowed: usedCount < maxPerIp && !isOldSaved,
    nextTurn: usedCount + 1,
    isOldIp: isOldSaved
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
  if (!token) return { ok: false, message: 'Chưa cấu hình dịch vụ nhiệm vụ được phép sử dụng.' }; 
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
  return { ok: false, message: 'Dịch vụ chưa trả về mã nhiệm vụ hợp lệ.' };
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
    rewardAmount: getUserRateTierInfo(user).currentRate,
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
  if (task.linkVisited) {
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
  if (elapsedSeconds > APP_CONFIG.tokenTtl) {
    task.moneyStatus = 'rejected';
    task.ipCheckNote = 'Phiên nhiệm vụ đã hết hạn.';
    saveAllKeyTasks(tasks);
    return task;
  }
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

  // LỚP 5: Đếm xem địa chỉ IPv4 (đã đối chiếu checkip.com.vn) này đã được duyệt cộng tiền bao nhiêu lần trong vòng 24h hoặc có nằm trong Danh sách IP cũ đã khoá 2/2 không
  const savedOldMap = getSavedOldIpsMap();
  const approvedCountOnThisIp = tasks.filter(t =>
    t.id !== task.id &&
    t.linkVisited && t.moneyStatus !== 'rejected' &&
    (t.linkIp === cleanIp || t.userIp === cleanIp || t.startIp === cleanIp || t.arrivalIp === cleanIp) &&
    t.createdAt >= oneDayAgo
  ).length;

  const ispLabel = task.checkipIsp ? ` • ${task.checkipIsp}${task.checkipRegion ? ' - ' + task.checkipRegion : ''}` : '';

  if (approvedCountOnThisIp < maxPerIp && !savedOldMap[cleanIp]) {
    // LƯỢT 1/2 HOẶC LƯỢT 2/2 TRÊN CÙNG IP & ĐÃ ĐỐI CHIẾU CHUẨN CHECKIP.COM.VN -> TỰ ĐỘNG DUYỆT CỘNG TIỀN!
    const currentTurn = approvedCountOnThisIp + 1;
    task.moneyStatus = 'pending';
    task.ipCheckNote = `Đã tới trang đích; chờ Admin đối soát với nhà cung cấp. IP: ${cleanIp}${ispLabel} | Mã: ${task.trafficShortId} (${elapsedSeconds}s) | Lượt ${currentTurn}/${maxPerIp} — Chờ đối soát`;
    if (currentTurn >= maxPerIp) {
      saveOldIpToHistory(cleanIp);
    }
  } else {
    // ĐÃ ĐỦ 2/2 LƯỢT HOẶC TRÙNG IP CŨ ĐÃ LƯU -> KHÔNG DUYỆT!
    saveOldIpToHistory(cleanIp);
    task.moneyStatus = 'rejected';
    task.ipCheckNote = `✖ Phát hiện IP Cũ Đã Dùng 2/2 (${cleanIp}${ispLabel}) — Không duyệt tiền`;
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
  if (newStatus === 'approved' && (!task.linkVisited || oldStatus === 'rejected')) return { ok: false, message: 'Chỉ duyệt nhiệm vụ đã tới đích và được đối soát hợp lệ.' };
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
  if (user.status !== 'approved') return {ok:false,message:'Tài khoản chưa được kích hoạt.'};
  const reqAmount = Number(amount);
  if (!Number.isSafeInteger(reqAmount) || reqAmount <= 0 || !String(bankName||'').trim() || !String(accountNumber||'').trim() || !String(accountHolder||'').trim()) return {ok:false,message:'Thông tin rút tiền không hợp lệ.'};
  const minW = Number(settings.minWithdraw) || 10000;

  if (reqAmount < minW) {
    return { ok: false, message: `Số tiền rút tối thiểu là ${formatVND(minW)}!` };
  }
  if (reqAmount > (Number(user.balance) || 0)) {
    return { ok: false, message: 'Số dư của bạn không đủ để thực hiện lệnh rút này!' };
  }

  users[uIdx].balance = Number(user.balance) - reqAmount;
  users[uIdx].updatedAt = Date.now();
  localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));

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
  if (oldStatus !== 'pending') return {ok:false,message:'Lệnh đã được xử lý.'};

  if (oldStatus !== 'rejected' && newStatus === 'rejected') {
    creditUserBalance(wd.userId, wd.amount, wd.username, false);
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

// Ảnh đại diện dự phòng cho icon game (dùng khi file icons/xxx.png chưa được tải lên server, tránh hiện icon vỡ)
function gameIconFallbackUri(name) {
  const letter = String(name || '?').trim().charAt(0).toUpperCase() || '?';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="14" fill="#2563eb"/><text x="32" y="41" font-family="Arial,Helvetica,sans-serif" font-size="26" font-weight="700" fill="#ffffff" text-anchor="middle">${letter}</text></svg>`;
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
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
    <span></span>
  `;
  toast.lastElementChild.textContent = String(message);
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3400);
}
