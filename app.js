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

  // Chế độ tự động duyệt tiền khi hoàn thành tới trang key.html (false = Chờ Admin duyệt tay trong Dashboard, true = Tự động duyệt cộng tiền luôn)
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
// CLOUD REALTIME DATABASE + LOCAL CACHE (ĐỒNG BỘ GIỮA MỌI THIẾT BỊ & TRÌNH DUYỆT)
// ============================================================================
const CLOUD_DB_URL = 'https://api.restful-api.dev/objects/ff808181a09d98f701a2200e1d8d6b39';

const DB_KEYS = {
  USERS: 'gk_system_users_v1',
  CURRENT_USER: 'gk_system_current_user_v1',
  CURRENT_USERNAME: 'gk_system_current_username_v1',
  TASKS: 'gk_system_key_tasks_v1',
  WITHDRAWALS: 'gk_system_withdrawals_v1',
  SETTINGS: 'gk_system_admin_settings_v1',
  ADMIN_SESSION: 'gk_system_admin_logged_v1'
};

let __isSyncingDb = false;
let __lastPushTime = 0;

// Gộp (merge) thông minh dữ liệu giữa máy hiện tại và Cloud Database để không bao giờ bị mất tài khoản mới đăng ký hoặc mất trạng thái Admin vừa duyệt
function mergeUsersList(localUsers, remoteUsers) {
  const map = new Map();
  (Array.isArray(remoteUsers) ? remoteUsers : []).forEach(u => {
    if (u && u.username) map.set(u.username.toLowerCase(), { ...u });
  });
  (Array.isArray(localUsers) ? localUsers : []).forEach(u => {
    if (!u || !u.username) return;
    const key = u.username.toLowerCase();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { ...u });
    } else {
      // Ưu tiên bản ghi có updatedAt mới hơn
      const localTime = Number(u.updatedAt || u.createdAt || 0);
      const remoteTime = Number(existing.updatedAt || existing.createdAt || 0);
      if (localTime > remoteTime) {
        map.set(key, { ...existing, ...u });
      }
    }
  });
  return Array.from(map.values());
}

async function pullRemoteDatabase(forceOverwriteFromRemote = false) {
  if (__isSyncingDb) return false;
  // Nếu vừa mới bấm nút lưu trên máy này trong vòng 1.5 giây thì đợi push xong
  if (!forceOverwriteFromRemote && Date.now() - __lastPushTime < 1500) return false;
  __isSyncingDb = true;
  try {
    let remote = null;
    // 1. Ưu tiên đọc từ Cloud Database toàn cầu (hoạt động trên cả Vercel, điện thoại, ẩn danh, máy khác)
    try {
      const rCloud = await fetch(CLOUD_DB_URL + '?t=' + Date.now(), { cache: 'no-store' });
      if (rCloud.ok) {
        const jCloud = await rCloud.json();
        if (jCloud && jCloud.data && typeof jCloud.data === 'object') {
          remote = jCloud.data;
        }
      }
    } catch (e) {}

    // 2. Nếu chạy local server.py mà offline thì fallback sang /api/db
    if (!remote) {
      try {
        const rLocal = await fetch('/api/db?t=' + Date.now(), { cache: 'no-store' });
        if (rLocal.ok) {
          remote = await rLocal.json();
        }
      } catch (e) {}
    }

    if (!remote || typeof remote !== 'object') return false;

    let changed = false;
    if (Array.isArray(remote.users)) {
      const nextStr = JSON.stringify(remote.users);
      if (localStorage.getItem(DB_KEYS.USERS) !== nextStr) {
        localStorage.setItem(DB_KEYS.USERS, nextStr);
        changed = true;
      }
    }
    if (Array.isArray(remote.tasks)) {
      const nextStr = JSON.stringify(remote.tasks);
      if (localStorage.getItem(DB_KEYS.TASKS) !== nextStr) {
        localStorage.setItem(DB_KEYS.TASKS, nextStr);
        changed = true;
      }
    }
    if (Array.isArray(remote.withdrawals)) {
      const nextStr = JSON.stringify(remote.withdrawals);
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
  const dataPayload = {
    users: getAllUsers(),
    tasks: getAllKeyTasks(),
    withdrawals: getAllWithdrawals(),
    settings: getSystemSettings(),
    updatedAt: Date.now()
  };

  // 1. Lưu lên Cloud Database toàn cầu
  try {
    await fetch(CLOUD_DB_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'webkey_db_v1',
        data: dataPayload
      })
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

// Tự động kết nối Cloud Database ngay khi mở trang và đồng bộ liên tục mỗi 2.5 giây
if (typeof window !== 'undefined') {
  pullRemoteDatabase(true);
  setInterval(() => pullRemoteDatabase(false), 2500);
}

function getSystemSettings() {
  try {
    const raw = localStorage.getItem(DB_KEYS.SETTINGS);
    if (!raw) {
      const def = {
        rewardPerKey: APP_CONFIG.defaultRewardPerKey,
        autoApproveTaskMoney: APP_CONFIG.autoApproveTaskMoney,
        minWithdraw: 10000
      };
      localStorage.setItem(DB_KEYS.SETTINGS, JSON.stringify(def));
      return def;
    }
    return JSON.parse(raw);
  } catch (e) {
    return {
      rewardPerKey: APP_CONFIG.defaultRewardPerKey,
      autoApproveTaskMoney: APP_CONFIG.autoApproveTaskMoney,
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

function registerUser(username, password) {
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanPass = String(password || '').trim();
  if (!cleanUser || cleanUser.length < 3) {
    return { ok: false, message: 'Tên tài khoản phải từ 3 ký tự trở lên!' };
  }
  if (!cleanPass || cleanPass.length < 3) {
    return { ok: false, message: 'Mật khẩu phải từ 3 ký tự trở lên!' };
  }
  const users = getAllUsers();
  if (users.some(u => u.username.toLowerCase() === cleanUser)) {
    return { ok: false, message: 'Tên tài khoản này đã tồn tại!' };
  }
  const newUser = {
    id: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    username: cleanUser,
    password: cleanPass,
    status: 'pending', // Bắt buộc phải chờ Admin duyệt mới được Get Key
    balance: 0,
    totalEarned: 0,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  users.unshift(newUser);
  saveAllUsers(users);
  localStorage.setItem(DB_KEYS.CURRENT_USER, newUser.id);
  localStorage.setItem(DB_KEYS.CURRENT_USERNAME, newUser.username);
  return { ok: true, user: newUser, message: 'Đăng ký thành công! Vui lòng chờ Admin duyệt tài khoản.' };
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

// Xoá vĩnh viễn tài khoản của member khỏi hệ thống
function adminDeleteUser(userId) {
  const users = getAllUsers();
  const target = users.find(u => u.id === userId);
  if (!target) return { ok: false, message: 'Không tìm thấy tài khoản!' };

  const remainingUsers = users.filter(u => u.id !== userId);
  saveAllUsers(remainingUsers);

  // Nếu tài khoản đang đăng nhập ở trình duyệt này bị xoá thì đăng xuất luôn
  if (localStorage.getItem(DB_KEYS.CURRENT_USER) === userId) {
    localStorage.removeItem(DB_KEYS.CURRENT_USER);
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

// Khi User bấm Get Key -> Tạo bản ghi nhiệm vụ lấy key
function createKeyTaskRecord(user, game, keyString, tokenShort, shortUrl, destUrl) {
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
    rewardAmount: Number(settings.rewardPerKey) || APP_CONFIG.defaultRewardPerKey,
    linkVisited: false,      // Đã mở tới trang đích key.html hay chưa
    moneyStatus: 'pending',  // 'pending' (Chờ duyệt tiền) | 'approved' (Đã cộng tiền) | 'rejected' (Từ chối cộng tiền)
    createdAt: Date.now(),
    completedAt: null
  };
  tasks.unshift(task);
  saveAllKeyTasks(tasks);
  return task;
}

// Khi User vượt link thành công sang trang đích key.html
function markTaskReachedDestination(taskId) {
  if (!taskId) return null;
  const tasks = getAllKeyTasks();
  const settings = getSystemSettings();
  const idx = tasks.findIndex(t => t.id === taskId);
  if (idx === -1) return null;

  const task = tasks[idx];
  task.linkVisited = true;
  if (!task.completedAt) {
    task.completedAt = Date.now();
  }

  // Nếu Admin bật chế độ Tự động duyệt tiền khi vượt link xong và nhiệm vụ đang ở trạng thái chờ
  if (settings.autoApproveTaskMoney && task.moneyStatus === 'pending') {
    task.moneyStatus = 'approved';
    creditUserBalance(task.userId, task.rewardAmount);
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

function buildDestinationUrl(game, keyString, taskId = '') {
  const dest = new URL('key.html', window.location.origin + window.location.pathname.replace(/\/[^\/]*$/, '/'));
  dest.searchParams.set('game', game.name);
  dest.searchParams.set('gameId', game.id);
  dest.searchParams.set('key', keyString);
  dest.searchParams.set('hours', String(game.hours || 24));
  dest.searchParams.set('devices', String(game.devices || 1));
  if (taskId) {
    dest.searchParams.set('taskId', taskId);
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
