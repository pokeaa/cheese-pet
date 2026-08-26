# 起司桌寵 (Cheese Pet)

一款基於 **Electron** 的透明置頂懸浮桌寵，支持多貓切換、互動表情、休息/喝水提醒、**Outlook 郵件預審與一鍵跳轉回覆**、**WorkBuddy 積分管家（含派貓旅行自動收積分）**、冷知識學習等。

## 功能亮點

- 🐱 多寵物切換：起司（奶貓）/ 豹貓 / 阿比西尼亞貓，每隻 13 個姿態
- 🚶 自主散步、打滾、睡覺，動作生動不卡頓
- 💬 自發說話 + 偶發小動作，可手動互動（摸摸 / 餵食 / 撸貓）
- ⏰ 工作 / 喝水提醒，離開電腦自動重置計時
- 📧 Outlook 郵件預審：列出未讀/最近郵件，標記「建議回覆 / 計畫線索」，可一鍵在 Outlook 打開對應郵件
- 🪙 WorkBuddy 積分管家：查詢暴富喵積分、日簽/禮包/補償領取；「出門」= 派貓旅行，回程自動收積分
- 📚 冷知識：125 條本地知識，週更自動擴充
- 🎛 托盤選單、尺寸調節、設置面板

## 目錄結構

```
pet/
├── electron/
│   ├── main.js          # 主程序：透明視窗、托盤、IPC、Outlook COM、積分 API
│   ├── pet.html         # 渲染程序：UI、動畫、所有功能邏輯
│   ├── preload.js       # 安全橋接：暴露 API 給渲染程序
│   ├── email_check.ps1  # 透過 Outlook COM 讀信 / 跳轉郵件
│   └── make_tray.js     # 生成托盤圖示
├── process.js           # 把 generated-images/ 摳底寫入 sprites/
├── sprites/             # 抠好底的精靈（運行實際讀取，39 張）
├── facts.json           # 冷知識庫（125 條）
├── index.html / _check.js / server.js  # 網頁版「起司的小屋」demo
├── start-pet.bat        # 啟動腳本
└── package.json
起司桌寵說明文件.html      # 完整技術 + 功能說明文件
```

## 快速開始

> 前置：Windows + [Node.js](https://nodejs.org)（已測試 Electron 31.7.7）。郵件功能需本機安裝**經典桌面版 Outlook**（非新 Outlook / 網頁版）；積分功能需本機已登入 WorkBuddy 桌面端。

```bash
cd pet
npm install      # 安裝 electron / pngjs
npm start        # 啟動桌寵
```

或直接雙擊 `pet/start-pet.bat`。

精靈圖若需重新生成（例如替換 `generated-images/` 後）：

```bash
cd pet && node process.js
```

## 說明文件

完整技術架構與功能介紹請見 [`起司桌寵說明文件.html`](起司桌寵說明文件.html)。

## 注意事項

- 本專案不直連郵箱 / 積分伺服器，而是借本機已登入的 Outlook / WorkBuddy 登入態讀取，因此相關功能依賴本機客戶端已登入。
- 勿以「系統管理員身分」啟動桌寵，否則會因權限隔離連不上普通使用者的 Outlook COM。
