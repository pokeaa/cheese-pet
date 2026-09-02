// 起司桌宠 - Electron 主进程
// 透明无边框置顶窗口，悬浮在桌面之上，可被 JS 移动/拖拽
const { app, BrowserWindow, ipcMain, Menu, screen, powerMonitor, Tray } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

// 无 GPU 环境下用软件渲染（透明窗口只显示 PNG，不需要硬件加速）
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('disable-gpu');
// 关闭原生窗口遮挡检测：它会把置顶透明窗口误判为被遮挡而压到下面
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

let win = null;
let tray = null;

const WIN_W = 300;
const WIN_H = 330;

function keepOnTop() {
  // 反复重申置顶，防止被其他窗口/置顶窗口压到下面
  if (win && !win.isDestroyed()) {
    win.setAlwaysOnTop(true, 'screen-saver');
  }
}

function createWindow() {
  const primary = screen.getPrimaryDisplay().workArea;

  win = new BrowserWindow({
    width: WIN_W,
    height: WIN_H,
    x: Math.round(primary.x + (primary.width - WIN_W) / 2),
    y: Math.round(primary.y + primary.height - WIN_H - 40),
    transparent: true,          // 透明背景
    frame: false,               // 无边框
    alwaysOnTop: true,          // 置顶
    skipTaskbar: true,          // 不占任务栏
    resizable: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, 'pet.html'));
  win.setIgnoreMouseEvents(false);
  win.setMenu(null);

  // 只在 macOS/Linux 生效；Windows 上调它会干扰置顶
  if (process.platform !== 'win32') {
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  }

  win.once('ready-to-show', () => {
    keepOnTop();
    console.log('[cheese] window shown, alwaysOnTop =', win.isAlwaysOnTop());
  });
  win.webContents.on('render-process-gone', (e, details) => {
    console.log('[cheese] renderer gone: reason=' + details.reason + ' exitCode=' + details.exitCode);
  });
  win.webContents.on('did-fail-load', (e, code, desc) => {
    console.log('[cheese] fail-load: ' + code + ' ' + desc);
  });
  win.webContents.on('did-finish-load', () => {
    console.log('[cheese] did-finish-load');
  });
  win.webContents.on('console-message', (e, level, message, line, sourceId) => {
    console.log('[cheese] renderer(' + level + '): ' + message);
  });
  win.on('show', () => keepOnTop());
  // 被其他应用抢焦点时立即重申置顶
  win.on('focus', () => keepOnTop());
  win.on('closed', () => { win = null; });

  // 每 2.5 秒重申一次置顶（稳健）
  const topTimer = setInterval(keepOnTop, 2500);
  topTimer.unref && topTimer.unref();
  win._topTimer = topTimer;
}

function createTray() {
  const iconPath = path.join(__dirname, 'tray.png');
  if (!fs.existsSync(iconPath)) return;
  tray = new Tray(iconPath);
  tray.setToolTip('起司桌宠');
  function updateMenu() {
    const visible = win && !win.isDestroyed() && win.isVisible();
    const menu = Menu.buildFromTemplate([
      { label: visible ? '🙈 隐藏桌宠' : '👀 显示桌宠', click: () => togglePetWindow() },
      { label: '🐱 切换宠物', submenu: [
        { label: '🧀 起司', click: () => win && win.webContents.send('pet-act', 'pet-cheese') },
        { label: '🐆 豹猫', click: () => win && win.webContents.send('pet-act', 'pet-leopard') },
        { label: '🐈 阿比', click: () => win && win.webContents.send('pet-act', 'pet-abyssinian') },
        { label: '🐰 537', click: () => win && win.webContents.send('pet-act', 'pet-537') },
        { label: '🧳 旅行537', click: () => win && win.webContents.send('pet-act', 'pet-travel537') },
        { label: '🌙 美少女战士537', click: () => win && win.webContents.send('pet-act', 'pet-sailor537') },
        { label: '🍞 麵包537', click: () => win && win.webContents.send('pet-act', 'pet-bread537') },
      ]},
      { type: 'separator' },
      { label: '退出起司', click: () => app.quit() },
    ]);
    tray.setContextMenu(menu);
  }
  tray.on('click', () => {
    if (win && !win.isDestroyed()) {
      if (win.isVisible()) { win.focus(); }
      else { win.show(); win.setAlwaysOnTop(true, 'screen-saver'); }
    }
    updateMenu();
  });
  tray.on('right-click', () => updateMenu());
  updateMenu();
  return tray;
}

function togglePetWindow() {
  if (!win || win.isDestroyed()) return;
  if (win.isVisible()) {
    win.hide();
  } else {
    win.show();
    win.setAlwaysOnTop(true, 'screen-saver');
    win.focus();
  }
  if (tray && !tray.isDestroyed()) {
    const visible = win && !win.isDestroyed() && win.isVisible();
    const menu = Menu.buildFromTemplate([
      { label: visible ? '🙈 隐藏桌宠' : '👀 显示桌宠', click: () => togglePetWindow() },
      { label: '🐱 切换宠物', submenu: [
        { label: '🧀 起司', click: () => win && win.webContents.send('pet-act', 'pet-cheese') },
        { label: '🐆 豹猫', click: () => win && win.webContents.send('pet-act', 'pet-leopard') },
        { label: '🐈 阿比', click: () => win && win.webContents.send('pet-act', 'pet-abyssinian') },
        { label: '🐰 537', click: () => win && win.webContents.send('pet-act', 'pet-537') },
        { label: '🧳 旅行537', click: () => win && win.webContents.send('pet-act', 'pet-travel537') },
        { label: '🌙 美少女战士537', click: () => win && win.webContents.send('pet-act', 'pet-sailor537') },
        { label: '🍞 麵包537', click: () => win && win.webContents.send('pet-act', 'pet-bread537') },
      ]},
      { type: 'separator' },
      { label: '退出起司', click: () => app.quit() },
    ]);
    tray.setContextMenu(menu);
  }
}

app.whenReady().then(() => {
  console.log('[cheese] main ready');
  createWindow();
  createTray();
  startWb(); // 启动暴富喵管家定时查询
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

// 配置读写：渲染进程不用 localStorage（本环境会死锁），改存主进程 userData JSON
function cfgFile(){ return path.join(app.getPath('userData'), 'cheese-cfg.json'); }
ipcMain.handle('pet-getcfg', () => {
  try { return JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch(e){ return null; }
});
ipcMain.on('pet-savecfg', (e, cfg) => {
  try { fs.writeFileSync(cfgFile(), JSON.stringify(cfg || {})); }
  catch(err){ console.log('[cheese] savecfg err: ' + err.message); }
});

// 冷知识池：渲染进程通过 IPC 读取外部 JSON，便于定期更新
function factsFile(){ return path.join(__dirname, '..', 'facts.json'); }
ipcMain.handle('pet-getfacts', () => {
  try { return JSON.parse(fs.readFileSync(factsFile(), 'utf8')); }
  catch(err){ console.log('[cheese] getfacts err: ' + err.message); return []; }
});

// 背单词词汇库：主进程内存缓存，避免重复读 ~1.6MB JSON
let _wordsCache = null;
function wordsFile(){ return path.join(__dirname, '..', 'words.json'); }
ipcMain.handle('pet-getwords', () => {
  if (_wordsCache) return _wordsCache;
  try { _wordsCache = JSON.parse(fs.readFileSync(wordsFile(), 'utf8')); return _wordsCache; }
  catch(err){ console.log('[cheese] getwords err: ' + err.message); return null; }
});

// 背单词进度：独立 JSON 文件（区别于 cheese-cfg.json）
function vocabFile(){ return path.join(app.getPath('userData'), 'cheese-vocab.json'); }
ipcMain.handle('pet-getvocab', () => {
  try { return JSON.parse(fs.readFileSync(vocabFile(), 'utf8')); }
  catch(e){ return null; }
});
ipcMain.handle('pet-savevocab', async (e, data) => {
  try { fs.writeFileSync(vocabFile(), JSON.stringify(data || {})); return true; }
  catch(err){ console.log('[cheese] savevocab err: ' + err.message); return false; }
});

// 让窗口整体移动（散步 / 拖拽用）
ipcMain.on('pet-move', (e, { x, y }) => {
  if (win) win.setPosition(Math.round(x), Math.round(y));
});
// 获取当前窗口位置
ipcMain.on('pet-getpos', (e) => {
  if (win) e.returnValue = win.getPosition();
  else e.returnValue = [0, 0];
});
// 调整窗口大小（配合缩放）
ipcMain.on('pet-resize', (e, { w, h }) => {
  if (win) win.setSize(Math.max(120, Math.round(w)), Math.max(140, Math.round(h)));
});
// 系统空闲秒数（渲染进程轮询，判断用户是否在工作/休息）
ipcMain.on('pet-idle', (e) => {
  try { e.returnValue = powerMonitor.getSystemIdleTime(); }
  catch { e.returnValue = 0; }
});
// 查 Outlook 邮件：跑 PowerShell COM 脚本（opts.mode='recent' 时额外读最近邮件，方便测试预处理）
ipcMain.on('pet-checkmail', (e, opts) => {
  const ps1 = path.join(__dirname, 'email_check.ps1');
  const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1];
  const recent = (opts && opts.mode === 'recent') ? (opts.recentCount || 10) : 0;
  if (recent > 0) args.push('-RecentCount', String(Math.min(50, Math.max(1, recent))));
  execFile('powershell.exe', args,
    { timeout: 25000, maxBuffer: 2 * 1024 * 1024, windowsHide: true, encoding: 'utf8' },
    (err, stdout, stderr) => {
      if (err) {
        e.sender.send('pet-mail-result', { ok: false, msg: String(err.message || stderr || '').slice(0, 300) });
        return;
      }
      const emails = [];
      for (const l of stdout.split(/\r?\n/)) {
        if (l.startsWith('MAIL|')) {
          const p = l.split('|');
          emails.push({ entryId: p[1] || '', time: p[2] || '', sender: p[3] || '', subject: p[4] || '', body: p.slice(5).join('|') || '', recent: false });
        } else if (l.startsWith('RECENT|')) {
          const p = l.split('|');
          emails.push({ entryId: p[1] || '', time: p[2] || '', sender: p[3] || '', subject: p[4] || '', body: p.slice(5).join('|') || '', recent: true });
        } else if (l.startsWith('ERROR|')) {
          e.sender.send('pet-mail-result', { ok: false, msg: l.slice(6) });
          return;
        }
      }
      e.sender.send('pet-mail-result', { ok: true, emails, recentMode: recent > 0 });
    });
});
// 在 Outlook 中打开指定 EntryID 的邮件
ipcMain.on('pet-openmail', (e, entryId) => {
  const ps1 = path.join(__dirname, 'email_check.ps1');
  execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', ps1, '-OpenEntryID', String(entryId)],
    { timeout: 15000, maxBuffer: 512 * 1024, windowsHide: true, encoding: 'utf8' },
    (err, stdout, stderr) => {
      if (err) {
        e.sender.send('pet-openmail-result', { ok: false, msg: String(err.message || stderr || '').slice(0, 300) });
        return;
      }
      for (const l of stdout.split(/\r?\n/)) {
        if (l.startsWith('OPENED|OK')) {
          e.sender.send('pet-openmail-result', { ok: true });
          return;
        } else if (l.startsWith('ERROR|')) {
          e.sender.send('pet-openmail-result', { ok: false, msg: l.slice(6) });
          return;
        }
      }
      e.sender.send('pet-openmail-result', { ok: true });
    });
});
// 右键菜单
ipcMain.on('pet-menu', () => {
  if (!win) return;
  const menu = Menu.buildFromTemplate([
    { label: '🍚 喂食', click: () => win.webContents.send('pet-act', 'feed') },
    { label: '💕 撸猫', click: () => win.webContents.send('pet-act', 'pet') },
    { label: '😴 睡觉', click: () => win.webContents.send('pet-act', 'sleep') },
    { label: '↺ 归位',   click: () => win.webContents.send('pet-act', 'reset') },
    { type: 'separator' },
    { label: '🎉 互动一下', submenu: [
      { label: '👋 招手', click: () => win.webContents.send('pet-act', 'wave') },
      { label: '😳 害羞', click: () => win.webContents.send('pet-act', 'shy') },
      { label: '⭐ 兴奋跳', click: () => win.webContents.send('pet-act', 'jump') },
      { label: '💃 跳舞', click: () => win.webContents.send('pet-act', 'dance') },
      { label: '🧶 逗猫棒', click: () => win.webContents.send('pet-act', 'play') },
    ]},
    { type: 'separator' },
    { label: '💡 帮帮我（卡壳求助）', click: () => win.webContents.send('pet-act', 'help') },
    { label: '🧠 冷知识', click: () => win.webContents.send('pet-act', 'trivia') },
    { label: '🧘 呼吸放松', click: () => win.webContents.send('pet-act', 'breathe') },
    { label: '📧 查 Outlook 邮件', click: () => win.webContents.send('pet-act', 'checkmail') },
    { label: '📚 背单词', click: () => win.webContents.send('pet-act', 'vocab') },
    { label: '💰 暴富喵管家', submenu: [
      { label: '📊 积分总览', click: () => win.webContents.send('pet-act', 'wb-panel') },
      { label: '🔄 立即刷新', click: () => win.webContents.send('pet-act', 'wb-refresh') },
      { label: '✅ 今日签到', click: () => win.webContents.send('pet-act', 'wb-checkin') },
      { label: '🎁 领礼包', click: () => win.webContents.send('pet-act', 'wb-claim-gift') },
      { label: '🎫 领补偿', click: () => win.webContents.send('pet-act', 'wb-claim-comp') },
    ]},
    { label: '⚙️ 提醒设置', click: () => win.webContents.send('pet-act', 'settings') },
    { label: '📏 尺寸', submenu: [
      { label: '小', click: () => win.webContents.send('pet-act', 'size-small') },
      { label: '中', click: () => win.webContents.send('pet-act', 'size-mid') },
      { label: '大', click: () => win.webContents.send('pet-act', 'size-large') },
    ]},
    { label: '🚪 出门', click: () => win.webContents.send('pet-act', 'goout') },
    { label: '🙈 隐藏', click: () => win.webContents.send('pet-act', 'hide') },
    { type: 'separator' },
    { label: '🐱 切换宠物', submenu: [
      { label: '🧀 起司', click: () => win.webContents.send('pet-act', 'pet-cheese') },
      { label: '🐆 豹猫', click: () => win.webContents.send('pet-act', 'pet-leopard') },
      { label: '🐈 阿比', click: () => win.webContents.send('pet-act', 'pet-abyssinian') },
      { label: '🐰 537', click: () => win.webContents.send('pet-act', 'pet-537') },
      { label: '🌙 美少女战士537', click: () => win.webContents.send('pet-act', 'pet-sailor537') },
      { label: '🧳 旅行537', click: () => win.webContents.send('pet-act', 'pet-travel537') },
      { label: '🍞 麵包537', click: () => win.webContents.send('pet-act', 'pet-bread537') },
      { label: '⏭ 下一隻', click: () => win.webContents.send('pet-act', 'pet-next') },
    ]},
    { type: 'separator' },
    { label: '退出起司', click: () => app.quit() },
  ]);
  menu.popup({ window: win });
});
ipcMain.on('pet-quit', () => app.quit());
// 隐藏 / 显示窗口（参考图中「隐藏」按钮）
ipcMain.on('pet-hide', () => { if (win && !win.isDestroyed()) win.hide(); });
ipcMain.on('pet-show', () => {
  if (win && !win.isDestroyed()) {
    win.show();
    win.setAlwaysOnTop(true, 'screen-saver');
    win.focus();
  }
});
ipcMain.on('pet-togglehide', () => togglePetWindow());

// ===== 暴富喵管家：基于本机 WB 登录态查询积分/签到 =====
const AUTH_PATH = path.join(
  process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'),
  'CodeBuddyExtension', 'Data', 'Public', 'auth', 'workbuddy-desktop.info'
);

function loadWbAuth() {
  try { return JSON.parse(fs.readFileSync(AUTH_PATH, 'utf8')); } catch (e) { return null; }
}

async function wbApi(auth, p, method = 'POST', body = '{}') {
  if (!auth) return { code: -2, msg: '未找到登录态' };
  const uid = auth.account.uid;
  const access = auth.auth.accessToken;
  const domain = auth.auth.domain || '';
  const headers = {
    'Accept': 'application/json',
    'Authorization': 'Bearer ' + access,
    'Content-Type': 'application/json',
    'X-User-Id': uid,
    'User-Agent': 'cheese-pet',
  };
  if (domain) headers['X-Domain'] = domain;
  try {
    const r = await fetch('https://www.workbuddy.cn' + p, { method, headers, body });
    const t = await r.text();
    try { return JSON.parse(t); } catch { return { code: r.status, msg: t }; }
  } catch (e) { return { code: -1, msg: String(e) }; }
}

async function pollWb() {
  if (!win || win.isDestroyed()) return;
  const auth = loadWbAuth();
  if (!auth) { win.webContents.send('wb-data', { error: '未找到 WB 登录态，请先登录桌面端' }); return; }
  const [ck, gift, comp] = await Promise.all([
    wbApi(auth, '/v2/billing/meter/checkin-activity-status'),
    wbApi(auth, '/billing/meter/check-gift-claimed'),
    wbApi(auth, '/billing/meter/compensation-status'),
  ]);
  win.webContents.send('wb-data', {
    ts: Date.now(),
    checkin: ck && ck.data ? ck.data : ck,
    gift: gift && gift.data ? gift.data : gift,
    compensation: comp && comp.data ? comp.data : comp,
  });
}

let wbTimer = null;
function startWb() {
  setTimeout(pollWb, 8000);
  wbTimer = setInterval(pollWb, 20 * 60 * 1000);
  if (wbTimer.unref) wbTimer.unref();
}

ipcMain.on('wb-refresh', () => pollWb());
ipcMain.on('wb-checkin', async (e) => {
  const auth = loadWbAuth();
  if (!auth) return e.sender.send('wb-result', { type: 'checkin', ok: false, msg: '未找到登录态' });
  const r = await wbApi(auth, '/v2/billing/meter/daily-checkin');
  e.sender.send('wb-result', { type: 'checkin', ok: !!(r && r.code === 0), data: r });
  pollWb();
});
ipcMain.on('wb-claim-gift', async (e) => {
  const auth = loadWbAuth();
  if (!auth) return e.sender.send('wb-result', { type: 'gift', ok: false, msg: '未找到登录态' });
  const r = await wbApi(auth, '/billing/meter/claim-gift');
  e.sender.send('wb-result', { type: 'gift', ok: !!(r && r.code === 0), data: r });
  pollWb();
});
ipcMain.on('wb-claim-comp', async (e) => {
  const auth = loadWbAuth();
  if (!auth) return e.sender.send('wb-result', { type: 'comp', ok: false, msg: '未找到登录态' });
  const r = await wbApi(auth, '/billing/meter/claim-compensation');
  e.sender.send('wb-result', { type: 'comp', ok: !!(r && r.code === 0), data: r });
  pollWb();
});

// 派猫猫旅行：猫回程时自动把当天可领的积分一次性收回来（日签 + 礼包 + 补偿）
ipcMain.on('wb-travel-collect', async (e) => {
  const auth = loadWbAuth();
  const fail = (msg) => e.sender.send('wb-travel-result', { ok: false, msg });
  if (!auth) return fail('未找到 WB 登录态，请先登录桌面端');
  if (!win || win.isDestroyed()) return fail('窗口已关闭');
  const result = { ok: true, checkin: 0, gift: 0, comp: 0, details: [] };
  try {
    // 1) 日签：今天还没签就补签
    const st = await wbApi(auth, '/v2/billing/meter/checkin-activity-status');
    const ck = st && st.data ? st.data : st;
    if (ck && ck.active && !ck.today_checked_in) {
      const r = await wbApi(auth, '/v2/billing/meter/daily-checkin');
      if (r && r.code === 0) {
        result.checkin = (r.data && r.data.today_credit) || 0;
        result.details.push('日签 +' + result.checkin);
      }
    }
    // 2) 礼包：未领且活动有效就领
    const gs = await wbApi(auth, '/billing/meter/check-gift-claimed');
    const gift = gs && gs.data ? gs.data : gs;
    if (gift && gift.active && !gift.claimed) {
      const r = await wbApi(auth, '/billing/meter/claim-gift');
      if (r && r.code === 0) {
        result.gift = (r.data && (r.data.credit_num || r.data.credit_num)) || 0;
        result.details.push('礼包 +' + result.gift);
      }
    }
    // 3) 补偿：有效且未领就领
    const cs = await wbApi(auth, '/billing/meter/compensation-status');
    const comp = cs && cs.data ? cs.data : cs;
    if (comp && comp.active && !comp.claimed) {
      const r = await wbApi(auth, '/billing/meter/claim-compensation');
      if (r && r.code === 0) {
        result.comp = (r.data && (r.data.credit_num || r.data.amount)) || 0;
        result.details.push('补偿 +' + result.comp);
      }
    }
  } catch (err) {
    return fail('收积分异常：' + String(err && err.message || err));
  }
  pollWb(); // 刷新积分总览
  e.sender.send('wb-travel-result', result);
});

// 所有窗口关闭则退出（macOS 除外）
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('before-quit', () => {
  if (tray && !tray.isDestroyed()) { tray.destroy(); tray = null; }
});
