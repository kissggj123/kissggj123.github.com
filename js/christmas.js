/* ============================================================
 * BCOS 圣诞特效 christmas.js v1.5.0 — 车机锁屏圣诞模块
 * ------------------------------------------------------------
 * 功能:
 *  1. 可交互 3D 圣诞树 (纯 Canvas 三维点云模型, 无外部依赖):
 *     自动旋转呈现作锁屏背景 / 拖动旋转 / 双指与滚轮缩放 /
 *     彩灯、彩球、螺旋灯带、树顶星、树下礼物盒
 *  2. 下雪 + 烟花 (自动燃放, 双击屏幕放一发大的)
 *  3. 点屏钢琴: 不管点哪, 都按《铃儿响叮当》旋律顺序出
 *     下一个音并配和弦伴奏 —— 瞎点也是一首完整的歌
 *  4. 🎹 自动演奏 / 🎄 纯享 (内容退场, 树全屏呈现)
 * 开关: 顶栏 🎄 按钮; 12/1–12/26 默认自动开启 (手动关过则
 *       尊重手动选择); URL ?christmas=1 / ?christmas=0 强制。
 * 原则: 画布全部 pointer-events:none, 不拦截解锁滑块、按钮、
 *       弹窗与壁纸操作; 关掉即完全还原原锁屏。
 * ============================================================ */
(function () {
'use strict';
if (typeof window !== 'undefined') {
    if (window.__BCOS_CHRISTMAS__) return;
    window.__BCOS_CHRISTMAS__ = true;
}

/* ---------- 纯逻辑 (可单测) ---------- */
// 《铃儿响叮当》副歌旋律 (MIDI 音高), chord 为该音起的伴奏和弦根音组
var MELODY = (function () {
    var E = 64, G = 67, C = 60, D = 62, F = 65; // E4 G4 C4 D4 F4
    var seq = [
        E, E, E, 0, E, E, E, 0, E, G, C, D, E, 0, 0, 0,
        F, F, F, F, F, E, E, E, E, D, D, E, D, 0, G, 0,
        E, E, E, 0, E, E, E, 0, E, G, C, D, E, 0, 0, 0,
        F, F, F, F, F, E, E, E, G, G, F, D, C, 0, 0, 0
    ];
    var chords = { 0: [48, 52, 55], 16: [53, 57, 60], 24: [48, 52, 55],
                   28: [55, 59, 62], 32: [48, 52, 55], 48: [53, 57, 60],
                   56: [55, 59, 62], 60: [48, 52, 55] };
    return seq.map(function (m, i) { return { midi: m, chord: chords[i] || null }; });
})();
var NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function noteName(midi) { return NOTE_NAMES[midi % 12] + (Math.floor(midi / 12) - 1); }
function midiFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
// 圣诞季: 12/1–12/26
function inSeason(d) { return d.getMonth() === 11 && d.getDate() <= 26; }
// 三维点绕 Y 轴 + X 轴旋转后透视投影; 返回 [sx, sy, scale, z]
function project(p, rotY, tiltX, cx, cy, size) {
    var cyv = Math.cos(rotY), syv = Math.sin(rotY);
    var x = p.x * cyv + p.z * syv;
    var z = -p.x * syv + p.z * cyv;
    var cxt = Math.cos(tiltX), sxt = Math.sin(tiltX);
    var y = p.y * cxt - z * sxt;
    var z2 = p.y * sxt + z * cxt;
    var s = 3.4 / (3.4 + z2);
    return [cx + x * size * s, cy - y * size * s, s, z2];
}
// 自由弹奏: 屏幕横向分 8 个音区 (C D E F G A B C), 点哪区就是想弹哪个音
var ZONE_PC = [0, 2, 4, 5, 7, 9, 11, 0];
function zonePitchClass(x, width) {
    var i = Math.floor(Math.max(0, Math.min(0.999, x / Math.max(1, width))) * 8);
    return ZONE_PC[i];
}
// 在旋律接下来最多跳过 4 个音的范围内找目标音; 找到则中间的音为
// 「缺失音节」待自动补全, 找不到则吸附到下一个音 (永远不会弹错)
function findTarget(fromIdx, pc) {
    var fill = [], i = fromIdx;
    while (i < MELODY.length && fill.length <= 4) {
        if (MELODY[i].midi !== 0) {
            if (MELODY[i].midi % 12 === pc) return { target: i, fill: fill };
            fill.push(i);
        }
        i++;
    }
    // 吸附: 下一个非休止音
    i = fromIdx;
    while (i < MELODY.length && MELODY[i].midi === 0) i++;
    if (i >= MELODY.length) return { target: -1, fill: [] }; // 只剩休止, 曲终
    return { target: i, fill: [] };
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MELODY: MELODY, noteName: noteName, midiFreq: midiFreq,
                       inSeason: inSeason, project: project,
                       zonePitchClass: zonePitchClass, findTarget: findTarget };
    return;
}

/* ---------- 状态 ---------- */
var root = null, bg = null, fx = null, bctx = null, fctx = null;
var btn = null, dock = null, hintEl = null, pureBtn = null, autoBtn = null, offBtn = null, countEl = null, fsBtn = null;
var on = false, pure = false, autoPlay = false;
var W = 0, H = 0, DPR = 1;
var rotY = 0.6, rotVel = 0, tiltX = 0.30, zoom = 1, zoomTarget = 1;
var dragging = false, dragMoved = 0, lastPX = 0, lastPY = 0;
var pointers = new Map(), pinchDist = 0;
var noteIdx = 0, audio = null, master = null, autoTimer = null;
var idleTimer = null, idleToken = 0, userPlayed = false;
var lastNoteX = -999, lastNoteT = 0;
var snow = [], rockets = [], sparks = [], ripples = [], notesFx = [], burstSnow = [];
var ceremony = false, snowBoostUntil = 0, downX = 0, downY = 0, downT = 0;
var nextFirework = 0, raf = 0, lastT = 0, hintTimer = 0;
var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function store(k, v) { try { localStorage.setItem('bcos.christmas.' + k, v); } catch (e) {} }
function read(k) { try { return localStorage.getItem('bcos.christmas.' + k); } catch (e) { return null; } }

/* ---------- 3D 圣诞树模型 (点云) ---------- */
var tree = [];      // {x,y,z,kind,color,size,phase}
var gifts = [];     // {x,z,color,ribbon,s}
var PALETTE = ['#ff5a5a', '#ffd166', '#6ee7ff', '#ff8fd1', '#b8ff9e', '#c9a7ff'];
function buildTree() {
    tree = []; gifts = [];
    var i, t, ang, r, tier;
    // 树冠: 7 层裙边锥体点云, 外密内疏
    for (i = 0; i < 2200; i++) {
        t = Math.pow(Math.random(), 0.8);              // 0 底 → 1 顶
        tier = 0.86 + 0.14 * Math.sin(t * Math.PI * 7); // 分层裙边
        r = (1 - t) * 1.02 * tier * (0.72 + 0.28 * Math.random());
        ang = Math.random() * Math.PI * 2;
        var g = 90 + Math.random() * 90;
        tree.push({ x: Math.cos(ang) * r, y: -1.18 + t * 2.42, z: Math.sin(ang) * r,
                    kind: 'leaf', size: 1.9 + Math.random() * 2.0,
                    color: 'rgb(' + (18 + Math.random() * 26 | 0) + ',' + (g | 0) + ',' + (52 + Math.random() * 40 | 0) + ')',
                    phase: Math.random() * 6.28 });
    }
    // 雪尖: 随机给一部分叶点覆雪
    for (i = 0; i < 260; i++) {
        t = Math.pow(Math.random(), 0.8);
        r = (1 - t) * 1.02 * (0.9 + 0.12 * Math.random());
        ang = Math.random() * Math.PI * 2;
        tree.push({ x: Math.cos(ang) * r, y: -1.14 + t * 2.42, z: Math.sin(ang) * r,
                    kind: 'snowtip', size: 1.1 + Math.random() * 1.4,
                    color: 'rgba(240,248,255,0.9)', phase: Math.random() * 6.28 });
    }
    // 螺旋灯带
    for (i = 0; i < 200; i++) {
        t = i / 200;
        r = (1 - t) * 1.06 + 0.03;
        ang = t * Math.PI * 10;
        tree.push({ x: Math.cos(ang) * r, y: -1.16 + t * 2.4, z: Math.sin(ang) * r,
                    kind: 'light', size: 2.0,
                    color: PALETTE[i % PALETTE.length], phase: i * 0.55 });
    }
    // 彩球
    for (i = 0; i < 150; i++) {
        t = Math.pow(Math.random(), 0.9);
        r = (1 - t) * 1.05 + 0.02;
        ang = Math.random() * Math.PI * 2;
        tree.push({ x: Math.cos(ang) * r, y: -1.16 + t * 2.36, z: Math.sin(ang) * r,
                    kind: 'bauble', size: 2.6 + Math.random() * 2.2,
                    color: PALETTE[(Math.random() * PALETTE.length) | 0],
                    phase: Math.random() * 6.28 });
    }
    // 树干
    for (i = 0; i < 90; i++) {
        ang = Math.random() * Math.PI * 2;
        r = 0.10 * (0.6 + 0.4 * Math.random());
        tree.push({ x: Math.cos(ang) * r, y: -1.52 + Math.random() * 0.38, z: Math.sin(ang) * r,
                    kind: 'trunk', size: 2.0, color: '#6b4630', phase: 0 });
    }
    // 礼物盒 (绕树一圈)
    var giftColors = [['#c92a3a', '#ffd166'], ['#1f6f5b', '#ffe9a8'], ['#274b9f', '#ff8fd1'],
                      ['#7a3fa0', '#ffd166'], ['#d97a1f', '#fff3d6'], ['#0f7d8c', '#ffd166']];
    for (i = 0; i < giftColors.length; i++) {
        ang = i / giftColors.length * Math.PI * 2 + 0.5;
        gifts.push({ x: Math.cos(ang) * 0.80, z: Math.sin(ang) * 0.80,
                     color: giftColors[i][0], ribbon: giftColors[i][1],
                     s: 0.085 + (i % 3) * 0.02 });
    }
}
// 发光精灵 (预渲染, 避免 shadowBlur 拖慢车机)
var glowCache = {};
function glowSprite(color) {
    if (glowCache[color]) return glowCache[color];
    var c = document.createElement('canvas'); c.width = c.height = 48;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 48, 48);
    glowCache[color] = c; return c;
}

/* ---------- 绘制: 背景树 ---------- */
var pureScale = 1;
function treeGeom() {
    var landscape = W >= H;
    return {
        cx: W * (pure ? 0.5 : (landscape ? 0.52 : 0.5)),
        cy: H * 0.50,
        size: Math.min(W, H) * 0.30 * zoom * pureScale
    };
}
function drawStar(x, y, r, rot, alpha) {
    bctx.save(); bctx.translate(x, y); bctx.rotate(rot);
    bctx.globalAlpha = alpha;
    bctx.beginPath();
    for (var i = 0; i < 10; i++) {
        var rad = i % 2 ? r * 0.45 : r;
        var a = -Math.PI / 2 + i * Math.PI / 5;
        if (i === 0) bctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else bctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    bctx.closePath();
    bctx.fillStyle = '#ffd94d'; bctx.fill();
    bctx.restore();
}
function drawTree(now) {
    bctx.clearRect(0, 0, W, H);
    var g = treeGeom();
    // 树下雪地光晕
    var gy = g.cy + 1.52 * g.size;
    var grad = bctx.createRadialGradient(g.cx, gy, 0, g.cx, gy, g.size * 1.7);
    grad.addColorStop(0, 'rgba(190,225,255,0.30)');
    grad.addColorStop(0.55, 'rgba(140,190,240,0.12)');
    grad.addColorStop(1, 'rgba(140,190,240,0)');
    bctx.fillStyle = grad;
    bctx.save(); bctx.translate(g.cx, gy); bctx.scale(1, 0.26); bctx.translate(-g.cx, -gy);
    bctx.beginPath(); bctx.arc(g.cx, gy, g.size * 1.7, 0, 6.29); bctx.fill(); bctx.restore();
    // 暖光晕 (树身)
    grad = bctx.createRadialGradient(g.cx, g.cy, 0, g.cx, g.cy, g.size * 1.9);
    grad.addColorStop(0, 'rgba(255,196,96,0.14)');
    grad.addColorStop(1, 'rgba(255,196,96,0)');
    bctx.fillStyle = grad; bctx.fillRect(g.cx - g.size * 1.9, g.cy - g.size * 1.9, g.size * 3.8, g.size * 3.8);

    // 投影 + 按深度排序 (远 → 近)
    var pts = new Array(tree.length);
    for (var i = 0; i < tree.length; i++) {
        var p = tree[i];
        var pr = project(p, rotY, tiltX, g.cx, g.cy, g.size);
        pts[i] = { p: p, x: pr[0], y: pr[1], s: pr[2], z: pr[3] };
    }
    pts.sort(function (a, b) { return b.z - a.z; });
    for (i = 0; i < pts.length; i++) {
        var q = pts[i], p2 = q.p;
        var depthA = 0.45 + 0.55 * Math.max(0, Math.min(1, (1.1 - q.z) / 2.2));
        if (p2.kind === 'light') {
            var tw = 0.55 + 0.45 * Math.sin(now * 0.004 + p2.phase);
            var lr = p2.size * 4.2 * q.s * tw;
            bctx.globalAlpha = depthA * tw;
            bctx.drawImage(glowSprite(p2.color), q.x - lr, q.y - lr, lr * 2, lr * 2);
        } else if (p2.kind === 'bauble') {
            var br = p2.size * q.s * (0.9 + 0.1 * Math.sin(now * 0.002 + p2.phase));
            bctx.globalAlpha = depthA;
            bctx.drawImage(glowSprite(p2.color), q.x - br * 1.9, q.y - br * 1.9, br * 3.8, br * 3.8);
            bctx.beginPath(); bctx.arc(q.x, q.y, br, 0, 6.29);
            bctx.fillStyle = p2.color; bctx.fill();
            bctx.beginPath(); bctx.arc(q.x - br * 0.35, q.y - br * 0.35, br * 0.32, 0, 6.29);
            bctx.fillStyle = 'rgba(255,255,255,0.85)'; bctx.fill();
        } else {
            bctx.globalAlpha = depthA * (p2.kind === 'snowtip' ? 0.85 : 0.96);
            bctx.beginPath();
            bctx.arc(q.x, q.y, Math.max(0.6, p2.size * q.s), 0, 6.29);
            bctx.fillStyle = p2.color; bctx.fill();
        }
    }
    bctx.globalAlpha = 1;
    // 礼物盒 (按深度画, 近的盖远的)
    var gs = gifts.map(function (gf) {
        var pr = project({ x: gf.x, y: -1.52, z: gf.z }, rotY, tiltX, g.cx, g.cy, g.size);
        return { gf: gf, x: pr[0], y: pr[1], s: pr[2], z: pr[3] };
    }).sort(function (a, b) { return b.z - a.z; });
    gs.forEach(function (q) {
        var w = q.gf.s * 2 * g.size * q.s, h = w * 0.72;
        var x = q.x - w / 2, y = q.y - h;
        bctx.globalAlpha = 0.55 + 0.45 * Math.max(0, Math.min(1, (1.1 - q.z) / 2.2));
        bctx.fillStyle = q.gf.color;
        bctx.beginPath();
        if (bctx.roundRect) bctx.roundRect(x, y, w, h, 3); else bctx.rect(x, y, w, h);
        bctx.fill();
        bctx.fillStyle = q.gf.ribbon;
        bctx.fillRect(q.x - w * 0.07, y, w * 0.14, h);
        bctx.fillRect(x, y + h * 0.32, w, h * 0.16);
        bctx.beginPath(); bctx.arc(q.x - w * 0.13, y - h * 0.06, w * 0.11, 0, 6.29);
        bctx.arc(q.x + w * 0.13, y - h * 0.06, w * 0.11, 0, 6.29); bctx.fill();
    });
    bctx.globalAlpha = 1;
    // 树顶星
    var top = project({ x: 0, y: 1.42, z: 0 }, rotY, tiltX, g.cx, g.cy, g.size);
    var pulse = 0.85 + 0.15 * Math.sin(now * 0.003);
    var sr = g.size * 0.16 * pulse;
    bctx.globalAlpha = 0.9;
    bctx.drawImage(glowSprite('#ffd94d'), top[0] - sr * 2.2, top[1] - sr * 2.2, sr * 4.4, sr * 4.4);
    bctx.globalAlpha = 1;
    drawStar(top[0], top[1], sr, Math.sin(now * 0.0012) * 0.18, 1);
}

/* ---------- 前景: 雪 / 烟花 / 音符 ---------- */
function buildSnow() {
    var n = reduced ? 40 : Math.round(Math.min(220, Math.max(90, W * H / 9000)));
    snow = [];
    for (var i = 0; i < n; i++) snow.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 0.8 + Math.random() * 2.4, v: 0.25 + Math.random() * 0.85,
        sway: Math.random() * 6.28, swayV: 0.4 + Math.random() * 0.9,
        a: 0.35 + Math.random() * 0.6
    });
}
function launchFirework(x, big) {
    rockets.push({
        x: x != null ? x : W * (0.15 + Math.random() * 0.7),
        y: H + 6, vy: -(H * (0.011 + Math.random() * 0.004)) * (big ? 1.12 : 1),
        targetY: H * (0.16 + Math.random() * 0.3),
        color: PALETTE[(Math.random() * PALETTE.length) | 0], big: !!big
    });
}
function explode(rk) {
    var n = rk.big ? 150 : 85;
    var ring = Math.random() < 0.3;
    for (var i = 0; i < n; i++) {
        var a = ring ? (i / n) * Math.PI * 2 : Math.random() * Math.PI * 2;
        var sp = (ring ? 0.92 + Math.random() * 0.12 : Math.pow(Math.random(), 0.5)) *
                 (rk.big ? 5.4 : 3.9);
        sparks.push({
            x: rk.x, y: rk.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            life: 1, decay: 0.008 + Math.random() * 0.01,
            color: Math.random() < 0.72 ? rk.color : PALETTE[(Math.random() * PALETTE.length) | 0],
            r: 1.2 + Math.random() * 1.8
        });
    }
}
function drawFx(now, dt) {
    fctx.clearRect(0, 0, W, H);
    var i, s;
    // 雪 (倒计时特效期间暴雪: 更快更大更亮)
    var boost = now < snowBoostUntil;
    fctx.fillStyle = '#ffffff';
    for (i = 0; i < snow.length; i++) {
        s = snow[i];
        s.y += s.v * dt * 0.06 * (boost ? 2.6 : 1); s.sway += s.swayV * dt * 0.001 * (boost ? 2 : 1);
        s.x += Math.sin(s.sway) * 0.35;
        if (s.y > H + 4) { s.y = -4; s.x = Math.random() * W; }
        if (s.x > W + 4) s.x = -4; if (s.x < -4) s.x = W + 4;
        fctx.globalAlpha = boost ? Math.min(1, s.a + 0.35) : s.a;
        fctx.beginPath(); fctx.arc(s.x, s.y, s.r * (boost ? 1.7 : 1), 0, 6.29); fctx.fill();
    }
    // 倒计时爆发雪花
    for (i = burstSnow.length - 1; i >= 0; i--) {
        s = burstSnow[i];
        s.y += s.v * dt * 0.06; s.x += Math.sin(s.sway += 0.02) * 0.8;
        if (s.y > H + 6) { burstSnow.splice(i, 1); continue; }
        fctx.globalAlpha = s.a;
        fctx.beginPath(); fctx.arc(s.x, s.y, s.r, 0, 6.29); fctx.fill();
    }
    fctx.globalAlpha = 1;
    // 烟花火箭
    for (i = rockets.length - 1; i >= 0; i--) {
        var rk = rockets[i];
        rk.y += rk.vy * dt * 0.06; rk.vy += 0.028 * dt * 0.06;
        fctx.globalAlpha = 0.9;
        fctx.drawImage(glowSprite(rk.color), rk.x - 9, rk.y - 9, 18, 18);
        fctx.globalAlpha = 1;
        if (rk.y <= rk.targetY || rk.vy >= -0.6) { explode(rk); rockets.splice(i, 1); }
    }
    // 烟花粒子
    for (i = sparks.length - 1; i >= 0; i--) {
        s = sparks[i];
        s.x += s.vx * dt * 0.06; s.y += s.vy * dt * 0.06;
        s.vy += 0.045 * dt * 0.06; s.vx *= 0.99; s.vy *= 0.995;
        s.life -= s.decay * dt * 0.06;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        fctx.globalAlpha = Math.max(0, s.life);
        fctx.fillStyle = s.color;
        fctx.beginPath(); fctx.arc(s.x, s.y, s.r * s.life + 0.4, 0, 6.29); fctx.fill();
    }
    fctx.globalAlpha = 1;
    // 点击涟漪
    for (i = ripples.length - 1; i >= 0; i--) {
        var rp = ripples[i];
        rp.r += dt * 0.22; rp.a -= dt * 0.0016;
        if (rp.a <= 0) { ripples.splice(i, 1); continue; }
        fctx.globalAlpha = rp.a;
        fctx.strokeStyle = rp.color; fctx.lineWidth = 2;
        fctx.beginPath(); fctx.arc(rp.x, rp.y, rp.r, 0, 6.29); fctx.stroke();
    }
    fctx.globalAlpha = 1;
    // 漂浮音符
    for (i = notesFx.length - 1; i >= 0; i--) {
        var nf = notesFx[i];
        nf.y -= dt * 0.045; nf.x += Math.sin(now * 0.004 + nf.phase) * 0.5;
        nf.a -= dt * 0.00055;
        if (nf.a <= 0) { notesFx.splice(i, 1); continue; }
        fctx.globalAlpha = Math.max(0, nf.a);
        fctx.fillStyle = '#ffe9a8';
        fctx.font = '700 ' + nf.size + 'px sans-serif';
        fctx.textAlign = 'center';
        fctx.fillText(nf.text, nf.x, nf.y);
    }
    fctx.globalAlpha = 1;
}

/* ---------- 钢琴 (WebAudio 合成, 无音频文件) ---------- */
function ensureAudio() {
    if (audio) { if (audio.state === 'suspended') audio.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    audio = new AC();
    master = audio.createGain(); master.gain.value = 0.9;
    var comp = audio.createDynamicsCompressor();
    master.connect(comp); comp.connect(audio.destination);
    // 简单回声混响: 延迟 + 反馈 + 低通
    var delay = audio.createDelay(1); delay.delayTime.value = 0.19;
    var fb = audio.createGain(); fb.gain.value = 0.32;
    var wet = audio.createGain(); wet.gain.value = 0.16;
    var lp = audio.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    master.connect(delay); delay.connect(lp); lp.connect(fb); fb.connect(delay);
    lp.connect(wet); wet.connect(comp);
    return true;
}
function pianoNote(midi, velocity, when) {
    if (!ensureAudio()) return;
    var t = when || audio.currentTime;
    var f = midiFreq(midi);
    var out = audio.createGain();
    var filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800 + velocity * 3200;
    out.connect(filter); filter.connect(master);
    // 钢琴式衰减包络
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(velocity, t + 0.006);
    out.gain.exponentialRampToValueAtTime(velocity * 0.32, t + 0.35);
    out.gain.exponentialRampToValueAtTime(0.0008, t + 2.1);
    [[1, 1, 'triangle'], [2, 0.42, 'sine'], [3, 0.16, 'sine'], [4.01, 0.06, 'sine']]
    .forEach(function (h) {
        var o = audio.createOscillator();
        o.type = h[2]; o.frequency.value = f * h[0];
        var og = audio.createGain(); og.gain.value = h[1];
        o.connect(og); og.connect(out);
        o.start(t); o.stop(t + 2.2);
    });
}
// 弹旋律第 idx 步 (含和弦/涟漪/音符字), velScale 控制强弱
function playStep(idx, x, y, velScale) {
    var item = MELODY[idx];
    if (!item || item.midi === 0) return;
    var vel = (0.5 + 0.4 * (1 - Math.max(0, Math.min(1, y / Math.max(1, H))))) * (velScale || 1);
    pianoNote(item.midi + 12, vel);              // 旋律高八度, 清亮
    if (item.chord) item.chord.forEach(function (m, i) {
        pianoNote(m, 0.20 * (velScale || 1), audio ? audio.currentTime + i * 0.045 : 0);
    });
    ripples.push({ x: x, y: y, r: 6, a: 0.85, color: '#ffd166' });
    notesFx.push({ x: x, y: y - 14, a: 1, size: 20 + Math.random() * 10,
                   text: '♪ ' + noteName(item.midi + 12), phase: Math.random() * 6.28 });
    rotVel += 0.012;
}
function songDone() {
    noteIdx = 0;
    showHint('🎉 一首《铃儿响叮当》弹完啦, 再点从头来');
    launchFirework(W * 0.3, true); launchFirework(W * 0.7, true);
    setTimeout(function () { if (on) launchFirework(W * 0.5, true); }, 450);
}
// 停顿自动补全: 弹到一半停下 3.2 秒, 自动把这一句 (16 步) 剩余音补完,
// 停在句界等用户接着点下一句; 用户一出手立即接管
function armIdleFill() {
    clearTimeout(idleTimer);
    if (!userPlayed || autoPlay) return;
    idleTimer = setTimeout(function () {
        if (!on || autoPlay || noteIdx === 0 || noteIdx % 16 === 0) return;
        var token = ++idleToken;
        var phraseEnd = Math.min(MELODY.length, Math.ceil((noteIdx + 1) / 16) * 16);
        showHint('🎹 自动补全这一句…');
        var step = function () {
            if (!on || token !== idleToken) return;
            while (noteIdx < phraseEnd && MELODY[noteIdx].midi === 0) noteIdx++;
            if (noteIdx >= phraseEnd) {
                if (noteIdx >= MELODY.length) songDone();
                else showHint('🎹 这一句补全啦 · 点屏幕继续下一句');
                return;
            }
            var g = treeGeom();
            playStep(noteIdx, g.cx + (Math.random() - 0.5) * g.size,
                     g.cy + (Math.random() - 0.5) * g.size, 0.62);
            noteIdx++;
            idleTimer = setTimeout(step, 380);
        };
        step();
    }, 3200);
}
// 自由弹奏: 点的位置决定想弹的音 (横向 8 音区), 跳过的音节自动用
// 小琶音补上再落到目标音; 点的音不在附近则吸附到下一个音, 永不弹错
function playNext(x, y, fromAuto) {
    idleToken++;                       // 用户/自动出手, 取消停顿补句 (已排的补音不取消, 连点不丢音)
    clearTimeout(idleTimer);
    if (!fromAuto) userPlayed = true;
    lastNoteX = x; lastNoteT = performance.now();
    var pc = fromAuto
        ? (function () { var i = noteIdx; while (i < MELODY.length && MELODY[i].midi === 0) i++;
                         return i < MELODY.length ? MELODY[i].midi % 12 : 0; })()
        : zonePitchClass(x, W);
    var found = findTarget(noteIdx, pc);
    var fill = found.fill, target = found.target;
    if (target < 0) { songDone(); return; }
    fill.forEach(function (idx, i) {
        setTimeout(function () { if (on) playStep(idx, x, y, 0.45); }, i * 90);
    });
    var delay = fill.length * 90;
    if (delay === 0) playStep(target, x, y, 1);
    else setTimeout(function () { if (on) playStep(target, x, y, 1); }, delay);
    noteIdx = target + 1;
    var restOnly = true;
    for (var ri = noteIdx; ri < MELODY.length; ri++) if (MELODY[ri].midi !== 0) restOnly = false;
    if (noteIdx >= MELODY.length || restOnly) {
        setTimeout(function () { if (on) songDone(); }, delay + 60);
    } else {
        showHint(fill.length
            ? '🎹 缺失的 ' + fill.length + ' 个音已自动补上 · ' + noteIdx + '/' + MELODY.length
            : '🎹《铃儿响叮当》' + noteIdx + '/' + MELODY.length + ' · 随便点/划, 缺音自动补');
        armIdleFill();
    }
}
function setAutoPlay(v) {
    autoPlay = v;
    if (autoBtn) {
        autoBtn.classList.toggle('xmas-chip-on', v);
        autoBtn.textContent = v ? '⏸ 停止演奏' : '🎹 自动演奏';
    }
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (v) {
        ensureAudio();
        var step = function () {
            if (!on || !autoPlay) return;
            var g = treeGeom();
            playNext(g.cx + (Math.random() - 0.5) * g.size * 1.4,
                     g.cy + (Math.random() - 0.5) * g.size * 1.6, true);
        };
        step();
        autoTimer = setInterval(step, 430);
    }
}

/* ---------- 提示 ---------- */
/* ---------- 点击圣诞树: 倒计时 → 特效下雪 ---------- */
function christmasCountdownText() {
    var now = new Date();
    var target = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
    if (now > new Date(now.getFullYear(), 11, 26, 0, 0, 0)) {
        target = new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
    }
    var diff = target - now;
    if (diff <= 0) return '🎅 今天就是圣诞节!';
    var d = Math.floor(diff / 86400000);
    var h = Math.floor(diff % 86400000 / 3600000);
    var m = Math.floor(diff % 3600000 / 60000);
    var s = Math.floor(diff % 60000 / 1000);
    return '🎄 距离圣诞还有 ' + d + ' 天 ' + h + ' 时 ' + m + ' 分 ' + s + ' 秒';
}
function showCount(main, sub) {
    if (!countEl) return;
    countEl.innerHTML = '<div class="xmas-count-main"></div><div class="xmas-count-sub"></div>';
    countEl.firstChild.textContent = main;
    countEl.lastChild.textContent = sub || '';
    countEl.classList.remove('show');
    void countEl.offsetWidth; // 重启动画
    countEl.classList.add('show');
}
function startCeremony() {
    if (!on || ceremony) return;
    ceremony = true;
    ensureAudio();
    var steps = [3, 2, 1];
    steps.forEach(function (n, i) {
        setTimeout(function () {
            if (!on) { ceremony = false; return; }
            showCount(String(n), christmasCountdownText());
            if (audio) pianoNote(60 + i * 4, 0.55, audio.currentTime);
            rotVel += 0.02;
        }, i * 750);
    });
    setTimeout(function () {
        ceremony = false;
        if (!on) return;
        showCount('🎄 圣诞快乐!', christmasCountdownText());
        showHint('🎆 ' + christmasCountdownText());
        // 特效: 烟花齐放 + 暴雪 9 秒 + 刮奏
        [0.18, 0.38, 0.5, 0.62, 0.82].forEach(function (fx, i) {
            setTimeout(function () { if (on) launchFirework(W * fx, true); }, i * 220);
        });
        snowBoostUntil = performance.now() + 9000;
        burstSnow = [];
        for (var i = 0; i < (reduced ? 60 : 260); i++) burstSnow.push({
            x: Math.random() * W, y: -Math.random() * H * 0.7,
            r: 1.2 + Math.random() * 3.2, v: 1.2 + Math.random() * 2.2,
            sway: Math.random() * 6.28, a: 0.5 + Math.random() * 0.5
        });
        if (ensureAudio()) [72, 76, 79, 84, 88, 91, 96].forEach(function (m, i) {
            pianoNote(m, 0.45, audio.currentTime + i * 0.08);
        });
        setTimeout(function () { if (countEl) countEl.classList.remove('show'); }, 3400);
    }, steps.length * 750);
}
function showHint(text) {
    if (!hintEl) return;
    hintEl.textContent = text;
    hintEl.style.opacity = '1';
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { if (hintEl) hintEl.style.opacity = '0.75'; }, 2600);
}

/* ---------- 主循环 ---------- */
function resize() {
    if (!root) return;
    var r = root.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    DPR = Math.min(1.5, window.devicePixelRatio || 1);
    [bg, fx].forEach(function (c) {
        c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
    });
    bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildSnow();
}
function frame(now) {
    if (!on) return;
    raf = requestAnimationFrame(frame);
    var dt = Math.min(50, now - (lastT || now)); lastT = now;
    if (!dragging) {
        rotY += (reduced ? 0.0012 : 0.0032) + rotVel;
        rotVel *= 0.94;
    }
    zoom += (zoomTarget - zoom) * 0.08;
    pureScale += ((pure ? 1.12 : 1) - pureScale) * 0.06;
    if (!reduced && now > nextFirework) {
        launchFirework(null, Math.random() < 0.25);
        nextFirework = now + 3800 + Math.random() * 4200;
    }
    drawTree(now);
    drawFx(now, dt);
}

/* ---------- 开关 ---------- */
function setOn(v, save) {
    on = v;
    root.classList.toggle('car-xmas-on', v);
    if (btn) {
        btn.classList.toggle('car-xmas-active', v);
        btn.setAttribute('aria-pressed', v ? 'true' : 'false');
        btn.title = v ? '关闭圣诞特效' : '开启圣诞特效: 3D 圣诞树 / 下雪 / 烟花 / 点屏钢琴';
    }
    if (save) store('on', v ? '1' : '0');
    if (v) {
        setPure(read('pure') !== '0', false);
        resize();
        nextFirework = performance.now() + 900;
        lastT = 0;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
        showHint(pure ? '🎄 圣诞模式 · 元素已隐藏, 右下角随时切回'
                      : '🎄 拖动转树 · 点屏幕弹钢琴 · 双击放烟花');
    } else {
        cancelAnimationFrame(raf);
        idleToken++; clearTimeout(idleTimer);
        setAutoPlay(false);
        setPure(false);
        rockets = []; sparks = []; ripples = []; notesFx = [];
        if (bctx) bctx.clearRect(0, 0, W, H);
        if (fctx) fctx.clearRect(0, 0, W, H);
    }
}
var fullLoaded = false;
// 圣诞只加载模式切回锁屏: 动态补加载车机模块/样式 (不刷新页面)
function ensureFullLoad() {
    if (!window.__BCOS_CHRISTMAS_ONLY__ || fullLoaded) return Promise.resolve();
    fullLoaded = true;
    showHint('👁 正在加载锁屏元素…');
    return BCOS.loader.bootFromRegistry().then(function () {
        document.documentElement.classList.remove('bcos-christmas-only');
        window.__BCOS_CHRISTMAS_ONLY__ = false;
        try { document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true })); } catch (e) {}
        showHint('👁 锁屏元素已回来 · 圣诞树作背景');
    }).catch(function (e) {
        fullLoaded = false;
        console.error('[Christmas] 补加载锁屏失败:', e);
        showHint('⚠️ 锁屏元素加载失败, 检查网络后再点一次');
        setPure(true, false);
    });
}
/* ---------- 全屏 ---------- */
function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function syncFsBtn() {
    if (fsBtn) fsBtn.textContent = isFullscreen() ? '⛶ 退出全屏' : '⛶ 全屏';
}
function toggleFullscreen() {
    if (isFullscreen()) {
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        return;
    }
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) {
        showHint('⚠️ 此浏览器不支持全屏, 可添加到主屏幕后全屏打开');
        return;
    }
    var r = req.call(el);
    if (r && r.catch) r.catch(function () {
        showHint('⚠️ 全屏被浏览器拒绝, 再点一次试试');
    });
}
function setPure(v, save) {
    pure = v;
    root.classList.toggle('car-xmas-pure', v);
    if (save !== false) store('pure', v ? '1' : '0');
    if (pureBtn) {
        pureBtn.classList.toggle('xmas-chip-on', v);
        pureBtn.textContent = v ? '👁 显示锁屏元素' : '🎄 隐藏元素 · 纯享';
    }
    if (save !== false) showHint(v ? '🎄 元素已隐藏 · 只剩圣诞树, 随时切回'
                                   : '👁 锁屏元素已回来 · 圣诞树作背景');
}

/* ---------- 交互 ---------- */
var EXCLUDE = 'button, a, input, select, textarea, label, .clickable, ' +
              '.car-modal-overlay, .car-slider-track, .car-wp-fit-popover, #car-xmas-dock';
function excluded(e) {
    return !!(e.target && e.target.closest && e.target.closest(EXCLUDE));
}
function modalOpen() { return !!root.querySelector('.car-modal-overlay.active'); }
function localXY(e) {
    var r = root.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function bind() {
    root.addEventListener('pointerdown', function (e) {
        if (!on || excluded(e) || modalOpen()) return;
        var p = localXY(e);
        pointers.set(e.pointerId, p);
        if (pointers.size === 2) {
            var ps = Array.from(pointers.values());
            pinchDist = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
            dragging = false;
            return;
        }
        dragging = true; dragMoved = 0;
        lastPX = p.x; lastPY = p.y; rotVel = 0;
        downX = p.x; downY = p.y; downT = performance.now();
        playNext(p.x, p.y);
    });
    root.addEventListener('pointermove', function (e) {
        if (!on || !pointers.has(e.pointerId)) return;
        var p = localXY(e);
        pointers.set(e.pointerId, p);
        if (pointers.size === 2) {
            var ps = Array.from(pointers.values());
            var d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
            if (pinchDist > 0) {
                zoomTarget = Math.max(0.6, Math.min(1.8, zoomTarget * d / pinchDist));
            }
            pinchDist = d;
            return;
        }
        if (!dragging) return;
        var dx = p.x - lastPX, dy = p.y - lastPY;
        lastPX = p.x; lastPY = p.y;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        rotY += dx * 0.009;
        rotVel = dx * 0.0009;
        tiltX = Math.max(0.04, Math.min(0.78, tiltX + dy * 0.003));
        // 划屏幕刮奏: 横向划过一个音区就出一个音 (缺音同样自动补)
        if (Math.abs(p.x - lastNoteX) > Math.max(56, W / 14) &&
            performance.now() - lastNoteT > 150) {
            playNext(p.x, p.y);
        }
    });
    function endPointer(e) {
        // 点击圣诞树 (没拖动、短按、落在树身椭圆内) -> 倒计时特效
        if (on && e.type === 'pointerup' && dragMoved < 10 &&
            performance.now() - downT < 500 && !excluded(e) && !modalOpen()) {
            var g = treeGeom();
            var ex = (downX - g.cx) / (g.size * 0.85);
            var ey = (downY - g.cy) / (g.size * 1.45);
            if (ex * ex + ey * ey < 1) startCeremony();
        }
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinchDist = 0;
        if (pointers.size === 0) dragging = false;
    }
    root.addEventListener('pointerup', endPointer);
    root.addEventListener('pointercancel', endPointer);
    root.addEventListener('dblclick', function (e) {
        if (!on || excluded(e) || modalOpen()) return;
        var p = localXY(e);
        launchFirework(p.x, true);
        if (ensureAudio()) [72, 76, 79, 84].forEach(function (m, i) {
            pianoNote(m, 0.42, audio.currentTime + i * 0.07);
        });
        showHint('🎆 圣诞快乐!');
    });
    root.addEventListener('wheel', function (e) {
        if (!on || modalOpen() || excluded(e)) return;
        e.preventDefault();
        zoomTarget = Math.max(0.6, Math.min(1.8, zoomTarget * (e.deltaY < 0 ? 1.08 : 0.93)));
    }, { passive: false });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && pure) setPure(false);
    });
    window.addEventListener('resize', function () { if (on) resize(); });
    window.addEventListener('orientationchange', function () {
        setTimeout(function () { if (on) resize(); }, 250);
    });
}

/* ---------- 初始化 ---------- */
function init() {
    root = document.getElementById('car-root') ||
           document.getElementById('bcos-car-lockscreen');
    if (!root || document.getElementById('car-xmas-bg')) return;
    buildTree();
    bg = document.createElement('canvas'); bg.id = 'car-xmas-bg';
    bg.setAttribute('aria-hidden', 'true');
    fx = document.createElement('canvas'); fx.id = 'car-xmas-fx';
    fx.setAttribute('aria-hidden', 'true');
    var overlay = root.querySelector('.car-wallpaper-overlay');
    if (overlay && overlay.parentNode === root) {
        root.insertBefore(bg, overlay.nextSibling);
    } else root.insertBefore(bg, root.firstChild);
    root.appendChild(fx);
    bctx = bg.getContext('2d'); fctx = fx.getContext('2d');

    // 顶栏开关
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'car-xmas-btn';
    btn.className = 'car-badge clickable car-top-btn';
    btn.innerHTML = '<span class="badge-icon">🎄</span> <span>圣诞</span>';
    btn.addEventListener('click', function () { setOn(!on, true); });
    var right = root.querySelector('.car-top-status-right');
    if (right) right.insertBefore(btn, right.firstChild);
    else {
        btn.style.cssText = 'position:absolute;top:12px;right:12px;z-index:7;';
        root.appendChild(btn);
    }

    // 底部控制小卡
    dock = document.createElement('div'); dock.id = 'car-xmas-dock';
    hintEl = document.createElement('div'); hintEl.id = 'car-xmas-hint';
    hintEl.textContent = '🎄 点圣诞树倒计时特效 · 拖动转树 · 点屏幕弹钢琴';
    pureBtn = document.createElement('button');
    pureBtn.type = 'button'; pureBtn.className = 'xmas-chip';
    pureBtn.textContent = '🎄 隐藏元素 · 纯享';
    pureBtn.addEventListener('click', function () {
        setPure(!pure);
        if (!pure) ensureFullLoad();
    });
    autoBtn = document.createElement('button');
    autoBtn.type = 'button'; autoBtn.className = 'xmas-chip';
    autoBtn.textContent = '🎹 自动演奏';
    autoBtn.addEventListener('click', function () { setAutoPlay(!autoPlay); });
    fsBtn = document.createElement('button');
    fsBtn.type = 'button'; fsBtn.className = 'xmas-chip';
    fsBtn.textContent = '⛶ 全屏';
    fsBtn.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', syncFsBtn);
    document.addEventListener('webkitfullscreenchange', syncFsBtn);
    offBtn = document.createElement('button');
    offBtn.type = 'button'; offBtn.className = 'xmas-chip';
    offBtn.textContent = '✕ 关闭圣诞';
    offBtn.addEventListener('click', function () {
        setOn(false, true);
        ensureFullLoad();
    });
    countEl = document.createElement('div'); countEl.id = 'car-xmas-count';
    root.appendChild(countEl);
    dock.appendChild(hintEl); dock.appendChild(autoBtn);
    dock.appendChild(pureBtn); dock.appendChild(fsBtn); dock.appendChild(offBtn);
    root.appendChild(dock);

    bind();
    // 初始开关: URL 参数 > 手动选择 > 圣诞季自动开启
    var q = new URLSearchParams(location.search).get('christmas');
    var saved = read('on');
    var start = q === '1' ? true : q === '0' ? false :
                saved === '1' ? true : saved === '0' ? false :
                inSeason(new Date());
    setOn(start, false);
    if (window.BCOS && BCOS.module && BCOS.module.register) {
        try {
            BCOS.module.register('christmas', {
                version: '1.5.0', desc: '车机锁屏圣诞特效: 3D 圣诞树/下雪/烟花/自由弹奏钢琴(缺音自动补全), 默认隐藏全部元素可随时切换',
                api: { toggle: function () { setOn(!on, true); },
                       setOn: function (v) { setOn(!!v, true); },
                       isOn: function () { return on; } }
            });
        } catch (e) {}
    }
    console.log('[Christmas] 🎄 圣诞模块就绪, 当前', on ? '开启' : '关闭');
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else init();
})();
