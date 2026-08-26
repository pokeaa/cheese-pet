
(() => {
  const STATES = {
    idle:'../sprites/cheese_idle.png',
    happy:'../sprites/cheese_happy.png',
    love:'../sprites/cheese_love.png',
    angry:'../sprites/cheese_angry.png',
    surprise:'../sprites/cheese_surprise.png',
    eat:'../sprites/cheese_eat.png',
    sleep:'../sprites/cheese_sleep.png',
    roll:'../sprites/cheese_roll.png',
    hang:'../sprites/cheese_hang.png',
  };
  const MOOD_LABEL = {idle:'发呆',happy:'开心',love:'比心',angry:'生气',surprise:'惊讶',eat:'干饭',sleep:'睡觉',roll:'打滚',hang:'被拎起',walk:'散步'};
  const TALK = ['喵~','今天也要加油呀','在想小鱼干...','主人主人~','摸摸我嘛','窗外有鸟!','好无聊哦','困了...','起司在此!','嘿嘿~','一起玩吗?','想喝奶奶','发呆 ing','心情 nice'];
  const PET_LINES = ['好舒服~ 继续!','再摸一下~','喵呜~ 好喜欢','蹭蹭你~','咕噜咕噜~'];
  const FEED_LINES = ['好吃好吃!','谢谢主人~','咔嚓咔嚓~','饱饱的~','还要还要!'];
  const WAKE_SLEEP = ['啊?! 我再眯会儿...','嗯... 5分钟...','ZZZ... 啥?'];
  const WAKE_AWAKE = ['人家在玩呢!','别打扰我!','哼!'];
  const LOVE_LINES = ['爱你哟 ♥','比心 ♥','你是最好的~','mua~'];

  for (const k in STATES){ const im = new Image(); im.src = STATES[k]; }

  const pet = document.getElementById('pet');
  const petInner = document.getElementById('petInner');
  const bubble = document.getElementById('bubble');
  const closebtn = document.getElementById('closebtn');
  const stage = document.getElementById('stage');

  // 窗口逻辑变量
  const API = window.petAPI;
  let winX = 0, winY = 0;
  try { const p = API.getPos(); winX = p[0]; winY = p[1]; } catch(e){}
  const SCREEN_W = window.screen.availWidth;
  const SCREEN_H = window.screen.availHeight;
  let WIN_W = window.outerWidth || 300;
  let WIN_H = window.outerHeight || 330;

  function moveWin(x, y){
    // 约束在可用屏幕内
    x = Math.max(0, Math.min(SCREEN_W - WIN_W, x));
    y = Math.max(0, Math.min(SCREEN_H - WIN_H, y));
    winX = Math.round(x); winY = Math.round(y);
    API.move(winX, winY);
  }

  // ---------- 尺寸缩放 ----------
  const BASE_WIN_W = 300, BASE_WIN_H = 330;
  const BASE_PET_W = 260, BASE_PET_H = 230;
  let petScale = 1;
  function applySize(){
    petScale = Math.round(petScale * 10) / 10;
    petScale = Math.min(2.2, Math.max(0.5, petScale));
    WIN_W = Math.round(BASE_WIN_W * petScale);
    WIN_H = Math.round(BASE_WIN_H * petScale);
    pet.style.width = (BASE_PET_W * petScale) + 'px';
    pet.style.height = (BASE_PET_H * petScale) + 'px';
    try { API.resize(WIN_W, WIN_H); } catch(e){}
    // 缩放后确保窗口还在屏内
    winX = Math.max(0, Math.min(SCREEN_W - WIN_W, winX));
    winY = Math.max(0, Math.min(SCREEN_H - WIN_H, winY));
    try { API.move(winX, winY); } catch(e){}
  }
  pet.addEventListener('wheel', (e) => {
    e.preventDefault();
    petScale += e.deltaY < 0 ? 0.1 : -0.1;
    applySize();
  }, { passive:false });
  document.addEventListener('keydown', (e) => {
    if (e.key === '=' || e.key === '+'){ petScale += 0.1; applySize(); }
    else if (e.key === '-' || e.key === '_'){ petScale -= 0.1; applySize(); }
    else if (e.key === '0'){ petScale = 1; applySize(); }
  });

  // 状态
  let mood = 'idle';
  let facing = 1;
  let moodTimer = null, sleepTimer = null, busy = false, walkAnim = null;

  function setMood(m, holdMs = 0){
    mood = m;
    if (STATES[m]) petInner.style.backgroundImage = `url("${STATES[m]}")`;
    pet.classList.remove('pop'); void pet.offsetWidth; pet.classList.add('pop');
    if (m === 'sleep') pet.classList.add('sleep'); else pet.classList.remove('sleep');
    clearTimeout(moodTimer);
    if (holdMs > 0) moodTimer = setTimeout(() => { if (mood === m) setMood('idle'); }, holdMs);
  }
  function say(text, ms = 2200){
    bubble.textContent = text;
    bubble.classList.add('show');
    clearTimeout(bubble._t);
    bubble._t = setTimeout(() => bubble.classList.remove('show'), ms);
  }
  function burst(n, emoji, spread = 60){
    const r = pet.getBoundingClientRect();
    const cx = r.left + r.width/2, cy = r.top + r.height*0.5;
    for (let i=0;i<n;i++){
      const p = document.createElement('div');
      p.className = 'particle';
      p.textContent = emoji;
      const ang = Math.random()*Math.PI*2;
      const dist = spread + Math.random()*30;
      p.style.setProperty('--dx', Math.cos(ang)*dist + 'px');
      p.style.left = (cx + (Math.random()-.5)*40 - 10) + 'px';
      p.style.top = (cy + (Math.random()-.5)*20 - 10) + 'px';
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1700);
    }
  }
  function zFloat(){
    const r = pet.getBoundingClientRect();
    for (let i=0;i<3;i++){
      const z = document.createElement('div');
      z.className = 'z';
      z.textContent = 'Z' + (i===0?'':(i===1?'z':'Z'));
      z.style.left = (r.right - 14) + 'px';
      z.style.top = (r.top + 6 + i*8) + 'px';
      z.style.fontSize = (16 + i*4) + 'px';
      z.style.animationDelay = (i*0.3) + 's';
      document.body.appendChild(z);
      setTimeout(() => z.remove(), 2200);
    }
  }

  // 眨眼：把整只猫快速压扁一下再弹回，模拟闭眼瞬间
  let blinkT = null;
  function blink(){
    if (mood !== 'idle' || dragging || busy || walkAnim) return;
    const flip = facing === -1 ? 'scaleX(-1) ' : '';
    petInner.style.transition = 'transform 60ms ease';
    petInner.style.animation = 'none';
    petInner.style.transform = flip + 'scaleY(0.08)';
    blinkT = setTimeout(() => {
      petInner.style.transition = 'transform 150ms ease';
      petInner.style.transform = flip + 'scale(1,1)';
      blinkT = setTimeout(() => {
        petInner.style.animation = '';
        petInner.style.transition = '';
        petInner.style.transform = '';
        blinkT = null;
      }, 160);
    }, 90);
  }
  function scheduleBlink(){
    setTimeout(() => {
      blink();
      scheduleBlink();
    }, 2600 + Math.random()*3500);
  }
  scheduleBlink();

  // ---------- 拖拽（整个窗口跟着鼠标走） ----------
  let dragging = false, dragMoved = false;
  let downScrX = 0, downScrY = 0, downWinX = 0, downWinY = 0, downTime = 0, clickCount = 0, clickTimer = null;

  pet.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    stopWalk();
    downScrX = e.screenX; downScrY = e.screenY;
    downWinX = winX; downWinY = winY;
    downTime = Date.now(); dragMoved = false; dragging = true;
    pet.classList.add('dragging','lifted');
    // 被拎起来 → 换成悬空姿势
    setMood('hang');
  });
  document.addEventListener('mousemove', (e) => {
    // 面向鼠标
    if (!dragging){
      const r = pet.getBoundingClientRect();
      const cx = r.left + r.width/2;
      const f = (e.clientX < cx) ? -1 : 1;
      if (f !== facing && mood === 'idle'){ facing = f; pet.classList.toggle('facing-left', facing===-1); }
    }
    if (!dragging) return;
    const dx = e.screenX - downScrX, dy = e.screenY - downScrY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) dragMoved = true;
    moveWin(downWinX + dx, downWinY + dy);
  });
  document.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    pet.classList.remove('dragging','lifted');
    if (!dragMoved && Date.now() - downTime < 400){
      // 单击 = 撸猫，双击 = 喂食
      clickCount++;
      if (clickCount === 1){
        clickTimer = setTimeout(() => { clickCount = 0; doPet(); }, 260);
      } else {
        clearTimeout(clickTimer); clickCount = 0; doFeed();
      }
    } else {
      // 拖完放下 → 落回坐姿
      setMood('idle');
    }
  });

  // 右键菜单
  pet.addEventListener('contextmenu', (e) => { e.preventDefault(); API.menu(); });

  // ---------- 动作 ----------
  function doPet(){
    busy = true;
    setMood('happy', 1000);
    setTimeout(() => setMood('love', 1400), 1000);
    burst(8, '💕');
    say(PET_LINES[Math.floor(Math.random()*PET_LINES.length)]);
    setTimeout(() => busy = false, 2600);
  }
  function doFeed(){
    busy = true;
    setMood('eat', 4200);
    burst(6, '🍪', 40);
    say(FEED_LINES[Math.floor(Math.random()*FEED_LINES.length)], 3000);
    setTimeout(() => { setMood('happy', 1200); burst(4, '💕'); }, 4300);
    setTimeout(() => busy = false, 5800);
  }
  function doSleep(){
    if (mood === 'sleep'){ say('已经在睡啦~'); return; }
    busy = true;
    setMood('sleep');
    zFloat();
    say('ZZZ...', 1800);
    const zint = setInterval(zFloat, 2200);
    sleepTimer = setTimeout(() => {
      clearInterval(zint);
      setMood('surprise', 700);
      say('醒啦醒啦~', 1600);
      setTimeout(() => busy = false, 900);
    }, 6500 + Math.random()*3000);
  }
  function doLove(){
    busy = true;
    setMood('love', 1500);
    burst(10, '💖', 80);
    say(LOVE_LINES[Math.floor(Math.random()*LOVE_LINES.length)]);
    setTimeout(() => busy = false, 1700);
  }
  function doReset(){
    facing = 1; pet.classList.remove('facing-left');
    setMood('idle'); say('归位啦~');
    // 移到屏幕底部中央
    moveWin((SCREEN_W - WIN_W)/2, SCREEN_H - WIN_H - 20);
  }

  // ---------- 散步（移动整个窗口） ----------
  function startWalk(dir, dur){
    if (walkAnim) cancelAnimationFrame(walkAnim);
    const startX = winX;
    const baseY = winY;
    const speed = 60; // px/s
    const t0 = performance.now();
    facing = dir; pet.classList.toggle('facing-left', dir === -1);
    setMood('idle');
    function step(now){
      const t = (now - t0)/1000;
      if (t >= dur/1000){ walkAnim = null; return; }
      const x = startX + dir * speed * t;
      const y = baseY - Math.abs(Math.sin(t*7))*6; // 小弹跳
      moveWin(x, y);
      walkAnim = requestAnimationFrame(step);
    }
    walkAnim = requestAnimationFrame(step);
  }
  function stopWalk(){ if (walkAnim){ cancelAnimationFrame(walkAnim); walkAnim = null; } }

  // ---------- 自动行为 ----------
  function scheduleTalk(){
    setTimeout(() => {
      if (!busy && mood === 'idle'){
        say(TALK[Math.floor(Math.random()*TALK.length)], 2400);
        if (Math.random() < 0.35){
          const opts = ['happy','love','surprise','roll'];
          const m = opts[Math.floor(Math.random()*opts.length)];
          setMood(m, m === 'roll' ? 1500 : 1100);
        }
      }
      scheduleTalk();
    }, 7000 + Math.random()*7000);
  }
  function scheduleAuto(){
    setTimeout(() => {
      if (!busy && mood === 'idle' && !walkAnim){
        const r = Math.random();
        if (r < 0.5){
          // 散步：沿屏幕底部来回走，撞边转向
          const dir = (winX > (SCREEN_W-WIN_W)/2) ? -1 : 1;
          const dur = 2000 + Math.random()*2500;
          startWalk(dir, dur);
          setTimeout(() => stopWalk(), dur);
        } else if (r < 0.72){
          busy = true;
          setMood('roll', 1800);
          setTimeout(() => busy = false, 2000);
        } else if (r < 0.88){
          setMood('happy', 1000);
        } else {
          doSleep();
        }
      }
      scheduleAuto();
    }, 9000 + Math.random()*9000);
  }
  scheduleTalk();
  scheduleAuto();

  // 右键菜单动作
  try {
    API.onAct((act) => {
      stopWalk();
      if (act === 'feed') doFeed();
      else if (act === 'pet') doPet();
      else if (act === 'sleep') doSleep();
      else if (act === 'reset') doReset();
      else if (act === 'size-small'){ petScale = 0.7; applySize(); }
      else if (act === 'size-mid'){ petScale = 1; applySize(); }
      else if (act === 'size-large'){ petScale = 1.4; applySize(); }
      else if (act === 'help') showHelp();
      else if (act === 'trivia') showTrivia();
      else if (act === 'breathe') showBreath();
      else if (act === 'checkmail') doCheckMail();
      else if (act === 'settings') showSettings();
    });
  } catch(e){}

  closebtn.addEventListener('click', () => { try { API.quit(); } catch(e){} });

  // ============ 功能模块：提醒 / 求助 / 冷知识 / 呼吸 / 邮件 ============
  const panel = document.getElementById('panel');
  const CFG = { remind: true, workMin: 25, drinkMin: 30, triviaOnRest: true };
  // 注意：不能用 localStorage！本环境 GPU 禁用+沙箱下 localStorage 会死锁阻塞渲染进程
  try { API.getCfg().then((c) => { if (c) Object.assign(CFG, c); }); } catch(e){}
  function saveCfg(){ try { API.saveCfg(CFG); } catch(e){} }
  const PCLOSE = '<button class="close-x" data-act="close">×</button>';

  function showPanel(html){ panel.innerHTML = html; panel.classList.add('show'); }
  function closePanel(){ panel.classList.remove('show'); }
  function escapeHtml(s){ return String(s==null?'':s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

  // ---- 冷知识 ----
  const FACTS = [
    '猫一天要睡 12~16 小时，但很多时间只是「闭目养神」。',
    '章鱼有三颗心脏，血液是蓝色的。',
    '香蕉其实是浆果，而草莓不是。',
    '人一生约 1/3 时间在睡觉，累计约 25 年。',
    '蜂蜜几乎不会变质，3000 年前的蜂蜜还能吃。',
    '长颈鹿的舌头有 45 厘米，而且偏蓝黑色。',
    '北极熊的皮肤是黑的，毛发其实透明。',
    '人的鼻子能分辨约 5 万种气味。',
    '鲨鱼出现得比树还早约 2 亿年。',
    '埃及金字塔是领工资的工匠建的，不是奴隶。',
    '闪电温度约为太阳表面的 5 倍。',
    '人体约 60% 是水，含量和西瓜差不多。',
    '人一天眨眼约 1.5 万次，每次约 0.1 秒。',
    '企鹅在冰上滑行比走路省约 80% 的力。',
    '大脑约有 860 亿个神经元，接近银河系恒星数量。',
    '考拉的指纹和人几乎一样。',
    '每天约有 100 吨宇宙尘埃落到地球上。',
    '成年人血管连起来可绕地球约 2.5 圈。',
    '蜜蜂每秒振翅约 200 次，所以才有嗡嗡声。',
    '人出生时有约 300 块骨头，成年后剩 206 块。',
    '海豚睡觉时只有半边大脑在休息，另半边负责浮出水面呼吸。',
    '柠檬其实是杂交水果，不是野生品种。',
    '你的胃酸强到可以溶解锌。',
    '火星上的日落是蓝色的。',
    '一只蜜蜂一生只酿约 1/12 茶匙蜂蜜。',
  ];
  let lastFact = -1;
  function showTrivia(){
    let i = Math.floor(Math.random()*FACTS.length);
    if (i === lastFact) i = (i+1)%FACTS.length;
    lastFact = i;
    showPanel(PCLOSE + '<h3>🧠 冷知识时间</h3><div class="tip">' + FACTS[i] + '</div>' +
      '<div class="row"><button data-act="trivia">再来一条</button><button class="ghost" data-act="close">关闭</button></div>');
    say('涨知识啦~');
  }

  // ---- 求助面板 ----
  function showHelp(){
    showPanel(PCLOSE + '<h3>💡 卡壳了？试试这几招</h3>' +
      '<div class="tip"><b>1. 写下来</b>：把卡点用一句话写清楚，很多问题在写的过程中就解开了（橡皮鸭调试法）。</div>' +
      '<div class="tip"><b>2. 拆小块</b>：把任务拆成 3 个 15 分钟能干完的小步骤，只做第一步。</div>' +
      '<div class="tip"><b>3. 换脑子</b>：去做 5 分钟别的事（喝水/散步/看冷知识），让大脑后台处理。</div>' +
      '<div class="tip"><b>4. 去求助</b>：把「上下文 + 卡点 + 已尝试方案」发给同事/文档/AI，比闷头想快得多。</div>' +
      '<div class="row"><button data-act="breathe">🧘 呼吸放松</button><button data-act="trivia">🧠 冷知识</button><button class="ghost" data-act="close">关闭</button></div>');
    say('别慌，拆开做~');
  }

  // ---- 呼吸放松 ----
  let breathTimer = null;
  function showBreath(){
    showPanel(PCLOSE + '<h3>🧘 呼吸放松（4-4-4-4）</h3>' +
      '<div class="breath"><div class="circle" id="breathCircle">准备</div>' +
      '<div class="phase" id="breathPhase">吸气 4s · 屏息 4s · 呼气 4s · 停顿 4s</div>' +
      '<div class="row"><button data-act="breath-start">开始</button><button class="ghost" data-act="breath-stop">停止</button></div></div>');
  }
  function startBreath(){
    const circle = document.getElementById('breathCircle');
    const phase = document.getElementById('breathPhase');
    if (!circle || !phase) return;
    stopBreath();
    const steps = [
      { t:'吸气', scale:1.35 },
      { t:'屏息', scale:1.35 },
      { t:'呼气', scale:1 },
      { t:'停顿', scale:1 },
    ];
    let i = 0;
    const run = () => {
      const s = steps[i % steps.length];
      circle.style.transition = 'transform 4s ease-in-out';
      circle.style.transform = 'scale(' + s.scale + ')';
      phase.textContent = s.t;
      i++;
    };
    run();
    breathTimer = setInterval(run, 4000);
  }
  function stopBreath(){
    if (breathTimer){ clearInterval(breathTimer); breathTimer = null; }
    const c = document.getElementById('breathCircle');
    if (c){ c.style.transition = 'transform .3s'; c.style.transform = 'scale(1)'; }
    const p = document.getElementById('breathPhase');
    if (p) p.textContent = '已停止，放松一下~';
  }

  // ---- 休息 / 喝水提醒 ----
  let workActive = 0, drinkActive = 0, restNagged = false, restIntv = null;
  function fireRest(){
    const fact = FACTS[Math.floor(Math.random()*FACTS.length)];
    showPanel(PCLOSE + '<h3>☕ 休息一下</h3>' +
      '<div class="tip">连续工作 ' + CFG.workMin + ' 分钟啦，起来动动脖子、看看远处~</div>' +
      (CFG.triviaOnRest ? '<div class="tip" style="color:#9b8aa0">冷知识：' + fact + '</div>' : '') +
      '<div class="row"><button data-act="rest-start">休息 5 分钟</button><button class="ghost" data-act="close">稍后再说</button></div>');
    say('该休息啦~ 让我陪着你');
    burst(6, '☕');
  }
  function startRest(){
    clearInterval(restIntv);
    const total = 300;
    let left = total;
    const fact = FACTS[Math.floor(Math.random()*FACTS.length)];
    setMood('sleep');
    const tick = () => {
      const m = String(Math.floor(left/60)).padStart(2,'0');
      const s = String(left%60).padStart(2,'0');
      showPanel(PCLOSE + '<div class="rest"><div class="big">' + m + ':' + s + '</div>' +
        '<div class="sub">休息中……起司陪你打盹 💤</div>' +
        (CFG.triviaOnRest ? '<div class="tip" style="color:#9b8aa0">' + fact + '</div>' : '') + '</div>');
      if (left <= 0){
        clearInterval(restIntv);
        setMood('idle');
        closePanel();
        say('休息好啦，满血复活 ⚡');
        workActive = 0; drinkActive = 0; restNagged = false;
        return;
      }
      left--;
    };
    tick();
    restIntv = setInterval(tick, 1000);
  }
  function fireDrink(){
    say('💧 该喝水啦，喝口水再继续~');
    burst(8, '💧');
  }
  function pollIdle(){
    if (!CFG.remind) return;
    let idle = 0;
    try { idle = API.idle(); } catch(e){}
    if (idle < 60) {
      workActive += 5; drinkActive += 5;
      if (!restNagged && workActive >= CFG.workMin*60 && !panel.classList.contains('show')){
        restNagged = true; workActive = 0;
        fireRest();
      }
      if (drinkActive >= CFG.drinkMin*60){
        drinkActive = 0;
        fireDrink();
      }
    } else if (idle > 120) {
      workActive = 0; drinkActive = 0; restNagged = false;
    }
  }
  setInterval(pollIdle, 5000);

  // ---- Outlook 邮件助手 ----
  function doCheckMail(){
    showPanel(PCLOSE + '<h3>📧 Outlook 邮件助手</h3><div class="empty">正在读取未读邮件…</div>');
    try { API.checkMail(); } catch(e){ showMailErr('无法调用邮件服务'); }
  }
  function showMailErr(msg){
    showPanel(PCLOSE + '<h3>📧 Outlook 邮件助手</h3><div class="badge err">读取失败</div>' +
      '<div class="tip">' + escapeHtml(msg) + '</div>' +
      '<div class="tip" style="color:#9b8aa0">可能原因：未安装/未配置 Outlook、弹出了安全提示，或邮箱为空。</div>');
  }
  function mailNeedsReply(m){
    return /urgent|asap|deadline|尽快|急|截止|确认|please reply|请回复|请答复|回复|回信|答复|action|需要|帮忙|麻烦|question|问题|feedback|意见|review|approval|审批|安排|记得|别忘|确认下|定一下|看下/i.test((m.subject||'') + ' ' + (m.body||''));
  }
  function mailPlan(m){
    const s = (m.subject||'') + ' ' + (m.body||'');
    const hits = [];
    const d1 = s.match(/(?:本周|下周|周[一二三四五六天末]|今天|明天|\d+月\d+日|截止[^，。;；]*|deadline[^，。;；]*|due[^，。;；]*|ddl[^，。;；]*)/i);
    if (d1) hits.push('🗓 ' + d1[0]);
    const d2 = s.match(/(?:会议|meeting|周会|同步|安排|schedule|对齐|评审|审批|上线|待办|todo)/i);
    if (d2) hits.push('📌 ' + d2[0]);
    return hits.join(' ');
  }
  function showMailResult(data){
    if (!data.ok){ showMailErr(data.msg); return; }
    const es = data.emails || [];
    if (!es.length){
      showPanel(PCLOSE + '<h3>📧 Outlook 邮件助手</h3><div class="empty">收件箱没有未读邮件 🎉</div>');
      return;
    }
    const need = es.filter(mailNeedsReply);
    let html = PCLOSE + '<h3>📧 Outlook 邮件助手</h3>';
    html += '<div class="badge ok">' + es.length + ' 封未读</div>';
    if (need.length) html += ' <div class="badge">' + need.length + ' 封建议回复</div>';
    html += '<div class="tip" style="color:#9b8aa0">按「建议回复 / 计划线索」帮你快速扫一遍~</div>';
    es.forEach((m) => {
      const reply = mailNeedsReply(m) ? '<span class="badge">建议回复</span>' : '';
      const plan = mailPlan(m);
      const planHtml = plan ? '<span class="badge plan">' + escapeHtml(plan) + '</span>' : '';
      html += '<div class="mail"><div class="sub">' + escapeHtml(m.subject || '(无主题)') + reply + '</div>' +
        '<div class="meta">' + escapeHtml(m.sender||'?') + ' · ' + escapeHtml(m.time||'') + '</div>' +
        (planHtml ? '<div>' + planHtml + '</div>' : '') +
        '<div style="font-size:11px;color:#9b8aa0">' + escapeHtml((m.body||'').slice(0,90)) + '</div></div>';
    });
    html += '<div class="row"><button data-act="checkmail">刷新</button><button class="ghost" data-act="close">关闭</button></div>';
    showPanel(html);
  }
  try { API.onMail(showMailResult); } catch(e){}

  // ---- 设置 ----
  function showSettings(){
    const on = CFG.remind, to = CFG.triviaOnRest;
    showPanel(PCLOSE + '<h3>⚙️ 提醒设置</h3>' +
      '<div class="row"><label class="switch"><input type="checkbox" id="swRemind" ' + (on?'checked':'') + '><span class="track"></span> 休息/喝水提醒</label></div>' +
      '<div class="row"><label class="switch"><input type="checkbox" id="swTrivia" ' + (to?'checked':'') + '><span class="track"></span> 休息时推送冷知识</label></div>' +
      '<div class="tip">工作 ' + CFG.workMin + ' 分钟提醒休息，' + CFG.drinkMin + ' 分钟提醒喝水；离开电脑 2 分钟以上自动重置计时。</div>' +
      '<div class="row"><button class="ghost" data-act="close">关闭</button></div>');
    setTimeout(() => {
      const s1 = document.getElementById('swRemind');
      const s2 = document.getElementById('swTrivia');
      if (s1) s1.addEventListener('change', () => { CFG.remind = s1.checked; saveCfg(); say(CFG.remind ? '好啦，我会盯着你休息~' : '提醒已暂停'); });
      if (s2) s2.addEventListener('change', () => { CFG.triviaOnRest = s2.checked; saveCfg(); });
    }, 0);
  }

  // ---- 面板按钮统一分发 ----
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const a = b.getAttribute('data-act');
    if (a === 'close') closePanel();
    else if (a === 'trivia') showTrivia();
    else if (a === 'help') showHelp();
    else if (a === 'breathe') showBreath();
    else if (a === 'breath-start') startBreath();
    else if (a === 'breath-stop') stopBreath();
    else if (a === 'rest-start') startRest();
    else if (a === 'checkmail') doCheckMail();
    else if (a === 'settings') showSettings();
  });

  applySize(); // 让窗口与猫的初始尺寸对齐
  setMood('idle');
  setTimeout(() => say('喵~ 我在你桌面上啦!', 2600), 800);
})();
})();
