// game.js - ANIMAL HUNTER かえる
(function () {
  'use strict';

  function topExclusionHeight() { return window.innerHeight >= 812 ? 98 : 74; }
  function adjustLayout() {
    document.documentElement.style.setProperty('--exclusion-height', topExclusionHeight() + 'px');
  }
  window.addEventListener('resize', adjustLayout);
  adjustLayout();

  var scoreSent = false;
  function reportScore(score) {
    if (scoreSent) return;
    scoreSent = true;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'gameOver', score: Math.floor(score) }, '*');
    }
  }

  document.addEventListener('touchstart', function (e) {
    if (e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (type) {
    document.addEventListener(type, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });
  // 連打の2回目以降で拡大しないよう、短間隔のタッチ終了を止める（ゲーム入力はpointerイベントで受ける）
  var lastTouchEnd = 0;
  document.addEventListener('touchend', function (e) {
    var now = Date.now();
    if (now - lastTouchEnd < 350) e.preventDefault();
    lastTouchEnd = now;
  }, { passive: false });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  var BOSS_SPEED = 1; // 敵の全行動速度の倍率
  var BOSS_ATK = 2; // 敵の攻撃力の倍率
  var FROGS = [
    { id: 'ama', name: 'アマガエル', passive: 'ステルス', strength: 1, desc: '止まると姿が溶ける最小の狩人。体力も攻撃も最低だが、敵の背後からクリティカルを重ねれば天敵すら倒せる。上級者向け。', hp: 60, tongue: 4, bite: 7, speed: 3.3, jump: 3.4, air: .55, iframe: .2, pitch: 1400, mult: 2 },
    { id: 'tono', name: 'トノサマガエル', passive: 'ハイジャンプ', strength: 2, desc: '跳躍距離と無敵時間が2倍の俊足。大きな跳躍で敵の攻撃を躱し、死角へ回り込む立ち回りが得意。', hp: 85, tongue: 6, bite: 10, speed: 3.7, jump: 6.8, air: .8, iframe: .4, pitch: 700, mult: 1.5 },
    { id: 'hiki', name: 'ヒキガエル', passive: '毒パリィ', strength: 3, desc: '鈍重だが頑丈。敵の攻撃が触れる瞬間にタップすると体を膨らませて無効化し、毒で反撃する。ジャンプは短い。', hp: 130, tongue: 8, bite: 13, speed: 2.3, jump: 2.0, air: .48, iframe: .2, pitch: 420, mult: 1.25 },
    { id: 'ushi', name: 'ウシガエル', passive: 'スーパーアーマー', strength: 4, desc: '北米原産の特定外来生物。最大級の体躯と顎を持ち、攻撃を受けても吹き飛ばず仰け反らない。体力と噛みつきは最強だが、真正面の殴り合いは危険。', hp: 190, tongue: 11, bite: 22, speed: 2.9, jump: 3.0, air: .58, iframe: .2, pitch: 180, mult: 1 }
  ];
  var BOSSES = [
    { id: 'crow', name: 'カラス', stars: 1, atk: 44, spd: 5.2, desc: '未発見時は地上で蟻浴をしている。体力が半分を切ると空を飛び、急降下と風圧で襲ってくる。飛行中は攻撃が届かない。', hp: 360, radius: 2.6, scale: 2.3, vision: 16, fov: 2.0, base: 1000, turn: 2.6 },
    { id: 'snake', name: 'ヘビ', stars: 2, atk: 40, spd: 2.65, desc: 'ピット器官で熱を、地面で振動を感じる。死角はなく、ステルスでも近ければ見つかる。移動や着地の振動で居場所が伝わるので、泥水で体温を誤魔化し、止まって振動を消す工夫が要る。', hp: 640, radius: 1.85, scale: 1.85, vision: 14, fov: Math.PI * 2, base: 2000, turn: 3.4 },
    { id: 'cat', name: 'ネコ', stars: 3, atk: 68, spd: 4.35, desc: '大きく、速く、強い。聴覚で物音を探知するが、目が正面にあるため死角は広い。飛びかかりを躱して背後に入るのが要点。', hp: 1040, radius: 3.0, scale: 2.2, vision: 19, fov: 1.25, base: 3000, turn: 4.2 }
  ];

  var CSS = [
    '#ah-root{position:fixed;inset:0;overflow:hidden;background:#071008;font-family:"Hiragino Sans","Noto Sans JP",sans-serif;color:#fff;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}',
    '#ah-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '#ah-root,#ah-root *{touch-action:none;-webkit-user-select:none;user-select:none}',
    '.ah-screen{position:absolute;inset:0;padding:calc(var(--exclusion-height) + 8px) 14px 14px;box-sizing:border-box;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(4,12,6,.72),rgba(4,12,6,.28) 45%,rgba(4,12,6,.82));z-index:5}',
    '.ah-hidden{display:none!important}',
    '.ah-title{text-align:center;line-height:.95;text-shadow:0 3px 14px #000}',
    '.ah-title .en{font-family:Georgia,serif;font-weight:900;letter-spacing:.14em;font-size:clamp(24px,7vw,40px)}',
    '.ah-title .jp{font-family:"Yuji Syuku","Kaisei Decol",serif;font-size:clamp(58px,17vw,96px);color:#b7ff7a;text-shadow:0 0 22px rgba(120,255,80,.45),0 5px 0 #173d16,0 9px 22px #000;transform:rotate(-2deg)}',
    '.ah-sub{text-align:center;font-size:13px;opacity:.92;margin:2px 0 8px;text-shadow:0 2px 6px #000}',
    '#ah-title-screen{justify-content:flex-start;background:linear-gradient(180deg,rgba(4,12,6,.55),rgba(4,12,6,.05) 42%,rgba(4,12,6,.78))}',
    '.ah-logo{margin-top:6vh;text-align:center}',
    '.ah-gamestart{margin-top:auto;margin-bottom:9vh;text-align:center;font-size:clamp(20px,6vw,28px);font-weight:900;letter-spacing:.32em;text-shadow:0 3px 12px #000;animation:ahblink 1.5s ease-in-out infinite}',
    '@keyframes ahblink{0%,100%{opacity:1}50%{opacity:.3}}',
    '.ah-select-screen{background:linear-gradient(180deg,rgba(4,12,6,.66),rgba(4,12,6,.08) 38%,rgba(4,12,6,.82))}',
    '.ah-select-head{text-align:center;text-shadow:0 3px 12px #000}',
    '.ah-select-kind{font-size:13px;font-weight:800;letter-spacing:.3em;color:#b7ff7a}',
    '.ah-select-name{font-family:"Yuji Syuku","Kaisei Decol",serif;font-size:clamp(38px,11vw,56px);line-height:1.15}',
    '.ah-select-rank{font-size:20px;letter-spacing:.14em;min-height:26px}',
    '.ah-select-rank .lbl{font-size:13px;font-weight:800;letter-spacing:.2em;margin-right:8px;opacity:.92}',
    '.ah-panel{position:absolute;right:12px;top:34%;width:47%;max-width:250px;background:rgba(6,18,9,.72);border:1.5px solid rgba(183,255,122,.4);border-radius:16px;padding:12px 13px;box-sizing:border-box;backdrop-filter:blur(3px)}',
    '.ah-param{margin-bottom:9px}',
    '.ah-param .row{display:flex;justify-content:space-between;font-size:13px;font-weight:800;letter-spacing:.08em;margin-bottom:3px}',
    '.ah-gauge{height:11px;border:1.5px solid rgba(255,255,255,.65);border-radius:999px;background:rgba(0,0,0,.55);overflow:hidden}',
    '.ah-gauge .fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#54d95e,#c6ff7a);transition:width .35s ease}',
    '.ah-gauge .fill.atk{background:linear-gradient(90deg,#ff7a3c,#ffd23a)}',
    '.ah-gauge .fill.jump{background:linear-gradient(90deg,#3ca9ff,#9ae6ff)}',
    '.ah-passive{font-size:14px;font-weight:900;color:#b7ff7a;letter-spacing:.06em;margin:2px 0 5px}',
    '.ah-desc{font-size:12.5px;line-height:1.6;opacity:.95}',
    '.ah-dots{text-align:center;font-size:15px;letter-spacing:.5em;margin-top:auto;text-shadow:0 2px 8px #000}',
    '.ah-swipe-hint{text-align:center;font-size:12px;font-weight:700;opacity:.85;margin:4px 0 10px;text-shadow:0 2px 8px #000}',
    '.ah-decide{border:0;border-radius:999px;padding:16px;font-size:21px;font-weight:900;letter-spacing:.24em;color:#10240d;background:linear-gradient(180deg,#d8ff9a,#7ed957);box-shadow:0 8px 24px rgba(0,0,0,.45);width:100%}',
    '.ah-btnrow{display:flex;gap:10px}',
    '.ah-btnrow .ah-decide{flex:1.6}',
    '.ah-back-btn{flex:1;border:1.5px solid rgba(255,255,255,.55);border-radius:999px;padding:16px 8px;font-size:18px;font-weight:900;letter-spacing:.18em;color:#fff;background:rgba(0,0,0,.45)}',
    '.ah-how{font-size:11.5px;line-height:1.55;text-align:center;margin-top:8px;text-shadow:0 2px 5px #000}',
    '#ah-hud{position:absolute;inset:0;pointer-events:none;z-index:4}',
    '#ah-bossbar{position:absolute;left:16px;right:16px;top:calc(var(--exclusion-height) + 10px);text-shadow:0 2px 6px #000}',
    '#ah-bossname{display:flex;justify-content:space-between;font-weight:900;font-size:17px;letter-spacing:.08em}',
    '.ah-bar{height:13px;border:2px solid rgba(255,255,255,.75);border-radius:999px;background:rgba(0,0,0,.55);overflow:hidden;margin-top:3px}',
    '.ah-fill{height:100%;width:100%;background:linear-gradient(90deg,#ff5a3c,#ffb03a);transition:width .18s}',
    '#ah-state{font-size:13px;font-weight:900;color:#ffe28a}',
    '#ah-playerbar{position:absolute;left:16px;right:16px;bottom:18px;text-shadow:0 2px 6px #000}',
    '#ah-playername{display:flex;justify-content:space-between;font-weight:900;font-size:14px}',
    '#ah-playerfill{background:linear-gradient(90deg,#54d95e,#c6ff7a)}',
    '#ah-mark{position:absolute;transform:translate(-50%,-100%);font-size:44px;font-weight:900;text-shadow:0 3px 8px #000,0 0 14px rgba(0,0,0,.55);pointer-events:none;z-index:8;display:none}',
    '#ah-msg{position:absolute;left:12px;right:12px;top:calc(var(--exclusion-height) + 74px);text-align:center;font-size:20px;font-weight:900;text-shadow:0 3px 10px #000;min-height:28px}',
    '#ah-prompt{position:absolute;left:12px;right:12px;bottom:76px;text-align:center;font-size:13px;font-weight:700;text-shadow:0 2px 7px #000;opacity:.95}',
    '#ah-quit{position:absolute;right:12px;top:calc(var(--exclusion-height) + 48px);pointer-events:auto;border:1px solid rgba(255,255,255,.5);background:rgba(0,0,0,.45);color:#fff;border-radius:999px;padding:6px 12px;font-weight:800}',
    '#ah-touch{position:absolute;inset:0;z-index:3;touch-action:none}',
    '#ah-stick{position:absolute;width:104px;height:104px;border:2px solid rgba(255,255,255,.55);border-radius:50%;background:rgba(255,255,255,.08);transform:translate(-50%,-50%);display:none;pointer-events:none;z-index:6}',
    '#ah-knob{position:absolute;width:44px;height:44px;border-radius:50%;background:rgba(183,255,122,.85);left:50%;top:50%;transform:translate(-50%,-50%);box-shadow:0 4px 14px rgba(0,0,0,.4)}',
    '.ah-pop{position:absolute;transform:translate(-50%,-50%);font-weight:900;font-size:24px;color:#fff;text-shadow:0 3px 8px #000;pointer-events:none;z-index:7;animation:ahpop .85s ease-out forwards}',
    '.ah-pop.crit{color:#ffe14d;font-size:34px}',
    '.ah-pop.player{color:#ff453a;font-size:34px;text-shadow:0 3px 8px #000,0 0 18px rgba(255,40,30,.8)}',
    '@keyframes ahpop{0%{opacity:0;margin-top:12px}18%{opacity:1}100%{opacity:0;margin-top:-52px}}',
    '.ah-result{text-align:center;justify-content:center}',
    '.ah-result .big{font-family:"Yuji Syuku","Kaisei Decol",serif;font-size:clamp(52px,15vw,84px);color:#b7ff7a;text-shadow:0 5px 0 #173d16,0 9px 24px #000}',
    '.ah-result .score{font-size:28px;font-weight:900;margin:12px 0}',
    '.ah-result .detail{font-size:15px;line-height:1.8}',
    '.ah-row{display:flex;gap:10px;margin-top:22px}',
    '.ah-row button{flex:1;border:0;border-radius:999px;padding:15px 8px;font-size:17px;font-weight:900}',
    '.ah-primary{background:linear-gradient(180deg,#d8ff9a,#7ed957);color:#10240d}',
    '.ah-secondary{background:rgba(255,255,255,.16);color:#fff;border:1px solid rgba(255,255,255,.45)!important}'
  ].join('\n');

  var scene, camera, renderer, clock;
  var env = null, playerMesh = null, bossMesh = null, windRing = null, venomMesh = null;
  var selectedFrog = FROGS[0], selectedBoss = BOSSES[0];
  var S = null;
  var audioCtx = null;

  function el(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist2D(a, b) { var dx = a.x - b.x, dz = a.z - b.z; return Math.sqrt(dx * dx + dz * dz); }
  function angleTo(from, to) { return Math.atan2(to.x - from.x, to.z - from.z); }
  function angleDiff(a, b) {
    var d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function turnToward(current, target, maxStep) {
    var d = angleDiff(target, current);
    return current + clamp(d, -maxStep, maxStep);
  }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function beep(freq, dur, type, vol, slideTo) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, audioCtx.currentTime);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), audioCtx.currentTime + dur);
      g.gain.setValueAtTime(vol || .12, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* 音が出なくてもゲームは続く */ }
  }
  // 種ごとの鳴き声を合成する（録音素材は使わない）
  function voiceTone(o) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t0 = audioCtx.currentTime + (o.delay || 0);
      var osc = audioCtx.createOscillator();
      osc.type = o.type || 'sawtooth';
      osc.frequency.setValueAtTime(o.f0, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1 || o.f0), t0 + o.dur);
      var gain = audioCtx.createGain();
      var vol = o.vol || .12;
      gain.gain.setValueAtTime(.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(.06, o.dur * .3));
      gain.gain.setValueAtTime(vol, t0 + Math.max(.06, o.dur * .65));
      gain.gain.exponentialRampToValueAtTime(.0001, t0 + o.dur);
      var filter = audioCtx.createBiquadFilter();
      filter.type = o.filterType || 'lowpass';
      filter.frequency.value = o.filterFreq || 1200;
      filter.Q.value = o.q || .8;
      osc.connect(gain); gain.connect(filter); filter.connect(audioCtx.destination);
      if (o.amRate) {
        // 声帯の震え（パルス状の震え）を作る
        var lfo = audioCtx.createOscillator(), lfoGain = audioCtx.createGain();
        lfo.type = 'square'; lfo.frequency.value = o.amRate;
        lfoGain.gain.value = vol * (o.amDepth || .6);
        lfo.connect(lfoGain); lfoGain.connect(gain.gain);
        lfo.start(t0); lfo.stop(t0 + o.dur);
      }
      osc.start(t0); osc.stop(t0 + o.dur + .02);
    } catch (e) { /* 音が出なくてもゲームは続く */ }
  }
  function croakSound(kind) {
    if (kind === 'ama') {
      // アマガエル：高く短い「ケケケケッ」の連打
      for (var i = 0; i < 5; i++) {
        voiceTone({ f0: 2300 - i * 90, f1: 1500 - i * 60, dur: .075, delay: i * .115, type: 'triangle', vol: .16, filterFreq: 4200 });
        voiceTone({ f0: 3400 - i * 120, f1: 2400, dur: .05, delay: i * .115, type: 'sine', vol: .05, filterFreq: 6000 });
      }
    } else if (kind === 'tono') {
      // トノサマガエル：濁った「ゲコッ、ゲコッ」
      for (var j = 0; j < 2; j++) {
        voiceTone({ f0: 330, f1: 175, dur: .3, delay: j * .4, type: 'sawtooth', vol: .17, amRate: 46, amDepth: .75, filterType: 'bandpass', filterFreq: 750, q: 1.1 });
        voiceTone({ f0: 165, f1: 95, dur: .3, delay: j * .4, type: 'sine', vol: .12, filterFreq: 500 });
      }
    } else if (kind === 'hiki') {
      // ヒキガエル：低く震える「ググググ…」のトリル
      voiceTone({ f0: 145, f1: 118, dur: 1.15, type: 'sawtooth', vol: .16, amRate: 23, amDepth: .85, filterFreq: 520 });
      voiceTone({ f0: 290, f1: 236, dur: 1.15, type: 'triangle', vol: .07, amRate: 23, amDepth: .7, filterFreq: 900 });
    } else {
      // ウシガエル：牛のような深い「ウオー、ウオー」
      for (var k = 0; k < 2; k++) {
        voiceTone({ f0: 98, f1: 68, dur: .85, delay: k * .95, type: 'sawtooth', vol: .2, amRate: 11, amDepth: .35, filterFreq: 420 });
        voiceTone({ f0: 196, f1: 140, dur: .85, delay: k * .95, type: 'triangle', vol: .09, amRate: 11, amDepth: .3, filterFreq: 700 });
        voiceTone({ f0: 49, f1: 38, dur: .85, delay: k * .95, type: 'sine', vol: .14, filterFreq: 220 });
      }
    }
  }

  // 最後に選んだカエル・対象を覚えておく
  function loadLastSelection() {
    try {
      var f = window.localStorage.getItem('ah-last-frog');
      var b = window.localStorage.getItem('ah-last-boss');
      var frog = FROGS.filter(function (x) { return x.id === f; })[0];
      var boss = BOSSES.filter(function (x) { return x.id === b; })[0];
      if (frog) selectedFrog = frog;
      if (boss) selectedBoss = boss;
    } catch (e) { /* 保存できなくても遊べる */ }
  }
  function saveLastSelection() {
    try {
      window.localStorage.setItem('ah-last-frog', selectedFrog.id);
      window.localStorage.setItem('ah-last-boss', selectedBoss.id);
    } catch (e) { /* 保存できなくても遊べる */ }
  }

  function repeatMark(mark, n) {
    var out = '';
    for (var i = 0; i < n; i++) out += mark;
    return out;
  }
  function gaugeRow(label, ratio, cls) {
    return '<div class="ah-param"><div class="row"><span>' + label + '</span></div>' +
      '<div class="ah-gauge"><div class="fill ' + cls + '" style="width:' + Math.round(clamp(ratio, 0, 1) * 100) + '%"></div></div></div>';
  }
  function dotsHtml(count, index) {
    var out = '';
    for (var i = 0; i < count; i++) out += i === index ? '●' : '○';
    return out;
  }

  var selectAnim = 0; // ターンテーブル切り替えの横滑り
  function renderFrogSelect() {
    var f = selectedFrog, idx = FROGS.indexOf(f);
    el('ah-frog-name').textContent = f.name;
    el('ah-frog-rank').innerHTML = '<span class="lbl">強さ</span>' + repeatMark('🐸', f.strength);
    el('ah-frog-panel').innerHTML =
      gaugeRow('体力', f.hp / 190, '') +
      gaugeRow('攻撃力', (f.tongue + f.bite) / 33, 'atk') +
      gaugeRow('跳躍力', f.jump / 6.8, 'jump') +
      '<div class="ah-passive">「' + f.passive + '」</div>' +
      '<div class="ah-desc">' + f.desc + '</div>';
    el('ah-frog-dots').textContent = dotsHtml(FROGS.length, idx);
  }
  function renderBossSelect() {
    var b = selectedBoss, idx = BOSSES.indexOf(b);
    el('ah-boss-name').textContent = b.name;
    el('ah-boss-rank').innerHTML = '<span class="lbl">難易度</span>' + repeatMark('⭐️', b.stars);
    el('ah-boss-panel').innerHTML =
      gaugeRow('体力', b.hp / 1040, '') +
      gaugeRow('攻撃力', b.atk / 68, 'atk') +
      gaugeRow('速さ', b.spd / 5.2, 'jump') +
      '<div class="ah-desc">' + b.desc + '</div>';
    el('ah-boss-dots').textContent = dotsHtml(BOSSES.length, idx);
  }
  function cycleFrog(dir) {
    var idx = (FROGS.indexOf(selectedFrog) + dir + FROGS.length) % FROGS.length;
    selectedFrog = FROGS[idx];
    selectAnim = dir;
    renderFrogSelect();
    previewSelection();
    // 切り替え直後は、正面を向く少し前から回転を始める
    if (playerMesh) playerMesh.rotation.y = -.55;
    beep(660, .07, 'triangle', .05, 880);
  }
  function cycleBoss(dir) {
    var idx = (BOSSES.indexOf(selectedBoss) + dir + BOSSES.length) % BOSSES.length;
    selectedBoss = BOSSES[idx];
    selectAnim = dir;
    renderBossSelect();
    previewSelection();
    if (bossMesh) bossMesh.rotation.y = -.55;
    beep(440, .07, 'triangle', .05, 330);
  }
  // 左右スライドでターンテーブルのように切り替える
  function bindSwipe(screenId, onCycle) {
    var screen = el(screenId), startX = null, startY = null;
    screen.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      startX = e.clientX; startY = e.clientY;
    });
    screen.addEventListener('pointerup', function (e) {
      if (startX === null) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      startX = startY = null;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        onCycle(dx < 0 ? 1 : -1);
      }
    });
    screen.addEventListener('pointercancel', function () { startX = startY = null; });
  }

  function buildUI() {
    var app = el('app');
    var font = document.createElement('link');
    font.rel = 'stylesheet';
    font.href = 'https://fonts.googleapis.com/css2?family=Yuji+Syuku&family=Kaisei+Decol:wght@700&display=swap';
    document.head.appendChild(font);

    app.innerHTML =
      '<style>' + CSS + '</style>' +
      '<div id="ah-root">' +
        '<canvas id="ah-canvas"></canvas>' +
        '<div id="ah-touch" class="ah-hidden"></div>' +
        '<div id="ah-hud" class="ah-hidden">' +
          '<div id="ah-bossbar"><div id="ah-bossname"><span id="ah-boss-title"></span><span id="ah-state"></span></div>' +
          '<div class="ah-bar"><div id="ah-bossfill" class="ah-fill"></div></div></div>' +
          '<div id="ah-msg"></div><div id="ah-prompt"></div><div id="ah-mark"></div>' +
          '<button id="ah-quit">やめる</button>' +
          '<div id="ah-playerbar"><div id="ah-playername"><span id="ah-player-title"></span><span id="ah-timer"></span></div>' +
          '<div class="ah-bar"><div id="ah-playerfill" class="ah-fill"></div></div></div>' +
        '</div>' +
        '<div id="ah-stick"><div id="ah-knob"></div></div>' +
        '<div id="ah-title-screen" class="ah-screen">' +
          '<div class="ah-logo ah-title"><div class="en">ANIMAL HUNTER</div><div class="jp">かえる</div></div>' +
          '<div class="ah-sub">生身こそ武器。天敵を狩れ。</div>' +
          '<div class="ah-gamestart">GAME START</div>' +
          '<div class="ah-how">スライド：移動 ／ 素早くスライドして離す：ジャンプ<br>タップ：舌・噛みつき ／ 長押し：鳴き声</div>' +
        '</div>' +
        '<div id="ah-frog-select" class="ah-screen ah-select-screen ah-hidden">' +
          '<div class="ah-select-head"><div class="ah-select-kind">カエルを選ぶ</div>' +
          '<div class="ah-select-name" id="ah-frog-name"></div>' +
          '<div class="ah-select-rank" id="ah-frog-rank"></div></div>' +
          '<div class="ah-panel" id="ah-frog-panel"></div>' +
          '<div class="ah-dots" id="ah-frog-dots"></div>' +
          '<div class="ah-swipe-hint">← 左右にスライドして切り替え →</div>' +
          '<button class="ah-decide" id="ah-frog-decide">決 定</button>' +
        '</div>' +
        '<div id="ah-boss-select" class="ah-screen ah-select-screen ah-hidden">' +
          '<div class="ah-select-head"><div class="ah-select-kind">討伐対象</div>' +
          '<div class="ah-select-name" id="ah-boss-name"></div>' +
          '<div class="ah-select-rank" id="ah-boss-rank"></div></div>' +
          '<div class="ah-panel" id="ah-boss-panel"></div>' +
          '<div class="ah-dots" id="ah-boss-dots"></div>' +
          '<div class="ah-swipe-hint">← 左右にスライドして切り替え →</div>' +
          '<div class="ah-btnrow"><button class="ah-back-btn" id="ah-boss-back">戻る</button>' +
          '<button class="ah-decide" id="ah-boss-start">戦闘開始</button></div>' +
        '</div>' +
        '<div id="ah-result" class="ah-screen ah-result ah-hidden">' +
          '<div class="big" id="ah-result-title"></div>' +
          '<div class="score" id="ah-result-score"></div>' +
          '<div class="detail" id="ah-result-detail"></div>' +
          '<div class="ah-row"><button class="ah-secondary" id="ah-back">選び直す</button>' +
          '<button class="ah-primary" id="ah-retry">もう一度狩る</button></div>' +
        '</div>' +
      '</div>';

    el('ah-title-screen').addEventListener('pointerup', function () {
      showFrogSelect();
      beep(880, .12, 'triangle', .07, 1320);
    });
    el('ah-frog-decide').addEventListener('click', function () {
      saveLastSelection();
      showBossSelect();
      beep(990, .1, 'triangle', .07, 1320);
    });
    el('ah-boss-back').addEventListener('click', showFrogSelect);
    el('ah-boss-start').addEventListener('click', function () {
      saveLastSelection();
      startHunt();
    });
    bindSwipe('ah-frog-select', cycleFrog);
    bindSwipe('ah-boss-select', cycleBoss);
    el('ah-retry').addEventListener('click', startHunt);
    el('ah-back').addEventListener('click', showFrogSelect);
    el('ah-quit').addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      if (S && S.mode === 'hunt') finishHunt(false, true);
    });
    bindTouch();
  }

  function initScene() {
    var canvas = el('ah-canvas');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // 質感の階調を出すための色調補正
    if (THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
    }
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87b5d6);
    scene.fog = new THREE.Fog(0x87b5d6, 28, 58);
    camera = new THREE.PerspectiveCamera(62, 1, .1, 120);
    camera.position.set(0, 6, -11);

    var hemi = new THREE.HemisphereLight(0xcfe8ff, 0x2d4a24, .95);
    scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xfff2cf, 1.35);
    sun.position.set(12, 20, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -20; sun.shadow.camera.right = 20;
    sun.shadow.camera.top = 20; sun.shadow.camera.bottom = -20;
    scene.add(sun);
    // 背後からの弱い光で、毛や羽毛の輪郭を立てる
    var rim = new THREE.DirectionalLight(0xbcd6ff, .45);
    rim.position.set(-10, 8, -14);
    scene.add(rim);

    env = window.AHModels.createEnvironment();
    scene.add(env);
    clock = new THREE.Clock();
    resize();
    window.addEventListener('resize', resize);
    renderer.setAnimationLoop(tick);
  }
  function resize() {
    if (!renderer) return;
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function clearEntities() {
    if (playerMesh) { scene.remove(playerMesh); playerMesh = null; }
    if (bossMesh) { scene.remove(bossMesh); bossMesh = null; }
  }
  function makeEntities() {
    clearEntities();
    playerMesh = window.AHModels.createFrog(selectedFrog.id);
    bossMesh = selectedBoss.id === 'crow' ? window.AHModels.createCrow()
      : selectedBoss.id === 'snake' ? window.AHModels.createSnake()
      : window.AHModels.createCat();
    bossMesh.scale.setScalar(selectedBoss.scale);
    scene.add(playerMesh, bossMesh);
  }
  function hideScreens() {
    ['ah-title-screen', 'ah-frog-select', 'ah-boss-select', 'ah-result', 'ah-hud', 'ah-touch']
      .forEach(function (id) { el(id).classList.add('ah-hidden'); });
  }
  function previewSelection() {
    if (!scene) return;
    makeEntities();
    var mode = S ? S.mode : 'title';
    if (mode === 'title') {
      // タイトル：カエルと天敵が向かい合う
      playerMesh.position.set(-2.1, 0, 1.2);
      playerMesh.rotation.y = .85;
      bossMesh.position.set(2.6, 0, -.8);
      bossMesh.rotation.y = Math.PI - .7;
      bossMesh.scale.setScalar(selectedBoss.scale * .58);
      camera.position.set(0, 3.8, 12.5);
      camera.lookAt(0, 1.2, 0);
    } else if (mode === 'bossSelect') {
      // 討伐対象：中央よりやや左でゆっくり回転
      bossMesh.position.set(-1.85, 0, 0);
      bossMesh.rotation.y = -.55;
      bossMesh.scale.setScalar(selectedBoss.scale * .66);
      playerMesh.visible = false;
      camera.position.set(0, 3.1, 10.4);
      camera.lookAt(0, 1.25, 0);
    } else {
      // カエル選択：中央よりやや左でゆっくり回転
      playerMesh.position.set(-1.85, 0, 0);
      playerMesh.rotation.y = -.55;
      var base = selectedFrog.id === 'ama' ? .72 : selectedFrog.id === 'tono' ? .92 : selectedFrog.id === 'hiki' ? 1.08 : 1.34;
      playerMesh.scale.setScalar(base * 1.55);
      bossMesh.visible = false;
      camera.position.set(0, 2.4, 8.6);
      camera.lookAt(0, .95, 0);
    }
  }
  function showTitle() {
    if (S) S.mode = 'title';
    hideScreens();
    el('ah-title-screen').classList.remove('ah-hidden');
    previewSelection();
  }
  function showFrogSelect() {
    if (S) S.mode = 'frogSelect';
    hideScreens();
    el('ah-frog-select').classList.remove('ah-hidden');
    renderFrogSelect();
    previewSelection();
  }
  function showBossSelect() {
    if (S) S.mode = 'bossSelect';
    hideScreens();
    el('ah-boss-select').classList.remove('ah-hidden');
    renderBossSelect();
    previewSelection();
  }
  function showSelect() { showFrogSelect(); }

  function clearVenomPuddles() {
    if (!S || !S.venomPuddles) return;
    S.venomPuddles.forEach(function (pud) {
      scene.remove(pud.mesh);
      if (pud.mesh.geometry) pud.mesh.geometry.dispose();
      if (pud.mesh.material) pud.mesh.material.dispose();
    });
    S.venomPuddles = [];
    if (venomMesh) venomMesh.visible = false;
  }
  function startHunt() {
    clearVenomPuddles();
    scoreSent = false;
    makeEntities();
    var bossFacing = selectedBoss.id === 'crow' ? 2.5 : selectedBoss.id === 'snake' ? -2.2 : 2.9;
    S = {
      mode: 'hunt', time: 0, msg: '', msgT: 0, venomPuddles: [],
      player: {
        pos: new THREE.Vector3(0, 0, 8.5), hp: selectedFrog.hp, maxHp: selectedFrog.hp,
        vel: new THREE.Vector3(), jumpT: -1, jumpDur: .55, jumpFrom: new THREE.Vector3(), jumpTo: new THREE.Vector3(),
        iframe: 0, attackCd: 0, tongueT: 0, tongueLen: 0, biteT: 0, stealth: false, stillT: 0,
        muddy: 0, slow: 0, stun: 0, flinch: 0, parryUntil: -1, parryT: 0, croakT: 0, knock: new THREE.Vector3(), moving: false, grapple: null
      },
      boss: {
        pos: new THREE.Vector3(0, 0, -2), hp: selectedBoss.hp, maxHp: selectedBoss.hp,
        facing: bossFacing, state: 'unaware', stateT: 0, alertT: 0, confusedT: 0,
        critChain: 0, critWindow: 0, attack: null, attackCd: 1.2, flash: 0,
        lastKnown: new THREE.Vector3(0, 0, 8.5), vibration: null, vibrationT: 0,
        flyPhase: 'ground', flyT: 0, flyCd: 0, stuckT: 0, windCd: 0, animSeed: Math.random() * 10, seq: null, markT: 0, markKind: '', enrageT: 0, enrageStage: 0, venomStage: 0
      },
      input: { down: false, id: null, sx: 0, sy: 0, x: 0, y: 0, startT: 0, maxDist: 0, croaked: false, vec: { x: 0, y: 0 } },
      vibrationEmitT: 0, damageDealt: 0, crits: 0, parries: 0
    };
    hideScreens();
    el('ah-hud').classList.remove('ah-hidden');
    el('ah-touch').classList.remove('ah-hidden');
    el('ah-boss-title').textContent = selectedBoss.name;
    el('ah-player-title').textContent = selectedFrog.name + '「' + selectedFrog.passive + '」';
    showMsg(selectedBoss.name + 'を狩れ', 2.2);
    updateHUD();
  }

  // 認識状態が切り替わった瞬間、頭の上に ? / ! を少しだけ出す
  function markState(kind) {
    var b = S.boss;
    b.markKind = kind; b.markT = .95;
    var m = el('ah-mark');
    m.textContent = kind;
    m.style.color = kind === '!' ? '#ff3b30' : '#ffd60a';
    m.style.display = 'block';
  }
  function showMsg(text, dur) {
    if (!S) return;
    S.msg = text; S.msgT = dur || 1.6;
    el('ah-msg').textContent = text;
  }
  // 敵へのダメージは画面上寄りに白・黄色、自分が受けたダメージは下寄りに赤で出す
  function popText(text, kind) {
    var d = document.createElement('div');
    d.className = 'ah-pop' + (kind === true ? ' crit' : kind === 'player' ? ' player' : '');
    d.textContent = text;
    d.style.left = (42 + Math.random() * 16) + '%';
    d.style.top = kind === 'player' ? '60%' : '34%';
    el('ah-root').appendChild(d);
    setTimeout(function () { d.remove(); }, 900);
  }

  function bindTouch() {
    var layer = el('ah-touch');
    layer.addEventListener('pointerdown', function (e) {
      if (!S || S.mode !== 'hunt') return;
      e.preventDefault();
      if (S.player.grapple) {
        S.player.grapple.taps++;
        beep(600 + S.player.grapple.taps * 60, .07, 'square', .05, 900);
        if (S.player.grapple.taps >= 10) endSeq(true);
        updateHUD();
        return;
      }
      layer.setPointerCapture(e.pointerId);
      var inp = S.input;
      inp.down = true; inp.id = e.pointerId;
      inp.sx = inp.x = e.clientX; inp.sy = inp.y = e.clientY;
      inp.startT = performance.now(); inp.maxDist = 0; inp.croaked = false;
      inp.vec.x = 0; inp.vec.y = 0;
      var stick = el('ah-stick');
      stick.style.display = 'block';
      stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px';
      el('ah-knob').style.transform = 'translate(-50%,-50%)';
    });
    layer.addEventListener('pointermove', function (e) {
      if (!S || S.mode !== 'hunt' || !S.input.down || e.pointerId !== S.input.id) return;
      e.preventDefault();
      var inp = S.input;
      inp.x = e.clientX; inp.y = e.clientY;
      var dx = inp.x - inp.sx, dy = inp.y - inp.sy;
      var d = Math.sqrt(dx * dx + dy * dy);
      inp.maxDist = Math.max(inp.maxDist, d);
      var cap = 52;
      var mag = Math.min(d, cap);
      var nx = d > 0 ? dx / d : 0, ny = d > 0 ? dy / d : 0;
      inp.vec.x = nx * (mag / cap);
      inp.vec.y = ny * (mag / cap);
      el('ah-knob').style.transform = 'translate(calc(-50% + ' + (nx * mag * .62) + 'px), calc(-50% + ' + (ny * mag * .62) + 'px))';
    });
    function endPointer(e) {
      if (!S || S.mode !== 'hunt' || !S.input.down || e.pointerId !== S.input.id) return;
      e.preventDefault();
      var inp = S.input;
      var dur = performance.now() - inp.startT;
      var dx = inp.x - inp.sx, dy = inp.y - inp.sy;
      var d = Math.sqrt(dx * dx + dy * dy);
      inp.down = false; inp.vec.x = 0; inp.vec.y = 0;
      el('ah-stick').style.display = 'none';
      if (inp.croaked) return;
      if (dur < 280 && inp.maxDist < 20) {
        playerAttack();
      } else if (dur < 340 && d > 48) {
        playerJump(dx / d, dy / d);
      }
    }
    layer.addEventListener('pointerup', endPointer);
    layer.addEventListener('pointercancel', endPointer);
  }

  function towardBoss() {
    var v = new THREE.Vector3().subVectors(S.boss.pos, S.player.pos);
    v.y = 0;
    if (v.lengthSq() < .001) v.set(0, 0, -1);
    return v.normalize();
  }
  function playerJump(screenX, screenY) {
    var p = S.player;
    if (p.jumpT >= 0 || p.stun > 0 || p.grapple || S.mode !== 'hunt') return;
    var toward = towardBoss();
    var right = new THREE.Vector3(-toward.z, 0, toward.x);
    var dir = new THREE.Vector3()
      .addScaledVector(toward, -screenY)
      .addScaledVector(right, screenX);
    if (dir.lengthSq() < .01) dir.copy(toward);
    dir.normalize();
    p.jumpFrom.copy(p.pos);
    p.jumpTo.copy(p.pos).addScaledVector(dir, selectedFrog.jump);
    clampArena(p.jumpTo);
    p.jumpT = 0;
    p.jumpDur = selectedFrog.air;
    p.iframe = Math.max(p.iframe, selectedFrog.iframe);
    p.stealth = false; p.stillT = 0;
    beep(320, .14, 'sine', .05, 620);
  }
  function clampArena(v) {
    var d = Math.sqrt(v.x * v.x + v.z * v.z);
    if (d > 16.5) { v.x *= 16.5 / d; v.z *= 16.5 / d; }
  }

  function isSeenByBoss() {
    var p = S.player, b = S.boss;
    var d = dist2D(p.pos, b.pos);
    if (selectedBoss.id === 'snake') {
      var heatRange = p.muddy > 0 ? 3.5 : 8.0;
      if (d < heatRange && p.jumpT < 0) return true;
    }
    var range = selectedBoss.vision * (p.muddy > 0 ? .62 : 1);
    if (d > range) return false;
    if (selectedBoss.fov >= Math.PI * 2) return d < range * .55;
    var ang = Math.abs(angleDiff(angleTo(b.pos, p.pos), b.facing));
    if (ang >= selectedBoss.fov / 2) return false;
    // アマガエルのステルスは視界内でも効く。目の前（近距離の正面）だけは見破られる
    if (p.stealth && selectedBoss.id !== 'snake' && d > 3.4) return false;
    return true;
  }
  function discoverBoss(reason) {
    var b = S.boss;
    if (b.state === 'confused') return;
    if (b.state !== 'discovered') {
      b.state = 'discovered'; b.stateT = 0;
      markState('!');
      beep(selectedBoss.id === 'crow' ? 1500 : selectedBoss.id === 'cat' ? 880 : 240, .28, 'sawtooth', .07, 180);
    }
    b.lastKnown.copy(S.player.pos);
    b.alertT = 0;
  }
  function beginSearchAround(center) {
    var b = S.boss;
    var a = Math.random() * Math.PI * 2;
    var r = 5.5 + Math.random() * 4;
    b.searchPoint = new THREE.Vector3(center.x + Math.sin(a) * r, 0, center.z + Math.cos(a) * r);
    clampArena(b.searchPoint);
    b.searchPhase = 'go';
    b.searchT = 0;
  }
  function alertBoss(directionAngle) {
    var b = S.boss;
    if (b.state === 'discovered' || b.state === 'confused') return;
    if (b.state !== 'alert') markState('?');
    b.state = 'alert'; b.stateT = 0; b.alertT = 7;
    // 攻撃方向へは一瞬で振り向かず、生き物の速度で向き直る
    b.lookAngle = directionAngle;
    b.lastKnown.copy(S.player.pos);
    // 居場所を正確に知っているわけではない。攻撃が来た方向の辺りを捜索する
    var dist = 5 + Math.random() * 3.5;
    var side = (Math.random() - .5) * 5;
    b.searchPoint = new THREE.Vector3(
      b.pos.x + Math.sin(directionAngle) * dist + Math.cos(directionAngle) * side, 0,
      b.pos.z + Math.cos(directionAngle) * dist - Math.sin(directionAngle) * side);
    clampArena(b.searchPoint);
    b.searchPhase = 'go';
    b.searchT = 0;
  }

  function catEnraged() {
    return selectedBoss.id === 'cat' && S && S.boss.enrageT > 0;
  }
  // ネコは体力が半分・4分の1を切ると、行動を中断して怒り状態になる（30秒）
  function checkCatEnrage() {
    var b = S.boss;
    if (selectedBoss.id !== 'cat' || b.hp <= 0) return false;
    var stage = b.hp <= b.maxHp / 4 ? 2 : b.hp <= b.maxHp / 2 ? 1 : 0;
    if (stage <= b.enrageStage) return false;
    b.enrageStage = stage;
    b.enrageT = 30;
    b.attack = null; b.seq = null; b.leapPounce = false;
    if (S.player.grapple) S.player.grapple = null;
    b.state = 'discovered'; b.stateT = 0; b.confusedT = 0;
    b.attackCd = .9;
    b.lastKnown.copy(S.player.pos);
    showMsg('ネコが怒り状態になった！', 1.8);
    beep(980, .45, 'sawtooth', .1, 420);
    return true;
  }

  // ヘビの毒吐きは攻撃ではなく身を守るため。体力が半分・3分の1を切った時だけ、合計2回まで
  function checkSnakeVenom() {
    var b = S.boss;
    if (selectedBoss.id !== 'snake' || b.hp <= 0) return false;
    var stage = b.hp <= b.maxHp / 3 ? 2 : b.hp <= b.maxHp / 2 ? 1 : 0;
    if (stage <= b.venomStage) return false;
    b.venomStage = stage;
    b.seq = null;
    if (S.player.grapple) S.player.grapple = null;
    b.state = 'discovered'; b.stateT = 0; b.confusedT = 0;
    b.lastKnown.copy(S.player.pos);
    // 向きは一瞬で合わせない。溜めの間に生き物の速度で、吐く先へ向き直る
    startBossAttack('venom', .8, 14, 2.6, S.player.pos, '');
    b.attackCd = 2.2;
    showMsg('ヘビが毒液を吐いた！', 1.6);
    beep(1500, .35, 'sawtooth', .07, 500);
    return true;
  }
  function spawnVenomPuddle(pos) {
    var mesh = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 28),
      new THREE.MeshStandardMaterial({ color: 0x7ee83a, transparent: true, opacity: .55, roughness: .25, emissive: 0x2a6600 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, .04, pos.z);
    scene.add(mesh);
    S.venomPuddles.push({ pos: pos.clone(), mesh: mesh, life: 12, tick: .5 });
  }
  function updateVenomPuddles(dt) {
    if (!S.venomPuddles) return;
    for (var i = S.venomPuddles.length - 1; i >= 0; i--) {
      var pud = S.venomPuddles[i];
      pud.life -= dt;
      pud.mesh.material.opacity = Math.min(.55, pud.life * .2);
      if (pud.life <= 0) {
        scene.remove(pud.mesh);
        S.venomPuddles.splice(i, 1);
        continue;
      }
      pud.tick -= dt;
      if (pud.tick <= 0) {
        pud.tick = .5;
        if (S.player.jumpT < 0 && dist2D(S.player.pos, pud.pos) <= 2.6) {
          damagePlayer(2, pud.pos, '', { unparryable: true, noStun: true });
        }
      }
    }
  }

  function playerAttack() {
    var p = S.player, b = S.boss;
    if (S.mode !== 'hunt' || p.attackCd > 0 || p.jumpT >= 0 || p.stun > 0 || p.grapple) return;

    // ヒキガエルの毒パリィ：接触の瞬間にタップ
    // 飛び越え（leap）は攻撃ではないので、パリィの構えは出ない
    if (selectedFrog.id === 'hiki' && ((b.attack && !b.attack.done && b.attack.type !== 'leap' && b.attack.type !== 'venom') || (b.seq && (b.seq.kind === 'talon' || b.seq.kind === 'catCombo' || b.seq.kind === 'peck4')))) {
      var untilHit = b.attack ? b.attack.hitAt - S.time : b.seq.nextAt - b.seq.t;
      // 飛びかかり系は、敵の現在位置が遠くても着地点の近くにいればパリィできる
      var parryNear = dist2D(p.pos, b.pos) < 8.5 || (b.attack && dist2D(p.pos, b.attack.target) < 5.5);
      if (untilHit <= .30 && untilHit >= -.12 && parryNear) {
        p.parryUntil = S.time + .45;
        p.parryT = .45;
        p.attackCd = .35;
        showMsg('毒パリィの構え！', .8);
        return;
      }
    }

    var d = dist2D(p.pos, b.pos);
    var biteRange = selectedBoss.radius + 1.25;
    var isBite = d <= biteRange;
    var tongueRange = 8.2;
    p.attackCd = isBite ? .27 : .46;
    p.stealth = false; p.stillT = 0;

    if (isBite) {
      p.biteT = .22;
      damageBoss(selectedFrog.bite, '噛みつき');
      beep(180, .12, 'square', .08, 90);
    } else {
      p.tongueT = .3;
      p.tongueLen = Math.min(d, tongueRange);
      beep(900, .1, 'sine', .05, 300);
      if (d <= tongueRange) {
        damageBoss(selectedFrog.tongue, '舌');
      } else {
        showMsg('舌が届かない', .7);
        // 空振りでも振動と物音は立つ
        emitVibration(p.pos, 1);
        if (selectedBoss.id === 'cat' && d < 9) alertBoss(angleTo(b.pos, p.pos));
      }
    }
  }

  function damageBoss(base, label) {
    var p = S.player, b = S.boss;
    // 飛行中のカラスには攻撃が届かない
    if (selectedBoss.id === 'crow' && (b.flyPhase === 'fly' || b.flyPhase === 'landing' || b.flyPhase === 'dive')) {
      popText('届かない', false);
      showMsg('飛んでいて攻撃が届かない', .9);
      return;
    }
    var seen = isSeenByBoss();
    var crit = b.state !== 'discovered' && !seen;
    var dmg = base;
    if (crit) {
      dmg = Math.round(base * (label === '噛みつき' ? 2.5 : 3));
      S.crits++;
      b.critChain = b.critWindow > 0 ? b.critChain + 1 : 1;
      b.critWindow = 8;
      popText('CRITICAL ' + dmg, true);
      beep(1250, .18, 'triangle', .11, 1900);
    } else {
      popText(label + ' ' + dmg, false);
      beep(420, .1, 'triangle', .07, 240);
    }
    b.hp = Math.max(0, b.hp - dmg);
    S.damageDealt += dmg;
    b.flash = .16;

    if (b.hp <= 0) { finishHunt(true, false); return; }
    if (checkCatEnrage() || checkSnakeVenom()) { updateHUD(); return; }

    if (crit && b.critChain >= 3 && selectedBoss.id === 'crow' && b.state === 'confused') {
      // 既に混乱中のカラスは、クリティカルを重ねても混乱が延びない。
      // 延び続けると体力半分以下でも飛び立たず、地上のまま倒し切れてしまう。
      b.critChain = 0; b.critWindow = 0;
      showMsg('カラスの混乱は長くは続かない', 1.1);
    } else if (crit && b.critChain >= 3) {
      b.state = 'confused'; b.confusedT = 6; b.stateT = 0;
      b.critChain = 0; b.critWindow = 0; b.attack = null; b.attackCd = .5;
      showMsg(selectedBoss.name + 'は混乱した！', 1.8);
      beep(300, .5, 'sawtooth', .09, 900);
    } else if (crit) {
      alertBoss(angleTo(b.pos, p.pos));
      showMsg('警戒された（クリティカル ' + b.critChain + '/3）', 1.2);
    } else if (b.state !== 'confused') {
      // 正面から殴れば当然見つかる
      if (seen || dist2D(p.pos, b.pos) < 6) discoverBoss('damage');
      else alertBoss(angleTo(b.pos, p.pos));
    }
    updateHUD();
  }

  function damagePlayer(dmg, fromPos, label, opts) {
    dmg = Math.round(dmg * BOSS_ATK);
    var p = S.player, b = S.boss;
    if (S.mode !== 'hunt') return false;
    if (p.iframe > 0) {
      showMsg('躱した！', .8);
      return false;
    }
    if (!(opts && opts.unparryable) && selectedFrog.id === 'hiki' && S.time <= p.parryUntil) {
      p.parryUntil = -1;
      S.parries++;
      var counter = 20;
      b.hp = Math.max(0, b.hp - counter);
      S.damageDealt += counter;
      b.flash = .2;
      popText('毒パリィ ' + counter, true);
      showMsg('膨らんで毒で反撃！', 1.2);
      beep(520, .25, 'triangle', .12, 980);
      if (b.hp <= 0) finishHunt(true, false);
      else { checkCatEnrage(); checkSnakeVenom(); }
      updateHUD();
      return false;
    }
    p.hp = Math.max(0, p.hp - dmg);
    popText('-' + dmg, 'player');
    beep(140, .25, 'sawtooth', .11, 70);
    if (selectedFrog.id !== 'ushi' && !(opts && opts.noStun)) {
      var dir = new THREE.Vector3().subVectors(p.pos, fromPos); dir.y = 0;
      if (dir.lengthSq() < .01) dir.set(0, 0, 1);
      dir.normalize();
      p.knock.copy(dir).multiplyScalar(5.2);
      // ウシガエル以外は、攻撃を受けると仰け反って硬直する
      p.flinch = .55;
      p.stun = Math.max(p.stun, .55);
      p.stealth = false; p.stillT = 0;
    }
    p.stealth = false; p.stillT = 0;
    if (p.hp <= 0) finishHunt(false, false);
    updateHUD();
    return true;
  }

  function emitVibration(pos, strength) {
    var b = S.boss;
    b.vibration = pos.clone();
    b.vibrationT = 3.5;
    if (selectedBoss.id === 'snake' && b.state === 'unaware') {
      b.state = 'alert'; b.stateT = 0; b.alertT = 7;
      markState('?');
      b.lastKnown.copy(pos);
      b.searchPoint = pos.clone();
      b.searchPhase = 'go'; b.searchT = 0;
    } else if (selectedBoss.id === 'snake' && b.state === 'alert' && b.searchPhase === 'look') {
      // 新しい振動を感じたら、そちらを調べに行く
      b.lastKnown.copy(pos);
      b.searchPoint = pos.clone();
      b.searchPhase = 'go'; b.searchT = 0;
      b.alertT = Math.max(b.alertT, 4);
    }
  }

  function croak() {
    var p = S.player, b = S.boss;
    p.croakT = selectedFrog.id === 'ushi' ? 1.8 : selectedFrog.id === 'hiki' ? 1.15 : .75;
    p.stealth = false; p.stillT = 0;
    croakSound(selectedFrog.id);
    showMsg(selectedFrog.name + '「' + (selectedFrog.id === 'ushi' ? 'ウオー、ウオー' : selectedFrog.id === 'ama' ? 'ケケケッ' : 'ゲコッ') + '」', 1.3);
    if (selectedBoss.id === 'crow' || selectedBoss.id === 'cat') {
      discoverBoss('croak');
    } else if (selectedBoss.id === 'snake') {
      if (selectedFrog.pitch <= 450) {
        discoverBoss('low croak');
      } else {
        showMsg('ヘビは高い声に反応しない', 1.3);
      }
    }
  }

  function startBossAttack(type, telegraph, damage, radius, targetPos, label) {
    var b = S.boss;
    b.attack = {
      type: type, startAt: S.time, hitAt: S.time + telegraph / BOSS_SPEED / (catEnraged() ? 1.5 : 1),
      damage: damage, radius: radius, target: targetPos.clone(),
      label: label, done: false, from: b.pos.clone()
    };
    // 攻撃名のテキストは出さない。予備動作で予測させる
  }
  function resolveBossAttack() {
    var b = S.boss, p = S.player, atk = b.attack;
    if (!atk || atk.done) return;
    atk.done = true;
    var d = dist2D(p.pos, atk.target);
    var hit;
    if (atk.type === 'swipe') hit = inFront(4.4, .8);
    else if (atk.type === 'bite') hit = inFront(6.8, .68);
    else if (atk.type === 'lunge') hit = d <= atk.radius || inFront(4.6, .7);
    else if (atk.type === 'confused') hit = inFront(3.9, 1.0);
    else hit = d <= atk.radius;
    if (atk.type === 'pounce' || atk.type === 'dive' || atk.type === 'lunge' || atk.type === 'leap') {
      // 飛びかかった体は、着地点にそのまま残る。元の位置へ戻らない
      b.pos.copy(atk.target);
      clampArena(b.pos);
    }
    if (atk.type === 'dive') {
      // 降りた瞬間から数えて7秒間は地上で戦う。すぐには飛び立たない
      b.flyPhase = 'ground'; b.flyT = 0; b.flyCd = 7;
    }
    if (atk.type === 'bite') b.recoilT = .85;
    if (atk.type === 'venom') spawnVenomPuddle(atk.target);
    if (hit) {
      var landed = damagePlayer(atk.damage, atk.from, '', atk.type === 'venom' ? { unparryable: true } : null);
      if (atk.type === 'pounce') b.attackCd = Math.max(b.attackCd, .85);
      if (landed && p.hp > 0 && atk.type === 'lunge') {
        // 飛びかかり噛みつきが決まったら、体を巻き付けて締め上げる
        b.attack = null;
        startSeq('constrict');
        showMsg('巻き付かれた！連打で振りほどけ', 1.6);
        return;
      }
      // 押さえ込めるのは着地点のすぐ近くにいる時だけ。爪の端がかすった程度では拘束されない
      if (landed && p.hp > 0 && atk.type === 'pounce' && dist2D(p.pos, atk.target) <= 2.0) {
        // 飛びかかりが決まったら、押さえ込んで噛みつき続ける
        b.attack = null;
        startSeq('catGrapple');
        showMsg('押さえ込まれた！連打で振りほどけ', 1.6);
        return;
      }
      if (selectedBoss.id === 'snake' && atk.type === 'bite' && landed && p.hp > 0) {
        p.slow = 2.2;
        showMsg('毒で動きが鈍った', 1.1);
      }
    } else if (atk.type === 'dive') {
      b.stuckT = 1.7;
      showMsg('くちばしが地面に刺さった！今だ', 1.4);
    } else if (atk.type === 'pounce') {
      b.attackCd = Math.max(b.attackCd, .85);
      showMsg('躱した！', .8);
    }
    b.attack = null;
  }

  // 連撃・拘束などの複数段攻撃。予備動作の後に判定が来る
  function startSeq(kind) {
    var b = S.boss;
    if (kind === 'talon') b.seq = { kind: kind, t: 0, hits: 3, nextAt: .67 }; // 脚が振り下ろし切る瞬間に判定
    else if (kind === 'peck4') b.seq = { kind: kind, t: 0, hits: 4, nextAt: .5 };
    else if (kind === 'catCombo') b.seq = { kind: kind, t: 0, hits: 3, nextAt: .79 }; // 手が振り下ろし切る瞬間に判定
    else if (kind === 'constrict') { b.seq = { kind: kind, t: 0, nextTick: .55 }; S.player.grapple = { taps: 0, kind: kind }; }
    else if (kind === 'catGrapple') { b.seq = { kind: kind, t: 0, nextTick: .94 }; S.player.grapple = { taps: 0, kind: kind }; } // 頭の突き出しが最大になる瞬間に判定
    b.attack = null;
  }
  function endSeq(released) {
    var b = S.boss, p = S.player;
    var wasGrapple = !!p.grapple;
    b.seq = null; p.grapple = null;
    b.attackCd = Math.max(b.attackCd, wasGrapple ? 1.8 : 1.45);
    if (released && wasGrapple) {
      p.stun = Math.max(p.stun, .25);
      showMsg('振りほどいた！', 1.1);
      beep(700, .2, 'triangle', .09, 1200);
    }
  }
  function grappleDamage(dmg) {
    dmg = Math.round(dmg * BOSS_ATK);
    var p = S.player;
    p.hp = Math.max(0, p.hp - dmg);
    popText('-' + dmg, 'player');
    p.stealth = false; p.stillT = 0;
    beep(120, .2, 'sawtooth', .1, 60);
    if (p.hp <= 0) { endSeq(false); finishHunt(false, false); }
    updateHUD();
  }
  function inFront(range, cone) {
    var b = S.boss, p = S.player;
    if (dist2D(p.pos, b.pos) > range) return false;
    return Math.abs(angleDiff(angleTo(b.pos, p.pos), b.facing)) <= cone;
  }
  function seqHit(dmg, range, cone) {
    var b = S.boss, p = S.player;
    if (!inFront(range, cone)) return;
    if (selectedFrog.id === 'hiki' && S.time <= p.parryUntil) {
      p.parryUntil = -1; S.parries++;
      b.hp = Math.max(0, b.hp - 20); S.damageDealt += 20; b.flash = .2;
      popText('毒パリィ 20', true);
      showMsg('膨らんで毒で反撃！', 1.2);
      endSeq(false);
      if (b.hp <= 0) finishHunt(true, false);
      else { checkCatEnrage(); checkSnakeVenom(); }
      updateHUD();
      return;
    }
    damagePlayer(dmg, b.pos, '');
  }
  function updateSeq(dt) {
    var b = S.boss, p = S.player, seq = b.seq;
    seq.t += dt * BOSS_SPEED * (catEnraged() ? 1.5 : 1);
    if (seq.kind === 'talon' || seq.kind === 'catCombo' || seq.kind === 'peck4') {
      // ネコ3連撃は両手を上げた後、少し前進してから振り下ろす
      if (seq.kind === 'catCombo' && seq.t >= .5 && seq.t < .79) {
        b.pos.x += Math.sin(b.facing) * 4.2 * dt * (catEnraged() ? 1.5 : 1);
        b.pos.z += Math.cos(b.facing) * 4.2 * dt * (catEnraged() ? 1.5 : 1);
        clampArena(b.pos);
      }
      if (seq.hits > 0 && seq.t >= seq.nextAt) {
        seq.hits--; seq.nextAt += seq.kind === 'peck4' ? .42 : .34;
        seqHit(seq.kind === 'talon' ? 9 : seq.kind === 'peck4' ? 12 : 11,
          seq.kind === 'talon' ? 4.9 : seq.kind === 'peck4' ? 4.7 : 5.1,
          seq.kind === 'peck4' ? .62 : .95);
        beep(seq.kind === 'talon' ? 1300 : 500, .12, 'sawtooth', .06, 200);
        if (!b.seq) return;
      }
      if (seq.t > (seq.kind === 'peck4' ? 2.05 : seq.kind === 'catCombo' ? 1.78 : 1.62)) endSeq(false);
      return;
    }
    // 拘束中：カエルは敵の正面に引き寄せられ、10回タップで脱出
    var holdDist = seq.kind === 'constrict' ? 2.9 : 3.6;
    var hold = new THREE.Vector3(b.pos.x + Math.sin(b.facing) * holdDist, 0, b.pos.z + Math.cos(b.facing) * holdDist);
    clampArena(hold);
    p.pos.lerp(hold, 1 - Math.pow(.0001, dt));
    p.stealth = false; p.stillT = 0;
    if (seq.t >= seq.nextTick) {
      if (seq.kind === 'constrict') { seq.nextTick += .55; grappleDamage(4); }
      else { seq.nextTick += .75; grappleDamage(7); }
    }
  }

  function moveBossToward(target, speed, dt) {
    var b = S.boss;
    var dir = new THREE.Vector3().subVectors(target, b.pos); dir.y = 0;
    var d = dir.length();
    if (d < .05) return 0;
    dir.normalize();
    b.pos.addScaledVector(dir, Math.min(d, speed * 1.4 * BOSS_SPEED * (catEnraged() ? 1.5 : 1) * dt));
    clampArena(b.pos);
    return d;
  }

  function updateDetection(dt) {
    var p = S.player, b = S.boss;
    var d = dist2D(p.pos, b.pos);
    if (b.critWindow > 0) {
      b.critWindow -= dt;
      if (b.critWindow <= 0) b.critChain = 0;
    }
    if (b.vibrationT > 0) b.vibrationT -= dt;

    // ステルスでも、敵の体に触れてしまったら気付かれる
    if (p.stealth && p.jumpT < 0 && d < selectedBoss.radius + .6 && b.state !== 'discovered' &&
        !(selectedBoss.id === 'crow' && b.flyPhase !== 'ground')) {
      p.stealth = false; p.stillT = 0;
      if (b.state === 'confused') {
        b.state = 'discovered'; b.stateT = 0; b.confusedT = 0; b.attack = null;
        b.attackCd = Math.min(b.attackCd, .3);
        b.lastKnown.copy(p.pos);
        markState('!');
      } else {
        discoverBoss('contact');
      }
      showMsg('触れて気付かれた！', 1.2);
      return;
    }

    if (b.state === 'confused') {
      // 混乱中でも、こちらを視認したら発見状態になって襲いかかる
      if (isSeenByBoss()) {
        b.state = 'discovered'; b.stateT = 0; b.confusedT = 0;
        b.attack = null;
        b.attackCd = Math.min(b.attackCd, .3);
        b.lastKnown.copy(p.pos);
        markState('!');
        beep(selectedBoss.id === 'crow' ? 1500 : selectedBoss.id === 'cat' ? 880 : 240, .28, 'sawtooth', .07, 180);
        return;
      }
      b.confusedT -= dt;
      if (b.confusedT <= 0) {
        b.state = 'alert'; b.alertT = 6; b.stateT = 0;
        beginSearchAround(b.lastKnown);
        markState('?');
        showMsg(selectedBoss.name + 'の混乱が解けた', 1.1);
      }
      return;
    }

    var seen = isSeenByBoss();
    if (seen) {
      discoverBoss('sight');
      return;
    }
    // ネコは物音だけでは発見しない。まず音の方を見て、目で確認してから発見する
    var heard = selectedBoss.id === 'cat' && p.moving && p.jumpT < 0 && d < 13 && !p.stealth;
    if (heard && b.state !== 'discovered' && S.time - (b.lastHeardAt || -9) > 1.2) {
      b.lastHeardAt = S.time;
      alertBoss(angleTo(b.pos, p.pos));
    }

    if (b.state === 'discovered') {
      // アマガエルが視界外でステルスになると見失う
      if (selectedFrog.id === 'ama' && p.stealth) {
        b.state = 'alert'; b.alertT = 7; b.stateT = 0;
        b.lookAngle = b.facing;
        beginSearchAround(b.lastKnown);
        markState('?');
      } else {
        b.alertT += dt;
        if (b.alertT > 5 && d > selectedBoss.vision) {
          b.state = 'alert'; b.alertT = 6; b.stateT = 0;
          beginSearchAround(b.lastKnown);
          markState('?');
        }
      }
    } else if (b.state === 'alert') {
      b.alertT -= dt;
      if (b.alertT <= 0) {
        b.state = 'unaware'; b.stateT = 0;
        if (selectedBoss.id === 'crow' && b.flyPhase === 'fly') {
          // 見失ったまま空中に残ると攻撃が永久に届かなくなるので、降りてくる
          b.flyPhase = 'landing'; b.landT = 0;
          showMsg('カラスは降りてきた', 1.1);
        } else {
          showMsg(selectedBoss.name + 'は落ち着いた', 1);
        }
      }
    }
  }

  function updateBoss(dt) {
    var p = S.player, b = S.boss;
    b.stateT += dt;
    b.attackCd -= dt * BOSS_SPEED * (catEnraged() ? 1.5 : 1);
    if (b.flyCd > 0) b.flyCd -= dt;
    if (b.enrageT > 0) {
      b.enrageT -= dt;
      if (b.enrageT <= 0) showMsg('ネコの怒りが収まった', 1.2);
    }
    if (b.stuckT > 0) b.stuckT = Math.max(0, b.stuckT - dt * BOSS_SPEED);
    if (b.flash > 0) b.flash -= dt;
    if (b.markT > 0) b.markT -= dt;
    if (b.attack && S.time >= b.attack.hitAt) resolveBossAttack();
    if (selectedBoss.id === 'crow' && b.flyPhase === 'landing') {
      // 着陸は未発見・警戒・発見のどれでも必ず完了させる。
      // 降下中に発見されて止まると、攻撃が届かないまま空中で戦い続けてしまう。
      b.landT = (b.landT || 0) + dt * BOSS_SPEED;
      if (b.landT >= 1) { b.flyPhase = 'ground'; b.flyT = 0; }
      return;
    }
    if (b.seq) { updateSeq(dt); return; }
    if (S.mode !== 'hunt') return;

    // 警戒中でも、体力が半分を切ったカラスは空へ逃げる。
    // 背後からのクリティカルだけで地上のまま倒し切れてしまうのを防ぐ。
    // 混乱中はそのまま暴れさせ、混乱が解けて警戒になった時点で飛び立つ。
    if (selectedBoss.id === 'crow' && b.state === 'alert' && b.flyPhase === 'ground' &&
        b.hp <= b.maxHp / 2 && !b.attack && b.flyCd <= 0) {
      b.flyPhase = 'fly'; b.flyT = 0;
      showMsg('カラスが飛び立った！', 1.3);
      beep(1600, .35, 'sawtooth', .07, 700);
    }

    var d = dist2D(p.pos, b.pos);
    var toPlayer = angleTo(b.pos, p.pos);

    if (b.state === 'confused') {
      if (!b.attack && b.stuckT <= 0) b.facing += dt * selectedBoss.turn * .8;
      if (b.attackCd <= 0 && !b.attack && !b.seq && b.stuckT <= 0) {
        // 居場所は分からないまま、見当違いの方向へ闇雲に攻撃する
        var guess = b.lastKnown.clone().add(new THREE.Vector3((Math.random() - .5) * 9, 0, (Math.random() - .5) * 9));
        clampArena(guess);
        if (selectedBoss.id === 'cat') {
          if (Math.random() < .5) {
            b.facing = Math.random() * Math.PI * 2;
            startBossAttack('swipe', .42, 24, 4.4, guess, '');
            b.attackCd = 1.15;
          } else {
            // 敵が居そうなところへ飛びかかる
            b.facing = angleTo(b.pos, guess);
            startBossAttack('pounce', .68, 34, 3.6, guess, '');
            b.attackCd = 1.9;
          }
        } else if (selectedBoss.id === 'crow') {
          b.facing = Math.random() * Math.PI * 2;
          startSeq(Math.random() < .5 ? 'peck4' : 'talon');
          b.attackCd = 2.4;
        } else {
          b.facing = angleTo(b.pos, guess);
          startBossAttack('bite', .58, 20, 6.8, guess, '');
          b.attackCd = 1.5;
        }
      }
      return;
    }

    if (b.state === 'unaware') {
      if (selectedBoss.id === 'snake' && b.vibration && b.vibrationT > 0) {
        b.facing = turnToward(b.facing, angleTo(b.pos, b.vibration), dt * selectedBoss.turn);
        moveBossToward(b.vibration, 1.55, dt);
      } else if (selectedBoss.id === 'crow') {
        b.facing += Math.sin(S.time * .7 + b.animSeed) * dt * .35;
      } else if (selectedBoss.id === 'cat') {
        b.facing += Math.sin(S.time * .45 + b.animSeed) * dt * .22;
      }
      return;
    }

    if (b.state === 'alert') {
      if (selectedBoss.id === 'crow' && b.flyPhase === 'fly') { updateCrowFlight(dt); return; }
      // 警戒中は居場所を知らない。辺りを歩き回り、止まって見回して捜索する
      if (!b.searchPoint) beginSearchAround(b.lastKnown);
      if (b.searchPhase === 'look') {
        b.searchT -= dt * BOSS_SPEED;
        var scanAngle = (b.scanBase || b.facing) + Math.sin(S.time * 1.6 * BOSS_SPEED + b.animSeed) * .85;
        b.facing = turnToward(b.facing, scanAngle, dt * selectedBoss.turn);
        if (b.searchT <= 0) beginSearchAround(b.lastKnown);
        return;
      }
      var toPoint = angleTo(b.pos, b.searchPoint);
      var wantAngle = b.lookAngle !== undefined ? b.lookAngle : toPoint;
      b.facing = turnToward(b.facing, wantAngle, dt * selectedBoss.turn);
      if (b.lookAngle !== undefined && Math.abs(angleDiff(b.lookAngle, b.facing)) < .12) b.lookAngle = undefined;
      var speed = selectedBoss.id === 'cat' ? 1.7 : selectedBoss.id === 'snake' ? 1.8 : 1.25;
      // 向き直っている間は足が止まる
      if (b.stuckT <= 0 && Math.abs(angleDiff(toPoint, b.facing)) < 1.0) moveBossToward(b.searchPoint, speed, dt);
      if (dist2D(b.pos, b.searchPoint) < .7) {
        b.searchPhase = 'look';
        b.searchT = 1.1 + Math.random() * .9;
        b.scanBase = b.facing;
      }
      return;
    }

    // 発見状態
    b.lastKnown.copy(p.pos);
    var turnSpeed = selectedBoss.turn * (catEnraged() ? 1.5 : 1);
    // 攻撃中は向きを固定する。回り込めば攻撃は空を切る
    if (!b.attack && !b.seq && b.stuckT <= 0) {
      b.facing = turnToward(b.facing, toPlayer, dt * turnSpeed);
    }
    if (b.attack) {
      if (b.attack.type === 'venom') {
        b.facing = turnToward(b.facing, angleTo(b.pos, b.attack.target), dt * selectedBoss.turn);
      }
      if (selectedBoss.id === 'crow' && b.flyPhase === 'fly') updateCrowFlight(dt);
      if (selectedBoss.id === 'crow' && b.attack.type === 'dive') {
        // 風圧とカメラの中心が、降下していく見た目の位置とずれないようにする
        var diveP = clamp((S.time - b.attack.startAt) / (b.attack.hitAt - b.attack.startAt), 0, 1);
        b.pos.lerpVectors(b.attack.from, b.attack.target, diveP);
      }
      return;
    }
    if (b.attackCd > 0) {
      if (selectedBoss.id === 'crow' && b.flyPhase === 'fly') updateCrowFlight(dt);
      else if (selectedBoss.id === 'crow' && b.flyPhase === 'ground' && b.hp <= b.maxHp / 2 && !b.seq && b.flyCd <= 0) {
        // 体力が半分を切ったら、距離に関係なく飛び立つ
        b.flyPhase = 'fly'; b.flyT = 0;
        showMsg('カラスが飛び立った！', 1.3);
        beep(1600, .35, 'sawtooth', .07, 700);
      } else positionBoss(dt, d);
      return;
    }
    if (b.seq) return;
    if (b.stuckT > 0) return;
    // 向いていない方向へは攻撃しない。まず生き物の速度で向き直る
    // ネコの飛びかかりは、しっかりこちらを向いてからでないと出ない
    var attackGate = selectedBoss.id === 'snake' ? 1.2
      : selectedBoss.id === 'cat' ? (b.leapPounce || d >= 11 ? .18 : .45)
      : .75;
    if (Math.abs(angleDiff(toPlayer, b.facing)) > attackGate) return;

    if (selectedBoss.id === 'crow') updateCrow(dt, d);
    else if (selectedBoss.id === 'snake') updateSnake(dt, d);
    else updateCat(dt, d);
  }

  // 攻撃の合間に、戦いやすい距離へ少しだけ位置を調整する。
  // ガッツリ引き下がったりはせず、横へずれながらじわっと寄せる
  function positionBoss(dt, d) {
    var p = S.player, b = S.boss;
    if (b.stuckT > 0) return;
    var desired = selectedBoss.id === 'crow' ? 4.8
      : selectedBoss.id === 'snake' ? 8.2
      : (b.leapPounce ? 10.5 : 5.2);
    if (b.recoilT > 0) {
      // 伸ばした体を引き戻すように、すっと後ろへ下がる
      b.recoilT -= dt;
      var away = new THREE.Vector3().subVectors(b.pos, p.pos); away.y = 0;
      if (away.lengthSq() > .01) {
        away.normalize();
        b.pos.addScaledVector(away, 3.4 * dt);
        clampArena(b.pos);
      }
      return;
    }
    var radial = clamp((d - desired) * .55, -1, 1);
    var toP = new THREE.Vector3().subVectors(p.pos, b.pos); toP.y = 0;
    if (toP.lengthSq() < .01) return;
    toP.normalize();
    var side = new THREE.Vector3(-toP.z, 0, toP.x)
      .multiplyScalar(Math.sin(S.time * .9 + b.animSeed) * .55);
    var move = toP.multiplyScalar(radial).add(side);
    if (move.lengthSq() < .02) return;
    move.normalize();
    b.pos.addScaledVector(move, 1.55 * dt);
    clampArena(b.pos);
  }

  function updateCrow(dt, d) {
    var p = S.player, b = S.boss;
    var enraged = b.hp <= b.maxHp / 2;
    if (enraged && b.flyPhase === 'ground' && b.flyCd <= 0) {
      b.flyPhase = 'fly'; b.flyT = 0;
      showMsg('カラスが飛び立った！', 1.3);
      beep(1600, .35, 'sawtooth', .07, 700);
      return;
    }
    if (b.flyPhase === 'fly') { updateCrowFlight(dt); return; }
    if (d > 5.2) {
      moveBossToward(p.pos, 3.1, dt);
    } else if (Math.random() < .42) {
      // 羽をバタバタさせて少し浮き上がり、足で3連撃
      startSeq('talon');
      b.attackCd = 2.1;
      beep(1500, .3, 'sawtooth', .05, 900);
    } else {
      // 大きく頭を動かして4回突っつく
      startSeq('peck4');
      b.attackCd = 2.6;
    }
  }
  function updateCrowFlight(dt) {
    var p = S.player, b = S.boss;
    b.flyT += dt * BOSS_SPEED;
    var center = b.state === 'discovered' ? p.pos : b.lastKnown;
    var a = S.time * 1.15 * BOSS_SPEED + b.animSeed;
    var target = new THREE.Vector3(center.x + Math.cos(a) * 10, 0, center.z + Math.sin(a) * 10);
    moveBossToward(target, 5.2, dt);
    b.facing = turnToward(b.facing, angleTo(b.pos, center), dt * selectedBoss.turn * 1.2);
    if (b.state === 'discovered' && b.flyT > 2.4 && !b.attack && Math.abs(angleDiff(angleTo(b.pos, p.pos), b.facing)) < .8) {
      startBossAttack('dive', .72, 22, 3.3, p.pos, '');
      b.attackCd = 2.6;
      b.flyPhase = 'dive'; // 着地するまでは飛行中。攻撃は届かず、風圧も続く
      b.flyT = 0;
    }
  }
  function updateSnake(dt, d) {
    var p = S.player, b = S.boss;
    if (d > 10.5) {
      moveBossToward(p.pos, 2.65, dt);
    } else if (d > 7.4 || (d > 6.2 && Math.random() < .4)) {
      // 大きく体を引いて飛びかかる噛みつき。決まれば巻き付き拘束へ
      startBossAttack('lunge', .85, 20, 3.4, p.pos, '');
      b.attackCd = 2.4;
    } else {
      // 長い体を伸ばして、少し遠めから噛みつく
      startBossAttack('bite', .58, 20, 6.8, p.pos, '');
      b.attackCd = 1.7;
    }
  }
  function updateCat(dt, d) {
    var p = S.player, b = S.boss;
    var aimAt = p.pos;
    if (catEnraged()) {
      var perp = new THREE.Vector3(-Math.cos(b.facing), 0, Math.sin(b.facing));
      aimAt = p.pos.clone().addScaledVector(perp, (Math.random() - .5) * 4.6);
      clampArena(aimAt);
    }
    if (b.leapPounce && d >= 7 && d <= 16) {
      // 飛び越えた先で振り向き、飛びかかりの射程から襲いかかる
      b.leapPounce = false;
      startBossAttack('pounce', .68, 34, 3.6, aimAt, '');
      b.attackCd = 2.2;
    } else if (d <= 7 && Math.random() < .28) {
      // カエルを余裕を持って遠めに飛び越え、飛びかかりの射程位置に着地する
      var dir = new THREE.Vector3().subVectors(p.pos, b.pos); dir.y = 0; dir.normalize();
      var target = p.pos.clone().addScaledVector(dir, 10.5);
      clampArena(target);
      startBossAttack('leap', .9, 0, -1, target, '');
      b.attackCd = 1.1;
      b.leapPounce = true;
    } else if (d <= 5.4 && Math.random() < .42) {
      // 体を引いて両手を上げ、3連撃
      b.leapPounce = false;
      if (catEnraged()) b.facing += (Math.random() - .5) * .55;
      startSeq('catCombo');
      b.attackCd = 2.1;
    } else if (d <= 4.9) {
      b.leapPounce = false;
      if (catEnraged()) b.facing += (Math.random() - .5) * .55;
      startBossAttack('swipe', .42, 24, 4.4, aimAt, '');
      b.attackCd = 1.35;
    } else if (d >= 11 && d <= 16) {
      b.leapPounce = false;
      startBossAttack('pounce', .68, 34, 3.6, aimAt, '');
      b.attackCd = 2.2;
    } else {
      // 近距離を好む。届かない距離では攻撃せず、まず詰める
      moveBossToward(p.pos, 4.35, dt);
    }
  }

  function updateCrowWind(dt) {
    var p = S.player, b = S.boss;
    if (b.windCd > 0) b.windCd -= dt * BOSS_SPEED;
    if (selectedBoss.id !== 'crow') return;
    if (b.flyPhase !== 'fly' && b.flyPhase !== 'landing' && b.flyPhase !== 'dive') return;
    if (b.windCd > 0 || p.jumpT >= 0) return;
    var d = dist2D(p.pos, b.pos);
    if (d > 7.5) return;
    // 飛んでいるカラスの周囲の風圧。少し離され、一定時間硬直する
    var away = new THREE.Vector3().subVectors(p.pos, b.pos); away.y = 0;
    if (away.lengthSq() < .01) away.set(Math.sin(b.facing), 0, Math.cos(b.facing));
    away.normalize();
    p.knock.copy(away).multiplyScalar(6.2);
    p.stun = .9;
    p.stealth = false; p.stillT = 0;
    b.windCd = 2.6;
    popText('風圧！', false);
    showMsg('風圧で吹き飛ばされ、硬直した', 1.2);
    beep(240, .35, 'sawtooth', .06, 90);
  }

  function updatePlayer(dt) {
    var p = S.player, inp = S.input;
    p.attackCd -= dt;
    if (p.iframe > 0) p.iframe -= dt;
    if (p.tongueT > 0) p.tongueT -= dt;
    if (p.biteT > 0) p.biteT -= dt;
    if (p.parryT > 0) p.parryT -= dt;
    if (p.croakT > 0) p.croakT -= dt;
    if (p.muddy > 0) p.muddy -= dt;
    if (p.slow > 0) p.slow -= dt;
    if (p.flinch > 0) p.flinch -= dt;
    if (p.stun > 0) {
      p.stun -= dt;
      // 硬直中はステルスが解除される
      p.stealth = false; p.stillT = 0;
    }

    // 長押しで鳴き声
    if (p.stun <= 0 && !p.grapple && inp.down && !inp.croaked && inp.maxDist < 20 && performance.now() - inp.startT > 560) {
      inp.croaked = true;
      croak();
    }

    var inputMag = Math.sqrt(inp.vec.x * inp.vec.x + inp.vec.y * inp.vec.y);
    p.moving = false;
    if (p.jumpT >= 0) {
      p.jumpT += dt;
      var t = clamp(p.jumpT / p.jumpDur, 0, 1);
      p.pos.lerpVectors(p.jumpFrom, p.jumpTo, t);
      if (t >= 1) {
        p.jumpT = -1;
        emitVibration(p.pos, 2);
        beep(150, .1, 'sine', .05, 80);
      }
    } else if (inputMag > .12 && p.stun <= 0 && !p.grapple) {
      var toward = towardBoss();
      var right = new THREE.Vector3(-toward.z, 0, toward.x);
      var move = new THREE.Vector3()
        .addScaledVector(toward, -inp.vec.y)
        .addScaledVector(right, inp.vec.x);
      if (move.lengthSq() > 1) move.normalize();
      var speed = selectedFrog.speed * (p.slow > 0 ? .55 : 1);
      p.pos.addScaledVector(move, speed * dt);
      clampArena(p.pos);
      p.moving = true;
      p.stillT = 0; p.stealth = false;
      S.vibrationEmitT -= dt;
      if (S.vibrationEmitT <= 0) {
        emitVibration(p.pos, 1);
        S.vibrationEmitT = .45;
      }
    } else if (p.stun <= 0) {
      p.stillT += dt;
      if (selectedFrog.id === 'ama' && p.stillT > .35) p.stealth = true;
    }

    if (p.knock.lengthSq() > .01) {
      p.pos.addScaledVector(p.knock, dt);
      clampArena(p.pos);
      p.knock.multiplyScalar(Math.pow(.0015, dt));
    }

    // ボスとのめり込み防止（拘束中は敵の正面に保持される）
    var d = dist2D(p.pos, S.boss.pos);
    if (p.grapple) d = 99;
    // 空中のカラスの真下は通れる。見えない壁で押し出されない
    if (selectedBoss.id === 'crow' && S.boss.flyPhase !== 'ground') d = 99;
    var minD = selectedBoss.radius + .55;
    if (d < minD && d > .001) {
      var away = new THREE.Vector3().subVectors(p.pos, S.boss.pos); away.y = 0; away.normalize();
      p.pos.copy(S.boss.pos).addScaledVector(away, minD);
      clampArena(p.pos);
    }

    // 泥水
    var inMud = false;
    env.userData.mudPuddles.forEach(function (m) {
      var dx = p.pos.x - m.x, dz = p.pos.z - m.z;
      if (dx * dx + dz * dz < m.r * m.r) inMud = true;
    });
    if (inMud && p.jumpT < 0) {
      if (p.muddy <= 0) showMsg('泥水で体温を誤魔化した', 1.1);
      p.muddy = 6;
    }
  }

  function animateEntities(dt) {
    var t = S ? S.time : performance.now() / 1000;
    if (!playerMesh || !bossMesh) {
      if (playerMesh) playerMesh.position.y = Math.abs(Math.sin(t * 2.2)) * .06;
      return;
    }
    if (!S || S.mode !== 'hunt') {
      var slide = selectAnim * 2.6;
      if (selectAnim !== 0) selectAnim *= Math.pow(.0018, dt);
      if (Math.abs(selectAnim) < .01) selectAnim = 0;
      if (S && S.mode === 'frogSelect') {
        playerMesh.rotation.y += dt * .55;
        playerMesh.position.x = -1.85 + slide;
        playerMesh.position.y = Math.abs(Math.sin(t * 2.2)) * .07;
      } else if (S && S.mode === 'bossSelect') {
        bossMesh.rotation.y += dt * .5;
        bossMesh.position.x = -1.85 + slide;
        animateBossModel(t, dt, true);
      } else {
        playerMesh.rotation.y = .85 + Math.sin(t * 1.1) * .14;
        playerMesh.position.y = Math.abs(Math.sin(t * 2.2)) * .06;
        bossMesh.rotation.y = Math.PI - .7 + Math.sin(t * .8) * .1;
        animateBossModel(t, dt, true);
      }
      return;
    }
    var p = S.player, b = S.boss;

    // プレイヤー
    var jumpH = 0;
    if (p.jumpT >= 0) {
      var jt = clamp(p.jumpT / p.jumpDur, 0, 1);
      jumpH = Math.sin(jt * Math.PI) * (selectedFrog.id === 'tono' ? 1.7 : 1.05);
    }
    var bob = p.moving ? Math.abs(Math.sin(t * 11)) * .12 : Math.sin(t * 2.4) * .035;
    playerMesh.position.set(p.pos.x + ((p.stun > 0 || p.grapple) ? Math.sin(t * 55) * .045 : 0), jumpH + bob, p.pos.z);
    playerMesh.rotation.y = angleTo(p.pos, b.pos);
    // 仰け反り。受けた直後に大きく反って、硬直が解ける頃に戻る
    playerMesh.rotation.x = p.flinch > 0 ? -Math.sin(clamp(p.flinch / .55, 0, 1) * Math.PI) * .6 : 0;
    var squash = p.parryT > 0 ? 1.38 : p.biteT > 0 ? 1.12 : 1;
    var baseScale = selectedFrog.id === 'ama' ? .72 : selectedFrog.id === 'tono' ? .92 : selectedFrog.id === 'hiki' ? 1.08 : 1.34;
    playerMesh.scale.set(baseScale * squash, baseScale / Math.sqrt(squash), baseScale * squash);
    playerMesh.traverse(function (o) {
      if (o.isMesh && o.material) {
        if (o.userData.ahBaseTransparent === undefined) o.userData.ahBaseTransparent = o.material.transparent;
        if (!o.userData.ahBaseTransparent) {
          o.material.transparent = p.stealth || p.muddy > 0;
          o.material.opacity = p.stealth ? .38 : p.muddy > 0 ? .82 : 1;
          o.material.needsUpdate = true;
        }
      }
    });
    var throat = playerMesh.userData.throat;
    if (throat) {
      var ts = p.croakT > 0 ? 1.25 : .35;
      throat.scale.set(ts, ts * .75, ts * .8);
    }
    var tongue = playerMesh.userData.tongue, tip = playerMesh.userData.tongueTip;
    if (tongue && tip) {
      var show = p.tongueT > 0;
      tongue.visible = tip.visible = show;
      if (show) {
        var len = Math.max(.4, p.tongueLen / baseScale);
        tongue.scale.set(1, len, 1);
        tongue.rotation.x = Math.PI / 2;
        tongue.position.set(0, .66, .9 + len / 2);
        tip.position.set(0, .66, .9 + len);
      }
    }

    // ボス
    var bossY = 0;
    if (selectedBoss.id === 'crow' && b.seq && b.seq.kind === 'talon') {
      bossY = 1.8 * Math.sin(clamp(b.seq.t / 1.62, 0, 1) * Math.PI);
    }
    if (selectedBoss.id === 'crow' && b.flyPhase === 'fly') bossY = 6.5 + Math.sin(t * 3) * .4;
    if (selectedBoss.id === 'crow' && b.flyPhase === 'landing') bossY = 6.5 * Math.max(0, 1 - (b.landT || 0));
    if (b.attack && b.attack.type === 'dive') {
      var dp = clamp((S.time - b.attack.startAt) / (b.attack.hitAt - b.attack.startAt), 0, 1);
      bossY = 6.5 * (1 - dp);
      bossMesh.position.lerpVectors(b.attack.from, b.attack.target, dp);
      bossMesh.position.y = bossY;
    } else if (b.attack && b.attack.type === 'lunge') {
      var lp2 = clamp((S.time - b.attack.startAt) / (b.attack.hitAt - b.attack.startAt), 0, 1);
      if (lp2 > .72) {
        var sp = (lp2 - .72) / .28;
        bossMesh.position.lerpVectors(b.attack.from, b.attack.target, sp);
        bossMesh.position.y = Math.sin(sp * Math.PI) * .6;
      } else {
        // 大きく体を引く溜め
        bossMesh.position.set(b.pos.x, 0, b.pos.z);
      }
    } else if (b.attack && (b.attack.type === 'pounce' || b.attack.type === 'leap')) {
      var pp = clamp((S.time - b.attack.startAt) / (b.attack.hitAt - b.attack.startAt), 0, 1);
      if (pp > .45) {
        var lp = (pp - .45) / .55;
        bossMesh.position.lerpVectors(b.attack.from, b.attack.target, lp);
        bossMesh.position.y = Math.sin(lp * Math.PI) * (b.attack.type === 'leap' ? 3.8 : 2.6);
        if (lp >= 1) b.pos.copy(b.attack.target);
      } else {
        bossMesh.position.set(b.pos.x, -.18 * pp, b.pos.z);
      }
    } else {
      bossMesh.position.set(b.pos.x, bossY, b.pos.z);
    }
    bossMesh.rotation.y = b.facing;
    // 旋回速度を測って、種ごとの旋回モーションに使う
    var rawTurnVel = dt > 0 ? angleDiff(b.facing, b.prevFacing === undefined ? b.facing : b.prevFacing) / dt : 0;
    b.turnVel = (b.turnVel || 0) * .55 + clamp(rawTurnVel, -5, 5) * .45;
    b.prevFacing = b.facing;
    bossMesh.rotation.x = 0;
    bossMesh.rotation.z = 0;
    if (selectedBoss.id === 'crow' && b.flyPhase === 'ground' && Math.abs(b.turnVel) > .35) {
      // トントンと跳ねながら旋回する
      bossMesh.position.y += Math.abs(Math.sin(t * 15)) * .16;
      bossMesh.rotation.z = clamp(-b.turnVel * .07, -.22, .22);
      bossMesh.rotation.x = Math.sin(t * 15) * .06;
    }
    if (selectedBoss.id === 'cat' && b.attack && (b.attack.type === 'pounce' || b.attack.type === 'leap')) {
      // 飛びかかり中は左右に傾けない。放物線に合わせて前後の傾きだけ
      var arcP = clamp((S.time - b.attack.startAt) / (b.attack.hitAt - b.attack.startAt), 0, 1);
      bossMesh.rotation.z = 0;
      bossMesh.rotation.x = arcP > .45 ? -.32 + ((arcP - .45) / .55) * .62 : .12 * arcP / .45;
    } else if (selectedBoss.id === 'cat' && Math.abs(b.turnVel) > .35) {
      // 前足を軸に、後ろ足の蹴りで体を振る
      bossMesh.position.y += Math.abs(Math.sin(t * 11)) * .07;
      bossMesh.rotation.z = clamp(-b.turnVel * .09, -.3, .3);
      bossMesh.rotation.x = -.05;
    }
    if (b.flash > 0) bossMesh.position.y += Math.sin(t * 70) * .035;
    // 飛行中カラスの風圧範囲を、地面の輪でうっすら見せる
    if (!windRing) {
      windRing = new THREE.Mesh(
        new THREE.TorusGeometry(3.9, .045, 8, 48),
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .35 }));
      windRing.rotation.x = Math.PI / 2;
      scene.add(windRing);
    }
    var windVisible = selectedBoss.id === 'crow' && (b.flyPhase === 'fly' || b.flyPhase === 'landing' || b.flyPhase === 'dive');
    windRing.visible = windVisible;
    if (windVisible) {
      windRing.position.set(b.pos.x, .16, b.pos.z);
      var pulse = 1.9 * (1 + Math.sin(t * 7) * .035);
      windRing.scale.set(pulse, pulse, 1);
      windRing.material.opacity = .24 + Math.abs(Math.sin(t * 7)) * .18;
    }
    // 毒液は目に見える形で飛んでいく。着弾した所にダメージ床ができる
    if (!venomMesh) {
      venomMesh = new THREE.Mesh(
        new THREE.SphereGeometry(.34, 18, 14),
        new THREE.MeshStandardMaterial({ color: 0x7ee83a, transparent: true, opacity: .85, roughness: .2, emissive: 0x2a6600 }));
      venomMesh.castShadow = true;
      scene.add(venomMesh);
    }
    var venomAtk = b.attack && b.attack.type === 'venom' ? b.attack : null;
    if (venomAtk) {
      var vp = clamp((S.time - venomAtk.startAt) / (venomAtk.hitAt - venomAtk.startAt), 0, 1);
      if (vp > .52) {
        var vf = (vp - .52) / .48;
        var vFrom = new THREE.Vector3(
          b.pos.x + Math.sin(b.facing) * 1.1, 2.5, b.pos.z + Math.cos(b.facing) * 1.1);
        venomMesh.visible = true;
        venomMesh.position.lerpVectors(vFrom, venomAtk.target, vf);
        venomMesh.position.y = 2.5 * (1 - vf) + Math.sin(vf * Math.PI) * 1.1 + .15;
        venomMesh.scale.set(1, .75, 1.35);
        venomMesh.rotation.y = angleTo(b.pos, venomAtk.target);
      } else {
        venomMesh.visible = false;
      }
    } else {
      venomMesh.visible = false;
    }
    animateBossModel(t, dt, false);

    // カメラ：常にボス側を向く。操作なし
    var toward = towardBoss();
    var desired = p.pos.clone().addScaledVector(toward, -11.5);
    desired.y = 7.6;
    camera.position.lerp(desired, 1 - Math.pow(.001, dt));
    var look = b.pos.clone(); look.y = (selectedBoss.id === 'cat' ? 1.5 : 1.15) * selectedBoss.scale;
    look.lerp(p.pos, .22);
    camera.lookAt(look);

    // 認識マークを敵の頭の上に置く。混乱中は💫が頭の上を回り続ける
    var confused = b.state === 'confused';
    var enragedMark = catEnraged();
    if (enragedMark || confused || b.markT > 0) {
      var headY = (selectedBoss.id === 'cat' ? 2.75 : selectedBoss.id === 'crow' ? 2.45 : 1.9) * selectedBoss.scale;
      var proj = new THREE.Vector3(bossMesh.position.x, bossMesh.position.y + headY, bossMesh.position.z).project(camera);
      var mark = el('ah-mark');
      mark.style.display = 'block';
      if (enragedMark) {
        if (mark.textContent !== '💢') mark.textContent = '💢';
        mark.style.left = ((proj.x * .5 + .5) * window.innerWidth + Math.sin(S.time * 9) * 5) + 'px';
        mark.style.top = ((-proj.y * .5 + .5) * window.innerHeight) + 'px';
        mark.style.opacity = 1;
        mark.style.fontSize = '42px';
      } else if (confused) {
        if (mark.textContent !== '💫') mark.textContent = '💫';
        mark.style.left = ((proj.x * .5 + .5) * window.innerWidth + Math.sin(S.time * 5.2) * 16) + 'px';
        mark.style.top = ((-proj.y * .5 + .5) * window.innerHeight + Math.cos(S.time * 5.2) * 6) + 'px';
        mark.style.opacity = 1;
        mark.style.fontSize = '40px';
      } else {
        if (mark.textContent !== b.markKind) {
          mark.textContent = b.markKind;
          mark.style.color = b.markKind === '!' ? '#ff3b30' : '#ffd60a';
        }
        mark.style.left = ((proj.x * .5 + .5) * window.innerWidth) + 'px';
        mark.style.top = ((-proj.y * .5 + .5) * window.innerHeight) + 'px';
        mark.style.opacity = clamp(b.markT / .35, 0, 1);
        var pop = 1 + Math.max(0, b.markT - .8) * 2.2;
        mark.style.fontSize = Math.round(44 * pop) + 'px';
      }
    } else {
      el('ah-mark').style.display = 'none';
    }
  }

  function animateBossModel(t, dt, preview) {
    if (!bossMesh) return;
    var u = bossMesh.userData;
    var state = preview ? 'unaware' : S.boss.state;
    if (selectedBoss.id === 'crow' && u.wingL) {
      var flying = !preview && (S.boss.flyPhase === 'fly' || S.boss.flyPhase === 'landing' || S.boss.flyPhase === 'dive');
      var anting = state === 'unaware';
      var turnVel = preview ? 0 : (S.boss.turnVel || 0);
      var hopping = !flying && Math.abs(turnVel) > .35;
      var talonSeq = !preview && S.boss.seq && S.boss.seq.kind === 'talon' ? S.boss.seq : null;
      var flap = flying ? Math.sin(t * 13) * .85 : talonSeq ? Math.sin(t * 26) * .95
        : anting ? .55 + Math.sin(t * 2.2) * .12
        : hopping ? .3 + Math.abs(Math.sin(t * 15)) * .35 : Math.sin(t * 3) * .08;
      u.wingL.rotation.z = .18 + flap + clamp(turnVel * .05, -.18, .18);
      u.wingR.rotation.z = -.18 - flap + clamp(turnVel * .05, -.18, .18);
      if (u.head) {
        u.head.position.y = anting ? 1.25 + Math.abs(Math.sin(t * 5)) * .18
          : hopping ? 1.62 + Math.sin(t * 15) * .07 : 1.62;
        u.head.position.z = .9;
        u.head.rotation.x = 0;
        // 4回突っつき：大きく頭を引いて持ち上げ、地面へ叩きつけるように突く
        var peckSeq = !preview && S.boss.seq && S.boss.seq.kind === 'peck4' ? S.boss.seq : null;
        if (peckSeq) {
          var cycle = ((peckSeq.t - .08) % .42) / .42;
          if (peckSeq.t < .08) cycle = peckSeq.t / .42;
          if (cycle < .55) {
            var pullP = Math.sin(cycle / .55 * Math.PI * .5);
            u.head.position.z = .9 - pullP * .55;
            u.head.position.y = 1.62 + pullP * .5;
            u.head.rotation.x = -.55 * pullP;
          } else {
            var slamP = (cycle - .55) / .45;
            u.head.position.z = .35 + slamP * slamP * 1.25;
            u.head.position.y = 2.12 - slamP * slamP * 1.35;
            u.head.rotation.x = -.55 + slamP * 1.45;
          }
        }
        var peckAtk = !preview && S.boss.attack && S.boss.attack.type === 'peck' ? S.boss.attack : null;
        if (peckAtk) {
          var pp2 = clamp((S.time - peckAtk.startAt) / (peckAtk.hitAt - peckAtk.startAt), 0, 1);
          if (pp2 < .7) {
            var pull = Math.sin(pp2 / .7 * Math.PI * .5);
            u.head.position.z = .9 - pull * .36;
            u.head.position.y = 1.62 + pull * .14;
            u.head.rotation.x = -.3 * pull;
          } else {
            var thrust = (pp2 - .7) / .3;
            u.head.position.z = .54 + thrust * thrust * .85;
            u.head.position.y = 1.76 - thrust * .5;
            u.head.rotation.x = -.3 + thrust * .75;
          }
        }
      }
      if (u.legs) {
        u.legs.forEach(function (leg, li) {
          // 足3連撃：浮き上がった体から左右の脚を交互に蹴り出す
          leg.rotation.x = talonSeq && talonSeq.t > .5
            ? -Math.max(0, Math.sin((talonSeq.t - .5) * 9.24 + li * Math.PI)) * 1.15
            : talonSeq ? Math.sin(t * 26 + li * Math.PI) * .25 : 0;
        });
      }
      if (u.lowerBeak) u.lowerBeak.rotation.x = Math.PI / 2.05 + (state === 'discovered' ? Math.abs(Math.sin(t * 7)) * .22 : 0);
    }
    if (selectedBoss.id === 'snake' && u.segments) {
      var snakeTurn = preview ? 0 : (S.boss.turnVel || 0);
      var biteAtk = !preview && S.boss.attack && (S.boss.attack.type === 'bite' || S.boss.attack.type === 'lunge' || S.boss.attack.type === 'venom') ? S.boss.attack : null;
      var isVenom = biteAtk && biteAtk.type === 'venom';
      var biteP = biteAtk ? clamp((S.time - biteAtk.startAt) / (biteAtk.hitAt - biteAtk.startAt), 0, 1) : 0;
      // 飛びかかる前はS字に上半身を持ち上げ、最後に一気に伸びる。
      // 毒吐きは噛みつきではないので、頭を持ち上げて少しだけ前に出して吐く
      var coil = biteAtk ? Math.sin(Math.min(biteP / (isVenom ? .52 : .72), 1) * Math.PI * .5) : 0;
      var strike = biteAtk && biteP > (isVenom ? .52 : .72)
        ? (biteP - (isVenom ? .52 : .72)) / (isVenom ? .48 : .28) : 0;
      if (isVenom) strike *= .22;
      var waveSpeed = (state === 'discovered' ? 8.5 : state === 'alert' ? 5.2 : 2.2) * BOSS_SPEED;
      var waveAmp = state === 'unaware' ? .34 : .46;
      // 体は頭を軸に回さない。頭の向きから一節ずつ遅れて曲がる曲線として組み立てる。
      // 振り返る時は前半身が先に新しい向きへ曲がり、後半身は元の場所に残ってからついてくる。
      var constrictSeq = !preview && S.boss.seq && S.boss.seq.kind === 'constrict' ? S.boss.seq : null;
      var curveX = 0, curveZ = 0;
      u.segments.forEach(function (seg, i) {
        if (constrictSeq) {
          // カエルの周りに体を巻き付けて締め上げる
          var ca = i * .58 + Math.sin(t * 6) * .05;
          var cr = 1.02 - Math.min(i, 10) * .012;
          seg.position.set(Math.sin(ca) * cr, .22 + (i % 3) * .2 + Math.sin(t * 7 + i) * .03, 1.55 + Math.cos(ca) * cr);
          seg.rotation.y = ca + Math.PI / 2;
          seg.rotation.z = Math.sin(t * 7 + i) * .12;
          return;
        }
        var frac = i / (u.segments.length - 1);
        var phase = t * waveSpeed - i * .62;
        if (i > 0) {
          var bend = clamp(snakeTurn, -3.4, 3.4) * .016 * (i - 1);
          var phi = Math.PI - bend;
          curveX += Math.sin(phi) * .27;
          curveZ += Math.cos(phi) * .27;
        }
        // 蛇行は体の曲線に対して横方向へ波打つ
        var wave = Math.sin(phase) * waveAmp * (.18 + frac * .82);
        var x = curveX + wave * Math.cos(clamp(snakeTurn, -3.4, 3.4) * .016 * i);
        var z = curveZ + wave * Math.sin(clamp(snakeTurn, -3.4, 3.4) * .016 * i) * .35;
        var y = Math.max(.11, .24 - i * .004);
        if (coil > 0 && i < 13) {
          var front = 1 - i / 13;
          // 前半身をS字に持ち上げる
          x += Math.sin(i * .72) * .42 * coil * front;
          y += Math.sin(front * Math.PI * .62) * 1.05 * coil * (1 - strike);
          z += front * 1.7 * strike - front * .28 * coil * (1 - strike);
        }
        seg.position.set(x, y, z);
        seg.rotation.y = -clamp(snakeTurn, -3.4, 3.4) * .016 * i
          + Math.cos(phase) * .5 * (.25 + frac)
          + (coil > 0 && i < 13 ? Math.cos(i * .72) * .45 * coil : 0);
        seg.rotation.z = Math.sin(phase) * .08;
      });
      if (u.head && constrictSeq) {
        u.head.position.set(Math.sin(t * 5) * .12, .95 + Math.sin(t * 6) * .06, 2.15);
        u.head.rotation.x = .35;
        u.head.rotation.y = Math.sin(t * 5) * .2;
      } else if (u.head) {
        var raise = state === 'discovered' ? .34 : state === 'alert' ? .22 : .1;
        if (biteAtk) raise = .35 + coil * 1.15 * (1 - strike) + strike * .25;
        u.head.position.set(
          Math.sin(t * waveSpeed) * .14 + (biteAtk ? Math.sin(0) * .2 * coil : 0),
          raise + Math.sin(t * 2.6) * .045,
          .35 - coil * .38 * (1 - strike) + strike * 2.7);
        u.head.rotation.x = biteAtk ? -.32 * coil * (1 - strike) + .28 * strike : -raise * .32;
        u.head.rotation.y = Math.cos(t * waveSpeed) * .22 + clamp(snakeTurn * .16, -.5, .5);
        u.head.rotation.z = Math.sin(t * waveSpeed) * .06;
      }
      if (u.tongue) u.tongue.visible = Math.sin(t * 3.1) > .25 && !biteAtk;
      if (u.jaw) u.jaw.position.y = isVenom ? .1 - Math.max(0, biteP - .45) * .45 : biteAtk ? .1 - strike * .22 : state === 'discovered' ? .02 : .1;
    }
    if (selectedBoss.id === 'cat' && u.legs) {
      var catTurn = preview ? 0 : (S.boss.turnVel || 0);
      var pivoting = Math.abs(catTurn) > .35;
      var pounceAtk = !preview && S.boss.attack && (S.boss.attack.type === 'pounce' || S.boss.attack.type === 'leap') ? S.boss.attack : null;
      var pounceP = pounceAtk ? clamp((S.time - pounceAtk.startAt) / (pounceAtk.hitAt - pounceAtk.startAt), 0, 1) : 0;
      var crouching = pounceAtk && pounceP < .45;
      var swipeAtk = !preview && S.boss.attack && S.boss.attack.type === 'swipe' ? S.boss.attack : null;
      var comboSeq = !preview && S.boss.seq && S.boss.seq.kind === 'catCombo' ? S.boss.seq : null;
      var grappleSeq = !preview && S.boss.seq && S.boss.seq.kind === 'catGrapple' ? S.boss.seq : null;
      var swipeP = swipeAtk ? clamp((S.time - swipeAtk.startAt) / (swipeAtk.hitAt - swipeAtk.startAt), 0, 1) : 0;
      var gait = (state === 'discovered' ? 10.5 : state === 'alert' ? 6.5 : 2.4) * BOSS_SPEED;
      var stride = state === 'discovered' ? .58 : state === 'alert' ? .42 : .12;
      u.legs.forEach(function (leg, i) {
        if (pivoting && i < 2) {
          leg.rotation.x = Math.sin(t * 11 + i * Math.PI) * .08;
        } else if (pivoting) {
          leg.rotation.x = -.55 + Math.abs(Math.sin(t * 11 + i * Math.PI)) * .75;
        } else if (crouching) {
          // 飛びかかる前は低く構え、後ろ足で地面を掻く
          leg.rotation.x = i < 2 ? .34 : -.5 + Math.sin(t * 16 + i * Math.PI) * .22;
        } else if (pounceAtk && pounceP >= .45) {
          // 空中では前足を前へ伸ばし、後ろ足は蹴ったまま後ろへ流れる
          leg.rotation.x = i < 2 ? -1.05 : .85;
        } else if (comboSeq && i < 2) {
          if (comboSeq.t < .62) {
            // 体を引いて両手を顔の横まで上げる
            var raiseP2 = comboSeq.t / .62;
            leg.rotation.x = -2.3 * (raiseP2 * raiseP2 * (3 - 2 * raiseP2));
          } else {
            // 左右交互に振り下ろす3連撃
            var swingPhase = (comboSeq.t - .62) * 9.24 + i * Math.PI;
            leg.rotation.x = -2.3 + Math.max(0, Math.sin(swingPhase)) * 1.9;
          }
        } else if (grappleSeq && i < 2) {
          // 前足で押さえ込む
          leg.rotation.x = -1.25 + Math.sin(t * 9 + i * Math.PI) * .12;
        } else if (swipeAtk && i === 1) {
          if (swipeP < .7) {
            // 猫パンチの前は、前腕を顔の横辺りまで持ち上げる
            var raiseP = swipeP / .7;
            leg.rotation.x = -2.25 * (raiseP * raiseP * (3 - 2 * raiseP));
          } else {
            // そこから一気に振り下ろす
            var swingP = (swipeP - .7) / .3;
            leg.rotation.x = -2.25 + swingP * swingP * 1.65;
          }
        } else {
          // 対角の脚が一緒に動くネコの歩様
          var phase = (i === 0 || i === 3) ? 0 : Math.PI;
          leg.rotation.x = Math.sin(t * gait + phase) * stride;
        }
        leg.rotation.z = comboSeq && i < 2 ? (i === 0 ? -.4 : .4) * Math.sin(Math.min(comboSeq.t / .62, 1) * Math.PI * .5) : swipeAtk && i === 1 ? .42 * Math.sin(Math.min(swipeP / .7, 1) * Math.PI * .5) : pivoting ? clamp(catTurn * .04, -.14, .14) : 0;
      });
      var bob = Math.abs(Math.sin(t * gait)) * (state === 'discovered' ? .09 : .04);
      var crouchY = crouching ? -.34 : state === 'alert' ? -.13 : 0;
      var breathe = Math.sin(t * 2.1) * .018;
      var pullBack = comboSeq && comboSeq.t < .62 ? -.3 * Math.sin(comboSeq.t / .62 * Math.PI * .5) : 0;
      var enraged = !preview && catEnraged();
      var puff = enraged ? 1.14 : 1;
      if (u.body) {
        u.body.position.set(Math.sin(t * gait) * .045, 1.05 + bob + crouchY, -.15 + pullBack);
        u.body.rotation.z = Math.sin(t * gait) * .045;
        u.body.rotation.x = crouching ? .12 : Math.sin(t * gait * .5) * .025;
        // 毛を逆立てる膨らみは、元の細長い胴体の形に掛ける。置き換えると胴が丸くなる
        u.body.scale.set((.92 + breathe) * puff, (.82 + breathe) * puff, 1.65);
      }
      if (u.chest) {
        u.chest.position.set(Math.sin(t * gait + .6) * .04, 1.08 + bob * .8 + crouchY * .75, .72);
        u.chest.rotation.z = Math.sin(t * gait + .6) * .04;
        var chestPuff = enraged ? 1.16 : 1;
        u.chest.scale.set(.98 * chestPuff, .95 * chestPuff, .95);
      }
      if (u.hips) {
        // 狙いを定める時のお尻フリフリ
        var wiggle = crouching ? Math.sin(t * 17) * .14 : Math.sin(t * gait + Math.PI) * .055;
        u.hips.position.set(wiggle, 1.08 + bob + crouchY, -.95);
        u.hips.rotation.z = wiggle * .55;
        u.hips.rotation.y = wiggle * .7;
      }
      if (u.tailSegs) {
        u.tailSegs.forEach(function (seg, i) {
          var frac = i / (u.tailSegs.length - 1);
          var tailPuff = enraged ? 1.45 : 1;
          seg.scale.set(.88 * tailPuff, .88 * tailPuff, 1.55);
          seg.position.x = Math.sin(t * (enraged ? 11 : state === 'discovered' ? 5.6 : 2.6) - i * .62) * .13 * i * frac
            - clamp(catTurn, -3.2, 3.2) * .05 * i;
          seg.position.y = i * .14 + Math.sin(t * 3.4 - i * .5) * .045 * frac
            + (crouching ? Math.abs(Math.sin(t * 17 - i * .4)) * .06 * frac : 0)
            + (enraged ? frac * 1.25 : 0);
          seg.position.z = -i * .19 + (enraged ? frac * .55 : 0);
        });
      }
      if (u.head) {
        // 押さえ込み中は繰り返し噛みつく。3連撃の溜めでは頭も引く
        var biteThrust = grappleSeq ? Math.max(0, Math.sin(grappleSeq.t * 8.38)) * .38 : 0;
        u.head.position.set(0, 1.72 - bob * .45 + crouchY * .55 - (grappleSeq ? .35 : 0), 1.28 + (crouching ? .08 : 0) + pullBack + biteThrust);
        u.head.rotation.x = grappleSeq ? .45 : crouching ? .18 : Math.sin(t * gait) * .035;
        u.head.rotation.z = state === 'unaware' ? Math.sin(t * 1.8) * .12 : clamp(-catTurn * .05, -.18, .18);
        u.head.rotation.y = clamp(catTurn * .1, -.35, .35)
          + (state === 'alert' ? Math.sin(t * 1.9) * .16 : 0);
      }
      if (u.ears) {
        u.ears.forEach(function (ear) {
          var side = ear.userData.side || 1;
          // 警戒・発見時は耳を立て、音の方向へ向ける
          ear.rotation.z = side * (state === 'unaware' ? -.18 : -.05);
          ear.rotation.x = state === 'discovered' ? -.22 : state === 'alert' ? -.1 + Math.sin(t * 2.3 + side) * .08 : 0;
        });
      }
    }
  }

  function updateHUD() {
    if (!S) return;
    el('ah-bossfill').style.width = (S.boss.hp / S.boss.maxHp * 100) + '%';
    el('ah-playerfill').style.width = (S.player.hp / S.player.maxHp * 100) + '%';
    el('ah-timer').textContent = fmtTime(S.time);
    var stateText = { unaware: '未発見', alert: '警戒', discovered: '発見', confused: '混乱' }[S.boss.state];
    el('ah-state').textContent = stateText + (S.player.stun > 0 ? ' ／ 硬直' : '') + (S.player.stealth ? ' ／ ステルス' : '') + (S.player.muddy > 0 ? ' ／ 泥まみれ' : '');
    var prompt = '';
    if (S.player.grapple) prompt = '連打で振りほどけ！ あと' + (10 - S.player.grapple.taps) + '回';
    else if (S.boss.state === 'unaware') prompt = '気付かれていない。今の攻撃はクリティカル';
    else if (S.boss.state === 'alert') prompt = '警戒中。視界の外から狙え';
    else if (S.boss.state === 'confused') prompt = '混乱中。流れ弾に注意';
    else if (selectedBoss.id === 'cat') prompt = '飛びかかりを躱して死角へ';
    else if (selectedBoss.id === 'snake') prompt = '泥水で熱を誤魔化せる';
    else prompt = '急降下は横ジャンプで躱せ';
    el('ah-prompt').textContent = prompt;
  }

  function finishHunt(won, quit) {
    if (!S || S.mode !== 'hunt') return;
    clearVenomPuddles();
    S.mode = 'result';
    el('ah-mark').style.display = 'none';
    el('ah-touch').classList.add('ah-hidden');
    el('ah-stick').style.display = 'none';
    var score;
    if (won) {
      var timeBonus = Math.max(0, 1200 - Math.floor(S.time) * 4);
      var hpBonus = Math.floor(clamp(S.player.hp / S.player.maxHp, 0, 1) * 600);
      score = Math.floor((selectedBoss.base + timeBonus + hpBonus) * selectedFrog.mult);
    } else {
      score = Math.floor(S.damageDealt * selectedFrog.mult);
    }
    reportScore(score);
    el('ah-result-title').textContent = won ? '討伐完了' : quit ? '狩猟中断' : '力尽きた';
    el('ah-result-score').textContent = 'SCORE ' + score;
    el('ah-result-detail').innerHTML =
      selectedFrog.name + ' vs ' + selectedBoss.name + '<br>' +
      'タイム ' + fmtTime(S.time) + ' ／ 残り体力 ' + Math.ceil(S.player.hp) + '<br>' +
      'クリティカル ' + S.crits + '回' + (selectedFrog.id === 'hiki' ? ' ／ 毒パリィ ' + S.parries + '回' : '');
    el('ah-result').classList.remove('ah-hidden');
    beep(won ? 660 : 220, .5, 'triangle', .12, won ? 1320 : 110);
  }

  function tick() {
    var dt = Math.min(clock.getDelta(), .05);
    if (S && S.mode !== 'hunt') S.time += dt;
    if (S && S.mode === 'hunt') {
      S.time += dt;
      if (S.msgT > 0) {
        S.msgT -= dt;
        if (S.msgT <= 0) el('ah-msg').textContent = '';
      }
      updatePlayer(dt);
      updateDetection(dt);
      updateBoss(dt);
      updateCrowWind(dt);
      updateVenomPuddles(dt);
      updateHUD();
    }
    animateEntities(dt);
    renderer.render(scene, camera);
  }

  window.startGame = function () {
    loadLastSelection();
    buildUI();
    initScene();
    S = { mode: 'title', time: 0 };
    showTitle();
    // 動作確認用（画面には出さない）
    window.__AH_DEBUG__ = {
      state: function () { return S; },
      start: startHunt,
      select: function (frogId, bossId) {
        selectedFrog = FROGS.filter(function (f) { return f.id === frogId; })[0] || selectedFrog;
        selectedBoss = BOSSES.filter(function (b) { return b.id === bossId; })[0] || selectedBoss;
        previewSelection();
      }
    };
  };
})();
