// 起司桌宠 - preload：给渲染进程暴露安全 API
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('petAPI', {
  // 移动窗口
  move: (x, y) => ipcRenderer.send('pet-move', { x, y }),
  // 获取窗口位置（同步）
  getPos: () => ipcRenderer.sendSync('pet-getpos'),
  // 调整窗口大小
  resize: (w, h) => ipcRenderer.send('pet-resize', { w, h }),
  // 右键菜单
  menu: () => ipcRenderer.send('pet-menu'),
  // 配置读写（存主进程 JSON）
  getCfg: () => ipcRenderer.invoke('pet-getcfg'),
  saveCfg: (cfg) => ipcRenderer.send('pet-savecfg', cfg),
  // 冷知识池
  getFacts: () => ipcRenderer.invoke('pet-getfacts'),
  // 系统空闲秒数
  idle: () => ipcRenderer.sendSync('pet-idle'),
  // 查 Outlook 邮件（mode='recent' 时同时读取最近邮件，用于测试预处理）
  checkMail: (opts) => ipcRenderer.send('pet-checkmail', opts || {}),
  onMail: (cb) => ipcRenderer.on('pet-mail-result', (ev, data) => cb(data)),
  // 在 Outlook 中打开指定邮件
  openMail: (entryId) => ipcRenderer.send('pet-openmail', entryId),
  onOpenMailResult: (cb) => ipcRenderer.on('pet-openmail-result', (ev, data) => cb(data)),
  // 退出
  quit: () => ipcRenderer.send('pet-quit'),
  // 隐藏 / 显示窗口
  hide: () => ipcRenderer.send('pet-hide'),
  show: () => ipcRenderer.send('pet-show'),
  toggleHide: () => ipcRenderer.send('pet-togglehide'),
  // 主进程下发动作（右键菜单）
  onAct: (cb) => ipcRenderer.on('pet-act', (e, act) => cb(act)),
  // ===== 暴富喵管家 =====
  onWb: (cb) => ipcRenderer.on('wb-data', (ev, data) => cb(data)),
  onWbResult: (cb) => ipcRenderer.on('wb-result', (ev, data) => cb(data)),
  wbRefresh: () => ipcRenderer.send('wb-refresh'),
  wbCheckin: () => ipcRenderer.send('wb-checkin'),
  wbClaimGift: () => ipcRenderer.send('wb-claim-gift'),
  wbClaimComp: () => ipcRenderer.send('wb-claim-comp'),
  // 派猫猫旅行：回程自动收积分（日签 + 礼包 + 补偿）
  travelCollect: () => ipcRenderer.send('wb-travel-collect'),
  onTravelResult: (cb) => ipcRenderer.on('wb-travel-result', (ev, data) => cb(data)),
  // ===== 背单词 =====
  getWords: () => ipcRenderer.invoke('pet-getwords'),
  getVocab: () => ipcRenderer.invoke('pet-getvocab'),
  saveVocab: (data) => ipcRenderer.invoke('pet-savevocab', data),
});
