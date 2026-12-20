/* ============================================================
 * BCOS 圣诞特效 christmas.js v3.4.1 — 车机锁屏圣诞模块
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
// 多首圣诞歌: [midi, 步数] 对, 展开为步进序列 (延音步 midi=-1, 休止 0)
function buildSong(pairs, chordList) {
    var seq = [];
    pairs.forEach(function (pr) {
        seq.push(pr[0]);
        for (var i = 1; i < pr[1]; i++) seq.push(pr[0] > 0 ? -1 : 0);
    });
    while (seq.length % 16 !== 0) seq.push(0);
    var chords = {};
    chordList.forEach(function (c, i) { chords[i * 16] = c; });
    return seq.map(function (m, i) { return { midi: m, chord: chords[i] || null }; });
}
var CH_C = [48, 52, 55], CH_F = [53, 57, 60], CH_G = [55, 59, 62], CH_AM = [57, 60, 64];
var SONGS = [
    { name: '铃儿响叮当', stepMs: 430, steps: buildSong(
        [[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1],[62,1],[64,4],
         [65,1],[65,1],[65,1],[65,1],[65,1],[64,1],[64,1],[64,1],[64,1],[62,1],[62,1],[64,1],[62,2],[67,2],
         [64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1],[62,1],[64,4],
         [65,1],[65,1],[65,1],[65,1],[65,1],[64,1],[64,1],[64,1],[67,1],[67,1],[65,1],[62,1],[60,4]],
        [CH_C, CH_F, CH_C, CH_F]) },
    { name: '我们祝你圣诞快乐', stepMs: 400, steps: buildSong(
        [[67,1],[72,1],[72,1],[74,1],[72,1],[71,1],[69,1],[69,1],
         [74,1],[74,1],[76,1],[74,1],[72,1],[71,1],[67,1],[67,1],
         [76,1],[76,1],[77,1],[76,1],[74,1],[72,1],[69,1],[71,1],
         [72,3],[0,1],[72,1],[72,1],[74,1],[72,1],[71,1],[69,1],
         [69,1],[74,1],[74,1],[76,1],[74,1],[72,1],[71,1],[67,1],
         [67,1],[72,1],[72,1],[74,1],[72,1],[71,1],[69,1],[71,1],[72,4]],
        [CH_C, CH_G, CH_F, CH_C, CH_G, CH_C]) },
    { name: '平安夜', stepMs: 560, steps: buildSong(
        [[67,2],[69,1],[67,3],[64,3],[67,2],[69,1],[67,3],[64,3],
         [74,3],[74,3],[71,6],[72,3],[72,3],[67,6],
         [69,3],[69,3],[72,2],[71,1],[69,2],[67,1],[69,2],[67,1],[64,3],
         [69,3],[69,3],[72,2],[71,1],[69,2],[67,1],[69,2],[67,1],[64,3],
         [74,3],[74,3],[77,2],[74,1],[71,2],[72,1],[76,3],
         [72,2],[67,1],[64,2],[67,1],[65,2],[62,1],[60,6]],
        [CH_C, CH_C, CH_G, CH_C, CH_F, CH_C]) },
    { name: '装点大厅', stepMs: 380, steps: buildSong(
        [[72,1],[71,1],[69,1],[67,1],[65,1],[67,1],[69,1],[65,1],
         [67,1],[69,1],[71,1],[67,1],[69,1],[71,1],[72,2],
         [72,1],[71,1],[69,1],[67,1],[65,1],[67,1],[69,1],[65,1],
         [67,1],[69,1],[71,1],[67,1],[69,1],[67,1],[65,2],
         [67,1],[67,1],[69,1],[67,1],[65,1],[64,1],[65,1],[62,1],
         [64,1],[65,1],[67,1],[65,1],[64,1],[65,1],[67,2],
         [72,1],[71,1],[69,1],[67,1],[65,1],[67,1],[69,1],[65,1],
         [67,1],[69,1],[71,1],[67,1],[69,1],[67,1],[65,2]],
        [CH_F, CH_C, CH_F, CH_C, CH_C, CH_G, CH_F, CH_F]) },
    { name: '圣诞树', stepMs: 480, steps: buildSong(
        [[60,1],[65,2],[65,1],[67,1],[69,2],[69,1],[71,1],[69,1],[67,1],[64,2],
         [64,1],[69,2],[69,1],[71,1],[72,2],[72,1],[74,1],[72,1],[71,1],[69,2],
         [69,1],[65,2],[65,1],[67,1],[69,2],[69,1],[71,1],[69,1],[67,1],[64,2],
         [64,1],[60,1],[65,2],[65,1],[67,1],[69,2],[69,1],[71,1],[69,1],[67,1],[64,2],
         [64,1],[60,1],[65,2],[65,1],[67,1],[69,2],[69,1],[71,1],[69,1],[67,1],[65,3]],
        [CH_F, CH_F, CH_F, CH_C, CH_F]) }
];
var songIdx = 0;
var MELODY = SONGS[0].steps;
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
        if (MELODY[i].midi > 0) {
            if (MELODY[i].midi % 12 === pc) return { target: i, fill: fill };
            fill.push(i);
        }
        i++;
    }
    // 吸附: 下一个非休止音
    i = fromIdx;
    while (i < MELODY.length && MELODY[i].midi <= 0) i++;
    if (i >= MELODY.length) return { target: -1, fill: [] }; // 只剩休止, 曲终
    return { target: i, fill: [] };
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MELODY: MELODY, SONGS: SONGS, noteName: noteName, midiFreq: midiFreq,
                       inSeason: inSeason, project: project,
                       zonePitchClass: zonePitchClass, findTarget: findTarget };
    return;
}

/* ---------- 状态 ---------- */
var root = null, bg = null, fx = null, bctx = null, fctx = null;
var btn = null, dock = null, hintEl = null, pureBtn = null, autoBtn = null, offBtn = null, countEl = null, fsBtn = null, songBtn = null, instBtn = null, songMenu = null, drumBtn = null;
var sceneCanvas = null, stars = [];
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
function pine(c, x, y, h, color) {
    c.fillStyle = color;
    for (var i = 0; i < 3; i++) {
        var w = h * (0.42 - i * 0.09), yy = y - h * i * 0.28;
        c.beginPath();
        c.moveTo(x, yy - h * 0.52); c.lineTo(x - w / 2, yy); c.lineTo(x + w / 2, yy);
        c.closePath(); c.fill();
    }
    c.fillRect(x - h * 0.03, y, h * 0.06, h * 0.1);
}
function buildScene() {
    sceneCanvas = document.createElement('canvas');
    sceneCanvas.width = Math.round(W * DPR); sceneCanvas.height = Math.round(H * DPR);
    var c = sceneCanvas.getContext('2d');
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    var horizon = H * 0.84, i, x, y;
    // 夜空渐变
    var sky = c.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#04061a'); sky.addColorStop(0.45, '#0a1233');
    sky.addColorStop(0.8, '#17305e'); sky.addColorStop(1, '#274b7a');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    // 月亮 + 光晕
    var mx = W * 0.12, my = H * 0.14, mr = Math.min(W, H) * 0.045;
    var mg = c.createRadialGradient(mx, my, 0, mx, my, mr * 6);
    mg.addColorStop(0, 'rgba(255,244,200,0.5)'); mg.addColorStop(1, 'rgba(255,244,200,0)');
    c.fillStyle = mg; c.fillRect(mx - mr * 6, my - mr * 6, mr * 12, mr * 12);
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(mx, my, mr, 0, 6.29); c.fill();
    c.fillStyle = 'rgba(220,205,160,0.5)';
    c.beginPath(); c.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.18, 0, 6.29); c.fill();
    c.beginPath(); c.arc(mx + mr * 0.35, my + mr * 0.3, mr * 0.13, 0, 6.29); c.fill();
    // 星星 (动态闪烁用坐标)
    stars = [];
    for (i = 0; i < (reduced ? 60 : 190); i++) stars.push({
        x: Math.random() * W, y: Math.random() * horizon * 0.85,
        r: 0.6 + Math.random() * 1.5, phase: Math.random() * 6.28,
        sp: 0.5 + Math.random() * 1.6
    });
}
// 3D 世界: 松树环绕、木屋、雪地闪点, 全部三维投影
var worldPines = [], groundSparkles = [];
(function buildWorld() {
    var i, a, r;
    for (i = 0; i < 64; i++) {
        a = (i / 64) * Math.PI * 2 + Math.sin(i * 37.7) * 0.08;
        r = 2.5 + (i % 5) * 0.55 + Math.abs(Math.sin(i * 12.3)) * 0.5;
        worldPines.push({ x: Math.cos(a) * r, z: Math.sin(a) * r,
                          h: 0.55 + Math.abs(Math.sin(i * 9.1)) * 0.75 });
    }
    for (i = 0; i < 320; i++) {
        a = Math.random() * Math.PI * 2; r = Math.sqrt(Math.random()) * 5.2;
        groundSparkles.push({ x: Math.cos(a) * r, z: Math.sin(a) * r,
                              phase: Math.random() * 6.28 });
    }
})();
function projW(x, y, z, g) { return project({ x: x, y: y, z: z }, rotY, tiltX, g.cx, g.cy, g.size); }
function drawScene3D(now) {
    var g = treeGeom();
    // 雪山剪影 (随旋转视差横移)
    var horizon = H * 0.84, off = ((rotY * 90) % W + W) % W;
    [[0.34, '#16294d', 1.7], [0.22, '#1d3560', 4.2]].forEach(function (layer) {
        bctx.fillStyle = layer[1];
        bctx.beginPath(); bctx.moveTo(-W, horizon);
        for (var x = -W; x <= W * 2; x += W / 24) {
            var xx = x - off;
            var y = horizon - H * layer[0] * (0.35 + 0.65 * Math.abs(
                Math.sin(xx * 0.011 + layer[2]) * Math.cos(xx * 0.004 + layer[2] * 2)));
            bctx.lineTo(xx, y);
        }
        bctx.lineTo(W * 2, horizon); bctx.closePath(); bctx.fill();
    });
    // 雪地平面 (透视四边形)
    var corners = [[-7, -1.58, -2.2], [7, -1.58, -2.2], [7, -1.58, 6], [-7, -1.58, 6]]
        .map(function (c) { return projW(c[0], c[1], c[2], g); });
    var gg = bctx.createLinearGradient(0, horizon, 0, H);
    gg.addColorStop(0, '#b9d6f2'); gg.addColorStop(1, '#7fa8d4');
    bctx.fillStyle = gg;
    bctx.beginPath();
    corners.forEach(function (c, i) { if (i === 0) bctx.moveTo(c[0], c[1]); else bctx.lineTo(c[0], c[1]); });
    bctx.closePath(); bctx.fill();
    // 雪地闪点
    bctx.fillStyle = '#ffffff';
    groundSparkles.forEach(function (sp) {
        var pr = projW(sp.x, -1.57, sp.z, g);
        if (pr[1] < horizon - 6 || pr[1] > H + 4) return;
        bctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(now * 0.002 + sp.phase));
        bctx.beginPath(); bctx.arc(pr[0], pr[1], Math.max(0.6, 1.6 * pr[2]), 0, 6.29); bctx.fill();
    });
    bctx.globalAlpha = 1;
    // 松林 + 木屋按深度排序 (远先画)
    var items = worldPines.map(function (t) {
        var pr = projW(t.x, -1.58, t.z, g);
        return { kind: 'pine', t: t, pr: pr };
    });
    var cabinPr = projW(-2.55, -1.58, 2.1, g);
    items.push({ kind: 'cabin', pr: cabinPr });
    items.sort(function (a, b) { return b.pr[3] - a.pr[3]; });
    items.forEach(function (it) {
        if (it.pr[1] < -40 || it.pr[1] > H + 60) return;
        if (it.kind === 'pine') {
            var hPx = it.t.h * g.size * it.pr[2];
            var shade = Math.max(0.35, Math.min(1, (1.6 - it.pr[3]) / 3));
            pine(bctx, it.pr[0], it.pr[1], hPx,
                 'rgb(' + Math.round(14 * shade + 8) + ',' + Math.round(52 * shade + 16) + ',' +
                 Math.round(44 * shade + 20) + ')');
            // 树尖雪
            bctx.fillStyle = 'rgba(240,248,255,0.8)';
            bctx.beginPath();
            bctx.arc(it.pr[0], it.pr[1] - hPx * 0.8, Math.max(1, hPx * 0.045), 0, 6.29);
            bctx.fill();
        } else {
            drawCabin3D(g);
        }
    });
}
function drawCabin3D(g) {
    // 木屋盒体: 前/侧面 + 屋顶棱, 暖窗
    var x0 = -3.0, x1 = -2.1, y0 = -1.58, y1 = -1.02, z0 = 1.75, z1 = 2.45;
    function P(x, y, z) { return projW(x, y, z, g); }
    function poly(pts, fill) {
        bctx.fillStyle = fill; bctx.beginPath();
        pts.forEach(function (pt, i) { if (i === 0) bctx.moveTo(pt[0], pt[1]); else bctx.lineTo(pt[0], pt[1]); });
        bctx.closePath(); bctx.fill();
    }
    poly([P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0)], '#3c2718'); // 侧面
    poly([P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)], '#54371f'); // 正面
    var ridgeY = y1 + 0.34, midX = (x0 + x1) / 2;
    poly([P(x0 - 0.08, y1, z0 - 0.06), P(midX, ridgeY, z0 - 0.06), P(midX, ridgeY, z1 + 0.06), P(x0 - 0.08, y1, z1 + 0.06)], '#2e1d12');
    poly([P(x1 + 0.08, y1, z0 - 0.06), P(midX, ridgeY, z0 - 0.06), P(midX, ridgeY, z1 + 0.06), P(x1 + 0.08, y1, z1 + 0.06)], '#402818');
    // 屋顶积雪线
    bctx.strokeStyle = 'rgba(240,248,255,0.95)';
    bctx.lineWidth = Math.max(2, g.size * 0.012); bctx.lineCap = 'round';
    [[P(x0 - 0.08, y1, z0 - 0.06), P(midX, ridgeY, z0 - 0.06)],
     [P(midX, ridgeY, z0 - 0.06), P(x1 + 0.08, y1, z0 - 0.06)],
     [P(midX, ridgeY, z0 - 0.06), P(midX, ridgeY, z1 + 0.06)]].forEach(function (ln) {
        bctx.beginPath(); bctx.moveTo(ln[0][0], ln[0][1]); bctx.lineTo(ln[1][0], ln[1][1]); bctx.stroke();
    });
    // 暖窗
    [[-2.82, -2.62], [-2.45, -2.25]].forEach(function (wx) {
        var w = [P(wx[0], -1.38, z0 - 0.01), P(wx[1], -1.38, z0 - 0.01),
                 P(wx[1], -1.16, z0 - 0.01), P(wx[0], -1.16, z0 - 0.01)];
        bctx.save();
        bctx.shadowColor = '#ffb703'; bctx.shadowBlur = 16;
        poly(w, '#ffd166');
        bctx.restore();
    });
}
function drawScene(now) {
    if (!sceneCanvas) buildScene();
    bctx.drawImage(sceneCanvas, 0, 0, W, H);
    // 极光缎带
    if (!reduced) {
        for (var b = 0; b < 3; b++) {
            var grad = bctx.createLinearGradient(0, H * 0.02, 0, H * 0.42);
            var hue = ['rgba(64,255,170,', 'rgba(96,200,255,', 'rgba(190,120,255,'][b];
            grad.addColorStop(0, hue + '0)');
            grad.addColorStop(0.5, hue + (0.13 - b * 0.03) + ')');
            grad.addColorStop(1, hue + '0)');
            bctx.fillStyle = grad;
            bctx.beginPath();
            for (var x = 0; x <= W; x += 24) {
                var y = H * (0.10 + b * 0.07) +
                    Math.sin(x * 0.004 + now * 0.00022 + b * 1.9) * H * 0.045 +
                    Math.sin(x * 0.011 - now * 0.00013) * H * 0.02;
                if (x === 0) bctx.moveTo(x, y); else bctx.lineTo(x, y);
            }
            for (x = W; x >= 0; x -= 24) {
                var y2 = H * (0.30 + b * 0.07) +
                    Math.sin(x * 0.004 + now * 0.00022 + b * 1.9) * H * 0.045;
                bctx.lineTo(x, y2);
            }
            bctx.closePath(); bctx.fill();
        }
    }
    // 星星闪烁
    bctx.fillStyle = '#ffffff';
    for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        bctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(now * 0.001 * st.sp + st.phase));
        bctx.beginPath(); bctx.arc(st.x, st.y, st.r, 0, 6.29); bctx.fill();
    }
    bctx.globalAlpha = 1;
    drawScene3D(now);
}


/* ============================================================
 * Three.js Minecraft 体素风格圣诞场景
 * 像素纹理程序生成 (16x16 + NearestFilter), 引擎本地打包
 * 失败/无 WebGL 时自动回退 Canvas 2D
 * ============================================================ */
var T3 = null;
function mcTexture(colors, pattern) {
    var c = document.createElement('canvas'); c.width = c.height = 16;
    var g = c.getContext('2d');
    for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) {
        var col;
        if (pattern === 'planks') col = colors[(y % 4 === 3) ? 2 : ((x * 7 + y * 13) % 5 === 0 ? 1 : 0)];
        else if (pattern === 'log') col = colors[(x % 4 === 0) ? 2 : ((x * 5 + y * 11) % 6 === 0 ? 1 : 0)];
        else if (pattern === 'leaves') col = colors[(x * 31 + y * 17) % colors.length];
        else col = colors[((x * 13 + y * 29) % 7 === 0) ? 1 % colors.length : 0];
        g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
}
function mcMat(colors, pattern, opts) {
    var m = new THREE.MeshLambertMaterial({ map: mcTexture(colors, pattern) });
    if (opts) for (var k in opts) m[k] = opts[k];
    return m;
}
function initThree() {
    if (T3 || !window.THREE || !bg) return !!T3;
    try {
        var renderer = new THREE.WebGLRenderer({ canvas: bg, antialias: false, alpha: true });
        renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.outputEncoding = THREE.sRGBEncoding;
        var scene = new THREE.Scene();
        scene.background = new THREE.Color(0x0b1026);
        scene.fog = new THREE.Fog(0x0b1026, 24, 52);
        var camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.1, 140);
        var world = new THREE.Group(); scene.add(world);

        scene.add(new THREE.AmbientLight(0xaabbdd, 0.72));
        var moonLight = new THREE.DirectionalLight(0xcfe0ff, 0.65);
        moonLight.position.set(-9, 14, 7);
        moonLight.castShadow = true;
        moonLight.shadow.mapSize.set(1024, 1024);
        moonLight.shadow.camera.left = -13; moonLight.shadow.camera.right = 13;
        moonLight.shadow.camera.top = 13; moonLight.shadow.camera.bottom = -13;
        scene.add(moonLight);
        var warm = new THREE.PointLight(0xffb45e, 1.5, 17);
        warm.position.set(0, 2.4, 3); world.add(warm);

        var MAT = {
            snow: mcMat(['#eef4fc', '#dbe8f6']),
            dirt: mcMat(['#7a5230', '#654326']),
            grassSnow: mcMat(['#e8f1fa', '#cfe0f2']),
            leaves: mcMat(['#1d6b35', '#175c2c', '#268544', '#124d24'], 'leaves'),
            leavesDark: mcMat(['#14522a', '#0f4422', '#1b6334'], 'leaves'),
            log: mcMat(['#6b4a2a', '#5a3d22', '#4a3018'], 'log'),
            planks: mcMat(['#a97c4c', '#97703f', '#7d5c33'], 'planks'),
            stone: mcMat(['#7d8590', '#6b7280']),
            roof: mcMat(['#8a3b2e', '#773226']),
            gold: mcMat(['#f7c948', '#e8b32e'], null, { emissive: new THREE.Color(0x9a6a00) }),
            glow: new THREE.MeshBasicMaterial({ color: 0xffc46b }),
            white: mcMat(['#f6f9fd', '#e2ecf7'])
        };
        var boxGeo = new THREE.BoxGeometry(1, 1, 1);
        function box(x, y, z, sx, sy, sz, mat, parent) {
            var m = new THREE.Mesh(boxGeo, mat);
            m.position.set(x, y, z); m.scale.set(sx, sy, sz);
            m.castShadow = true; m.receiveShadow = true;
            (parent || world).add(m);
            return m;
        }

        // 方月亮 + 方星星
        var moon = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2),
            new THREE.MeshBasicMaterial({ color: 0xf2ecc8, fog: false }));
        moon.position.set(-19, 14.5, -34); scene.add(moon);
        var moonSpot = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8),
            new THREE.MeshBasicMaterial({ color: 0xd8d2ac, fog: false }));
        moonSpot.position.set(-19.9, 15.2, -33.9); scene.add(moonSpot);
        (function () {
            var n = 600, pos = new Float32Array(n * 3);
            for (var i = 0; i < n; i++) {
                var th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 0.95);
                pos[i * 3] = 52 * Math.sin(ph) * Math.cos(th);
                pos[i * 3 + 1] = 52 * Math.cos(ph) + 2;
                pos[i * 3 + 2] = 52 * Math.sin(ph) * Math.sin(th);
            }
            var g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            scene.add(new THREE.Points(g, new THREE.PointsMaterial({
                color: 0xeaf2ff, size: 0.22, fog: false, transparent: true, opacity: 0.95 })));
        })();

        // 极光方块带
        var auroras = [];
        [[0x40ffaa, 11.5, 0.15], [0x60c8ff, 13, 0.11], [0xbe78ff, 14.5, 0.09]].forEach(function (cfg, bi) {
            var grp = new THREE.Group();
            for (var i = 0; i < 26; i++) {
                var seg = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.6),
                    new THREE.MeshBasicMaterial({ color: cfg[0], transparent: true,
                        opacity: cfg[2], side: THREE.DoubleSide, depthWrite: false,
                        fog: false, blending: THREE.AdditiveBlending }));
                seg.position.set(-38 + i * 3, Math.sin(i * 0.55 + bi * 2) * 1.3, 0);
                grp.add(seg);
            }
            grp.position.set(0, cfg[1], -38 - bi * 3);
            scene.add(grp); auroras.push(grp);
        });

        // 地面: 雪顶方块大地 + 泥土边
        box(0, -3.15, 0, 38, 1.1, 38, MAT.dirt);
        box(0, -2.62, 0, 38, 0.28, 38, MAT.snow);
        for (var gi = 0; gi < 90; gi++) {
            var ga = Math.random() * Math.PI * 2, gr = 3.4 + Math.random() * 14;
            var gx = Math.round(Math.cos(ga) * gr), gz = Math.round(Math.sin(ga) * gr);
            if (Math.abs(gx) < 3 && gz > 2) continue;
            box(gx, -2.38, gz, 1, 0.22, 1, Math.random() < 0.8 ? MAT.snow : MAT.dirt);
        }
        // 木板小路
        for (var pi2 = 0; pi2 < 7; pi2++) box(0, -2.44, 3.2 + pi2 * 1.02, 1.7, 0.14, 1, MAT.planks);

        // 阶梯雪山
        for (var mi = 0; mi < 8; mi++) {
            var ma = mi / 8 * Math.PI * 2 + 0.5;
            var mx = Math.cos(ma) * 26, mz = Math.sin(ma) * 26;
            for (var lvl = 0; lvl < 6; lvl++) {
                var w = 11 - lvl * 1.7;
                box(mx, -2.4 + lvl * 1.05, mz, w, 1.1, w, lvl >= 4 ? MAT.snow : MAT.stone);
            }
        }

        // MC 松树 (阶梯方块层)
        function pine(x, z, h) {
            box(x, -2.1, z, 0.45, 1.1, 0.45, MAT.log);
            var layers = Math.max(3, Math.round(h));
            for (var i = 0; i < layers; i++) {
                var w = Math.max(0.7, 2.3 - i * 0.42) * (h / 4);
                box(x, -1.45 + i * 0.62, z, w, 0.62, w, i % 2 ? MAT.leavesDark : MAT.leaves);
                if (i === layers - 1) box(x, -1.45 + i * 0.62 + 0.4, z, w * 0.8, 0.18, w * 0.8, MAT.snow);
            }
        }
        for (var fi = 0; fi < 42; fi++) {
            var fa = fi / 42 * Math.PI * 2 + Math.sin(fi * 7.3) * 0.07;
            var fr = 11 + (fi % 4) * 2.1;
            pine(Math.cos(fa) * fr, Math.sin(fa) * fr, 3.2 + (fi % 5) * 0.75);
        }
        pine(-7.5, 5.5, 4.6); pine(7.8, 5.2, 4.2); pine(-8.6, -3.5, 5); pine(8.8, -3.2, 4.8);

        // 木板小屋 + 原木角 + 阶梯屋顶 + 烟囱
        (function () {
            var cabin = new THREE.Group();
            box(0, 0.85, 0, 3.4, 1.7, 2.8, MAT.planks, cabin);
            [[-1.7, -1.4], [1.7, -1.4], [-1.7, 1.4], [1.7, 1.4]].forEach(function (c) {
                box(c[0], 0.95, c[1], 0.42, 1.95, 0.42, MAT.log, cabin);
            });
            for (var r = 0; r < 3; r++) {
                box(0, 1.95 + r * 0.42, 0, 4.1 - r * 0.9, 0.4, 3.5 - r * 0.8,
                    r === 2 ? MAT.snow : MAT.roof, cabin);
            }
            box(-1.0, 0.95, 1.42, 0.75, 0.75, 0.08, MAT.glow, cabin);
            box(1.0, 0.95, 1.42, 0.75, 0.75, 0.08, MAT.glow, cabin);
            box(0, 0.68, 1.42, 0.72, 1.36, 0.1, MAT.log, cabin);
            box(1.15, 2.6, -0.5, 0.5, 1.15, 0.5, MAT.stone, cabin);
            cabin.position.set(-6.2, -2.5, 3.2);
            cabin.rotation.y = 0.62;
            world.add(cabin);
        })();

        // 圣诞树: 体素阶梯层
        var tree = new THREE.Group(); world.add(tree);
        box(0, -2.05, 0, 0.7, 1.15, 0.7, MAT.log, tree);
        var ornamentCols = [0xe63946, 0xffd166, 0x4cc9f0, 0xf72585, 0x80ed99, 0xff9e5e];
        for (var lvl2 = 0; lvl2 < 11; lvl2++) {
            var rad = Math.max(0, Math.round(3.1 - lvl2 * 0.31));
            var y = -1.55 + lvl2 * 0.52;
            for (var dx = -rad; dx <= rad; dx++) for (var dz = -rad; dz <= rad; dz++) {
                if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad && rad > 0 &&
                    Math.random() < 0.72) continue;
                if (Math.abs(dx) === rad && Math.abs(dz) === rad && Math.random() < 0.45) continue;
                var cube = box(dx * 0.62, y, dz * 0.62, 0.6, 0.52, 0.6,
                    (dx + dz + lvl2) % 3 === 0 ? MAT.leavesDark : MAT.leaves, tree);
                if (Math.random() < 0.16)
                    box(dx * 0.62, y + 0.31, dz * 0.62, 0.58, 0.12, 0.58, MAT.snow, tree);
                if (Math.max(Math.abs(dx), Math.abs(dz)) === rad && Math.random() < 0.13) {
                    var oc = ornamentCols[(dx * 7 + dz * 13 + lvl2) % ornamentCols.length < 0 ?
                        0 : (dx * 7 + dz * 13 + lvl2) % ornamentCols.length];
                    box(dx * 0.62, y, dz * 0.62 + (dz === rad ? 0.38 : dz === -rad ? -0.38 : 0),
                        0.24, 0.24, 0.24,
                        new THREE.MeshLambertMaterial({ color: oc,
                            emissive: new THREE.Color(oc).multiplyScalar(0.45) }), tree);
                }
            }
        }
        // 螺旋灯串方块
        var lightPts;
        (function () {
            var n = 300, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
            var palette = [[1, 0.35, 0.3], [1, 0.8, 0.3], [0.35, 0.8, 1], [0.45, 1, 0.55], [1, 0.55, 0.85]];
            for (var i = 0; i < n; i++) {
                var t = i / n, ang = t * Math.PI * 2 * 6;
                var rad2 = 2.15 - t * 1.8;
                pos[i * 3] = Math.cos(ang) * rad2;
                pos[i * 3 + 1] = -1.75 + t * 5.5;
                pos[i * 3 + 2] = Math.sin(ang) * rad2;
                var c = palette[i % palette.length];
                col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
            }
            var g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            g.setAttribute('color', new THREE.BufferAttribute(col, 3));
            lightPts = new THREE.Points(g, new THREE.PointsMaterial({
                size: 0.17, vertexColors: true, transparent: true, opacity: 0.95,
                blending: THREE.AdditiveBlending, depthWrite: false }));
            tree.add(lightPts);
        })();
        // 方块金星 (十字体素)
        var star = new THREE.Group();
        [[0, 0], [0, 0.34], [0, -0.34], [0.34, 0], [-0.34, 0],
         [0.24, 0.24], [-0.24, 0.24], [0.24, -0.24], [-0.24, -0.24]].forEach(function (c) {
            box(c[0], c[1], 0, 0.3, 0.3, 0.3, MAT.gold, star);
        });
        star.position.set(0, 4.35, 0);
        tree.add(star);
        var starLight = new THREE.PointLight(0xffd94d, 1.0, 10);
        starLight.position.set(0, 4.4, 0.8); tree.add(starLight);

        // 礼物方块
        [[-2.2, 1.8, 0xe63946], [2.1, 2.0, 0x2a9d8f], [0.5, 2.9, 0x4361ee],
         [-3.0, -0.5, 0xf4a261], [3.1, -0.7, 0x9b5de5]].forEach(function (cfg) {
            var gift = new THREE.Group();
            var gm = mcMat(['#' + cfg[2].toString(16).padStart(6, '0'), '#ffffff']);
            box(0, 0.32, 0, 0.68, 0.64, 0.68, gm, gift);
            box(0, 0.34, 0, 0.72, 0.68, 0.16, MAT.gold, gift);
            box(0, 0.34, 0, 0.16, 0.68, 0.72, MAT.gold, gift);
            gift.position.set(cfg[0], -2.5, cfg[1]);
            gift.rotation.y = cfg[0] * 0.4;
            world.add(gift);
        });

        // 方块雪人
        (function () {
            var sm = new THREE.Group();
            box(0, 0.5, 0, 1.15, 1.0, 1.15, MAT.white, sm);
            box(0, 1.38, 0, 0.88, 0.78, 0.88, MAT.white, sm);
            box(0, 2.08, 0, 0.64, 0.62, 0.64, MAT.white, sm);
            box(0, 2.05, 0.48, 0.16, 0.16, 0.42,
                new THREE.MeshLambertMaterial({ color: 0xf2762e }), sm);
            box(-0.16, 2.22, 0.33, 0.1, 0.1, 0.04, new THREE.MeshBasicMaterial({ color: 0x14141c }), sm);
            box(0.16, 2.22, 0.33, 0.1, 0.1, 0.04, new THREE.MeshBasicMaterial({ color: 0x14141c }), sm);
            box(0, 1.74, 0, 0.78, 0.2, 0.78,
                new THREE.MeshLambertMaterial({ color: 0xd62839 }), sm);
            box(0.3, 1.38, 0.42, 0.2, 0.62, 0.08,
                new THREE.MeshLambertMaterial({ color: 0xd62839 }), sm);
            box(-0.78, 1.5, 0, 0.85, 0.09, 0.09, MAT.log, sm).rotation.z = 0.5;
            box(0.78, 1.5, 0, 0.85, 0.09, 0.09, MAT.log, sm).rotation.z = -0.5;
            sm.position.set(4.6, -2.5, 3.4); sm.rotation.y = -0.45;
            world.add(sm);
        })();

        // 方块小羊
        (function () {
            var sheep = new THREE.Group();
            box(0, 0.72, 0, 1.15, 0.72, 0.72, MAT.white, sheep);
            box(0.78, 0.88, 0, 0.45, 0.45, 0.45,
                new THREE.MeshLambertMaterial({ color: 0x8a7364 }), sheep);
            [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]].forEach(function (c) {
                box(c[0], 0.2, c[1], 0.18, 0.42, 0.18,
                    new THREE.MeshLambertMaterial({ color: 0x6e5a4c }), sheep);
            });
            sheep.position.set(-4.4, -2.5, 5.6); sheep.rotation.y = 0.8;
            world.add(sheep);
        })();

        // 火把
        [[-2.6, 4.8], [2.6, 4.8], [-3.8, 1.2], [3.8, 1.2]].forEach(function (cfg) {
            box(cfg[0], -1.95, cfg[1], 0.14, 1.1, 0.14, MAT.log);
            box(cfg[0], -1.28, cfg[1], 0.3, 0.3, 0.3,
                new THREE.MeshBasicMaterial({ color: 0xffb340 }));
        });

        // 炊烟方块粒子
        var smokeGeo, smokePos, smokeN = 50;
        (function () {
            smokePos = new Float32Array(smokeN * 3);
            for (var i = 0; i < smokeN; i++) {
                smokePos[i * 3] = -5.6 + (Math.random() - 0.5) * 0.4;
                smokePos[i * 3 + 1] = 0.6 + Math.random() * 3.6;
                smokePos[i * 3 + 2] = 2.6 + (Math.random() - 0.5) * 0.4;
            }
            smokeGeo = new THREE.BufferGeometry();
            smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
            world.add(new THREE.Points(smokeGeo, new THREE.PointsMaterial({
                color: 0xcdd8ea, size: 0.4, transparent: true, opacity: 0.3, depthWrite: false })));
        })();

        // 方块飘雪
        var snowGeo, snowPos, snowN = reduced ? 500 : 1500;
        (function () {
            snowPos = new Float32Array(snowN * 3);
            for (var i = 0; i < snowN; i++) {
                snowPos[i * 3] = (Math.random() - 0.5) * 36;
                snowPos[i * 3 + 1] = Math.random() * 15 - 2.5;
                snowPos[i * 3 + 2] = (Math.random() - 0.5) * 36;
            }
            snowGeo = new THREE.BufferGeometry();
            snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
            scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({
                color: 0xffffff, size: 0.13, transparent: true, opacity: 0.9, depthWrite: false })));
        })();

        T3 = { renderer: renderer, scene: scene, camera: camera, world: world,
               tree: tree, star: star, lightPts: lightPts, auroras: auroras,
               snowGeo: snowGeo, snowPos: snowPos, snowN: snowN, warm: warm,
               smokeGeo: smokeGeo, smokePos: smokePos, smokeN: smokeN };
        resizeThree();
        return true;
    } catch (e) {
        console.warn('[Christmas] Three.js 初始化失败, 回退 2D:', e);
        T3 = null;
        return false;
    }
}
function resizeThree() {
    if (!T3) return;
    T3.renderer.setSize(W, H, false);
    T3.camera.aspect = W / Math.max(1, H);
    T3.camera.updateProjectionMatrix();
}
function renderThree(now, dt) {
    var t = now * 0.001;
    T3.world.rotation.y = rotY;
    var dist = 14.5 / (zoom * pureScale);
    var camY = 0.4 + tiltX * 6.5;
    T3.camera.position.set(0, camY, dist);
    T3.camera.lookAt(0, 0.35, 0);
    T3.star.rotation.y = t * 1.4;
    var pulse = 1 + Math.sin(t * 3.2) * 0.10;
    T3.star.scale.set(pulse, pulse, pulse);
    T3.lightPts.material.size = 0.12 + Math.sin(t * 4.5) * 0.025;
    T3.warm.intensity = 1.5 + Math.sin(t * 2.3) * 0.25;
    T3.auroras.forEach(function (a, i) {
        a.position.x = Math.sin(t * 0.16 + i * 1.7) * 2.4;
        a.position.y = [11.5, 13, 14.5][i] + Math.sin(t * 0.5 + i * 2) * 0.35;
    });
    var fall = (now < snowBoostUntil ? 0.045 : 0.016) * (dt / 16.7);
    for (var i = 0; i < T3.snowN; i++) {
        T3.snowPos[i * 3 + 1] -= fall * (0.6 + (i % 7) * 0.12);
        T3.snowPos[i * 3] += Math.sin(t * 1.3 + i) * 0.0035;
        if (T3.snowPos[i * 3 + 1] < -2.6) T3.snowPos[i * 3 + 1] = 12.5;
    }
    T3.snowGeo.attributes.position.needsUpdate = true;
    T3.renderer.render(T3.scene, T3.camera);
}

function drawTree(now) {
    bctx.clearRect(0, 0, W, H);
    drawScene(now);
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
        bctx.globalAlpha = 0.28;
        bctx.fillStyle = '#466e9e';
        bctx.beginPath(); bctx.ellipse(q.x, q.y + 3, w * 0.58, h * 0.16, 0, 0, 6.29); bctx.fill();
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
    try { audio = new AC({ latencyHint: 'interactive' }); } catch (e) { audio = new AC(); }
    master = audio.createGain(); master.gain.value = 0.9;
    var comp = audio.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp); comp.connect(audio.destination);
    // 空间混响 (卷积, 生成式立体声脉冲): 大厅感, 全景声风格包围
    var conv = audio.createConvolver();
    var irLen = Math.floor(audio.sampleRate * 2.4);
    var ir = audio.createBuffer(2, irLen, audio.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
        var d = ir.getChannelData(ch);
        for (var i = 0; i < irLen; i++) {
            d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6);
        }
    }
    conv.buffer = ir;
    var wet = audio.createGain(); wet.gain.value = 0.38;
    master.connect(conv); conv.connect(wet); wet.connect(comp);
    return true;
}
var INSTRUMENTS = [
    { name: '钢琴', icon: '🎹', partials: [[1, 1, 'triangle'], [2, 0.42, 'sine'], [3, 0.16, 'sine'], [4.01, 0.06, 'sine']],
      attack: 0.003, decay: 2.1, bright: 3200 },
    { name: '八音盒', icon: '🎐', partials: [[1, 0.9, 'sine'], [3.01, 0.35, 'sine'], [5.02, 0.12, 'sine']],
      attack: 0.002, decay: 1.6, bright: 5200, octave: 12 },
    { name: '铃铛', icon: '🔔', partials: [[1, 0.8, 'sine'], [2.76, 0.5, 'sine'], [5.4, 0.28, 'sine'], [8.9, 0.1, 'sine']],
      attack: 0.002, decay: 2.8, bright: 6000 },
    { name: '弦乐', icon: '🎻', partials: [[1, 0.85, 'sawtooth'], [2, 0.3, 'sawtooth'], [3, 0.12, 'sine']],
      attack: 0.09, decay: 1.9, bright: 1900, vibrato: true },
    { name: '吉他', icon: '🎸', partials: [[1, 1, 'sine']],
      attack: 0.002, decay: 2.4, bright: 3800, karplus: true },
    { name: '管风琴', icon: '⛪', partials: [[1, 0.9, 'sine'], [2, 0.55, 'sine'], [3, 0.34, 'sine'], [4, 0.2, 'sine'], [6, 0.08, 'sine']],
      attack: 0.04, decay: 2.6, bright: 2400 }
];
var instIdx = 0;
var drumsOn = true, drumTimer = null, drumStep = 0, drumNextT = 0, lastPlayT = 0;
function drumHit(kind, t, vel) {
    if (!audio) return;
    var out = audio.createGain(); out.gain.value = vel;
    out.connect(master);
    if (kind === 'kick') {
        var o = audio.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
        var g = audio.createGain();
        g.gain.setValueAtTime(1, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.26);
        return;
    }
    if (kind === 'tom') {
        var to = audio.createOscillator(); to.type = 'sine';
        to.frequency.setValueAtTime(220, t);
        to.frequency.exponentialRampToValueAtTime(95, t + 0.16);
        var tg = audio.createGain();
        tg.gain.setValueAtTime(0.9, t);
        tg.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        to.connect(tg); tg.connect(out); to.start(t); to.stop(t + 0.22);
        return;
    }
    var durMap = { hat: 0.05, openhat: 0.32, clap: 0.22, crash: 1.1, snare: 0.18, bell: 0.18 };
    var len = Math.floor(audio.sampleRate * (durMap[kind] || 0.18));
    var buf = audio.createBuffer(1, len, audio.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = audio.createBufferSource(); src.buffer = buf;
    var flt = audio.createBiquadFilter();
    flt.type = (kind === 'hat' || kind === 'openhat' || kind === 'crash') ? 'highpass' : 'bandpass';
    flt.frequency.value = kind === 'crash' ? 5200 : kind === 'clap' ? 1400 :
        (kind === 'hat' || kind === 'openhat') ? 7500 : 1900;
    src.connect(flt); flt.connect(out); src.start(t);
    if (kind === 'snare') {
        var o2 = audio.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 190;
        var g2 = audio.createGain();
        g2.gain.setValueAtTime(0.6, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        o2.connect(g2); g2.connect(out); o2.start(t); o2.stop(t + 0.1);
    }
    if (kind === 'bell') {
        [1568, 2093].forEach(function (fr) {
            var o3 = audio.createOscillator(); o3.type = 'sine'; o3.frequency.value = fr;
            var g3 = audio.createGain();
            g3.gain.setValueAtTime(0.16, t);
            g3.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
            o3.connect(g3); g3.connect(out); o3.start(t); o3.stop(t + 0.32);
        });
    }
}
function bassNote(midi, t, vel) {
    if (!audio) return;
    var f = 440 * Math.pow(2, (midi - 69) / 12);
    var o = audio.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    var sub = audio.createOscillator(); sub.type = 'sine'; sub.frequency.value = f;
    var flt = audio.createBiquadFilter(); flt.type = 'lowpass';
    flt.frequency.setValueAtTime(900, t);
    flt.frequency.exponentialRampToValueAtTime(220, t + 0.18);
    var g = audio.createGain();
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(flt); sub.connect(flt); flt.connect(g); g.connect(master);
    o.start(t); sub.start(t); o.stop(t + 0.24); sub.stop(t + 0.24);
}
function drumPattern(step, t) {
    // Remix 融合律动: 16 分音符 / 4 小节循环
    // 四底鼓 + 反拍开镲 + 军鼓叠拍手 + 贝斯线 + 圣诞铃 + 加花崩镲
    var s16 = step % 16, bar = Math.floor(step / 16) % 4;
    // 与歌曲配合: 乐句=16 步旋律=4 小节鼓, 贝斯根音跟当前和弦
    var phrase = Math.floor(step / 64);
    var totalPhrases = Math.max(1, Math.ceil(MELODY.length / 16));
    var chordStep = MELODY[Math.min(MELODY.length - 1, phrase * 16)];
    var root = (chordStep && chordStep.chord) ? chordStep.chord[0] - 12 : 36;
    // 强度编排: 自动演奏首乐句轻入, 次乐句加军鼓贝斯, 之后全开 Remix
    var level = autoPlay ? Math.min(2, phrase) : 2;
    if (phrase >= totalPhrases - 1) level = 2;
    if (s16 % 4 === 0) drumHit('kick', t, 1.0);
    if (bar === 3 && s16 === 14) drumHit('kick', t, 0.8);
    if (level >= 1 && (s16 === 4 || s16 === 12)) {
        drumHit('snare', t, 0.62);
        drumHit('clap', t, 0.5);
        drumHit('clap', t + 0.018, 0.35);
    }
    if (level >= 2 && s16 % 4 === 2) drumHit('openhat', t, 0.34);
    else drumHit('hat', t, s16 % 2 === 0 ? 0.16 : 0.26);
    if (s16 % 8 === 0) drumHit('bell', t, 0.42);
    // 贝斯线: C-G-Am-F 根音律动 (反拍切分)
    var bassSteps = [0, 3, 6, 8, 11, 14];
    if (level >= 1 && bassSteps.indexOf(s16) >= 0) {
        bassNote(root + (s16 === 14 ? 12 : 0), t, s16 % 4 === 0 ? 0.34 : 0.42);
    }
    // 第 4 小节加花: 通鼓滚奏 + 崩镲收尾
    if (level >= 2 && bar === 3 && s16 >= 12) drumHit('tom', t, 0.35 + (s16 - 12) * 0.14);
    if (bar === 0 && s16 === 0 && step > 0 && level >= 1) drumHit('crash', t, 0.4);
}
function startDrums() {
    lastPlayT = performance.now();
    if (!drumsOn || drumTimer || !ensureAudio()) return;
    drumStep = noteIdx * 4; // 与旋律步进对齐 (1 旋律步 = 4 个 16 分)
    drumNextT = audio.currentTime + 0.06;
    drumTimer = setInterval(function () {
        if (!on || !drumsOn) { stopDrums(); return; }
        if (!autoPlay && performance.now() - lastPlayT > 9000 && !noteQueue.length) {
            stopDrums(); return;
        }
        var eighth = SONGS[songIdx].stepMs / 4000; // 16 分音符
        while (drumNextT < audio.currentTime + 0.18) {
            drumPattern(drumStep, drumNextT);
            drumStep++; drumNextT += eighth;
        }
    }, 60);
}
function stopDrums() {
    if (drumTimer) { clearInterval(drumTimer); drumTimer = null; }
}
function switchInstrument(i, announce) {
    instIdx = ((i % INSTRUMENTS.length) + INSTRUMENTS.length) % INSTRUMENTS.length;
    store('inst', String(instIdx));
    if (instBtn) instBtn.textContent = INSTRUMENTS[instIdx].icon + ' ' + INSTRUMENTS[instIdx].name;
    if (announce) {
        showHint(INSTRUMENTS[instIdx].icon + ' 乐器: ' + INSTRUMENTS[instIdx].name);
        if (ensureAudio()) [72, 76, 79].forEach(function (m, k) {
            pianoNote(m, 0.4, audio.currentTime + k * 0.12, -0.4 + k * 0.4, 0.2);
        });
    }
}
function pianoNote(midi, velocity, when, panX, panY) {
    if (!ensureAudio()) return;
    var t = when || audio.currentTime;
    var inst = INSTRUMENTS[instIdx];
    var f = midiFreq(midi + (inst.octave || 0));
    var out = audio.createGain();
    var filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200 + velocity * inst.bright;
    out.connect(filter);
    // HRTF 空间声像: 点在哪, 声音就从哪来 (左右 + 高低)
    if (audio.createPanner) {
        var pan = audio.createPanner();
        pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse';
        pan.refDistance = 1; pan.maxDistance = 12; pan.rolloffFactor = 0.6;
        var px = Math.max(-1, Math.min(1, panX || 0)) * 2.2;
        var py = Math.max(-1, Math.min(1, panY || 0)) * 1.4;
        if (pan.positionX) {
            pan.positionX.value = px; pan.positionY.value = py; pan.positionZ.value = -2.4;
        } else if (pan.setPosition) pan.setPosition(px, py, -2.4);
        filter.connect(pan); pan.connect(master);
    } else if (audio.createStereoPanner) {
        var sp = audio.createStereoPanner();
        sp.pan.value = Math.max(-1, Math.min(1, panX || 0));
        filter.connect(sp); sp.connect(master);
    } else filter.connect(master);
    // 钢琴式衰减包络
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(velocity, t + inst.attack);
    out.gain.exponentialRampToValueAtTime(velocity * 0.32, t + inst.attack + 0.35);
    out.gain.exponentialRampToValueAtTime(0.0008, t + inst.decay);
    if (inst.karplus) {
        // Karplus-Strong: 噪声激励 + 延迟线反馈 = 拨弦
        var dur = Math.max(0.5, inst.decay);
        var buf = audio.createBuffer(1, Math.floor(audio.sampleRate * dur), audio.sampleRate);
        var data = buf.getChannelData(0);
        var period = Math.max(2, Math.round(audio.sampleRate / f));
        for (var i = 0; i < data.length; i++) {
            data[i] = i < period ? (Math.random() * 2 - 1)
                                 : 0.996 * 0.5 * (data[i - period] + data[i - period + 1]);
        }
        var src = audio.createBufferSource(); src.buffer = buf;
        src.connect(out); src.start(t);
        return;
    }
    inst.partials.forEach(function (h) {
        var o = audio.createOscillator();
        o.type = h[2]; o.frequency.value = f * h[0];
        var og = audio.createGain(); og.gain.value = h[1];
        o.connect(og); og.connect(out);
        if (inst.vibrato) {
            var lfo = audio.createOscillator(); lfo.frequency.value = 5.2;
            var lg = audio.createGain(); lg.gain.value = f * h[0] * 0.004;
            lfo.connect(lg); lg.connect(o.frequency);
            lfo.start(t + 0.12); lfo.stop(t + inst.decay + 0.1);
        }
        o.start(t); o.stop(t + inst.decay + 0.1);
    });
}
// 弹旋律第 idx 步 (含和弦/涟漪/音符字), velScale 控制强弱
function playStep(idx, x, y, velScale) {
    var item = MELODY[idx];
    if (!item || item.midi <= 0) return;
    var vel = (0.5 + 0.4 * (1 - Math.max(0, Math.min(1, y / Math.max(1, H))))) * (velScale || 1);
    var panX = (x / Math.max(1, W)) * 2 - 1;
    var panY = 0.5 - y / Math.max(1, H);
    pianoNote(item.midi + 12, vel, 0, panX, panY);   // 旋律高八度, 声像跟手指
    if (item.chord) item.chord.forEach(function (m, i) {
        pianoNote(m, 0.20 * (velScale || 1),
                  audio ? audio.currentTime + i * 0.045 : 0,
                  -0.55 + i * 0.55, -0.25);          // 和弦左右铺开
    });
    ripples.push({ x: x, y: y, r: 6, a: 0.85, color: '#ffd166' });
    notesFx.push({ x: x, y: y - 14, a: 1, size: 20 + Math.random() * 10,
                   text: '♪ ' + noteName(item.midi + 12), phase: Math.random() * 6.28 });
    rotVel += 0.012;
}
function switchSong(i, announce) {
    clearQueue();
    songIdx = ((i % SONGS.length) + SONGS.length) % SONGS.length;
    MELODY = SONGS[songIdx].steps;
    noteIdx = 0; userPlayed = false;
    store('song', String(songIdx));
    if (songBtn) songBtn.textContent = '🎵 ' + SONGS[songIdx].name;
    if (announce) showHint('🎵 换歌: 《' + SONGS[songIdx].name + '》· 随便点/划, 缺音自动补');
    if (autoPlay) setAutoPlay(true);   // 按新歌速度重排自动演奏
}
function songDone() {
    var doneName = SONGS[songIdx].name;
    noteIdx = 0;
    showHint('🎉 一首《' + doneName + '》弹完啦, 下一首《' +
             SONGS[(songIdx + 1) % SONGS.length].name + '》');
    setTimeout(function () { if (on) switchSong(songIdx + 1, false); }, 1400);
    launchFirework(W * 0.3, true); launchFirework(W * 0.7, true);
    setTimeout(function () { if (on) launchFirework(W * 0.5, true); }, 450);
}
// 停顿自动补全: 弹到一半停下 3.2 秒, 自动把这一句 (16 步) 剩余音补完,
// 停在句界等用户接着点下一句; 用户一出手立即接管
/* ---------- 音乐队列: 所有音排队按节拍出, 连点不打断 ---------- */
var noteQueue = [], queueTimer = null, songEnding = false;
function queueInterval() {
    // 队列越长出音越快, 跟上连点手速, 但不乱叠
    var base = SONGS[songIdx].stepMs * 0.52;
    if (noteQueue.length > 10) return 105;
    if (noteQueue.length > 6) return 140;
    if (noteQueue.length > 3) return Math.min(base, 180);
    return base;
}
function pumpQueue() {
    if (queueTimer || !noteQueue.length) return;
    var item = noteQueue.shift();
    if (on) playStep(item.idx, item.x, item.y, item.vel);
    if (noteQueue.length) {
        queueTimer = setTimeout(function () {
            queueTimer = null; pumpQueue();
        }, queueInterval());
    } else if (songEnding) {
        songEnding = false;
        setTimeout(function () { if (on) songDone(); }, 320);
    }
}
function enqueueNotes(list) {
    list.forEach(function (n) { noteQueue.push(n); });
    pumpQueue();
}
function clearQueue() {
    noteQueue = []; songEnding = false;
    if (queueTimer) { clearTimeout(queueTimer); queueTimer = null; }
}
// 停顿自动补全: 停 3.2 秒把这一句剩余音排进队列补完;
// 用户连点只是往队列后面排, 不打断正在补的音
function armIdleFill() {
    clearTimeout(idleTimer);
    if (!userPlayed || autoPlay) return;
    idleTimer = setTimeout(function () {
        if (!on || autoPlay || noteIdx === 0 || noteIdx % 16 === 0) return;
        var phraseEnd = Math.min(MELODY.length, Math.ceil((noteIdx + 1) / 16) * 16);
        var g = treeGeom(), list = [];
        while (noteIdx < phraseEnd) {
            if (MELODY[noteIdx].midi > 0) list.push({
                idx: noteIdx,
                x: g.cx + (Math.random() - 0.5) * g.size,
                y: g.cy + (Math.random() - 0.5) * g.size, vel: 0.62
            });
            noteIdx++;
        }
        if (list.length) {
            showHint('🎹 自动补全这一句…');
            enqueueNotes(list);
        }
        if (noteIdx >= MELODY.length) songEnding = true;
        else armIdleFill();
    }, 3200);
}
// 自由弹奏: 点的位置决定想弹的音 (横向 8 音区), 跳过的音节排进
// 队列自动补上再落到目标音; 点的音不在附近则吸附下一个音, 永不弹错
function playNext(x, y, fromAuto) {
    clearTimeout(idleTimer);
    startDrums();
    if (!fromAuto) userPlayed = true;
    lastNoteX = x; lastNoteT = performance.now();
    var pc = fromAuto
        ? (function () { var i = noteIdx; while (i < MELODY.length && MELODY[i].midi <= 0) i++;
                         return i < MELODY.length ? MELODY[i].midi % 12 : 0; })()
        : zonePitchClass(x, W);
    var found = findTarget(noteIdx, pc);
    var fill = found.fill, target = found.target;
    if (target < 0) { songEnding = true; pumpQueue(); return; }
    var list = fill.map(function (idx) { return { idx: idx, x: x, y: y, vel: 0.5 }; });
    list.push({ idx: target, x: x, y: y, vel: 1 });
    enqueueNotes(list);
    noteIdx = target + 1;
    var restOnly = true;
    for (var ri = noteIdx; ri < MELODY.length; ri++) if (MELODY[ri].midi > 0) restOnly = false;
    if (noteIdx >= MELODY.length || restOnly) {
        songEnding = true;
    } else {
        showHint(fill.length
            ? '🎹 缺失的 ' + fill.length + ' 个音已排队补上 · ' + noteIdx + '/' + MELODY.length
            : '🎹《' + SONGS[songIdx].name + '》' + noteIdx + '/' + MELODY.length + ' · 随便连点, 排队出音不打断');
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
    if (!v && performance.now() - lastPlayT > 3000) stopDrums();
    if (v) {
        ensureAudio();
        startDrums(); // 自动演奏自动带鼓, 首乐句轻入再全开
        var step = function () {
            if (!on || !autoPlay) return;
            var g = treeGeom();
            playNext(g.cx + (Math.random() - 0.5) * g.size * 1.4,
                     g.cy + (Math.random() - 0.5) * g.size * 1.6, true);
        };
        step();
        autoTimer = setInterval(step, SONGS[songIdx].stepMs);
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
    fx.width = Math.round(W * DPR); fx.height = Math.round(H * DPR);
    if (T3) resizeThree();
    else {
        bg.width = Math.round(W * DPR); bg.height = Math.round(H * DPR);
        bctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildSnow();
    buildScene();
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
    if (T3) renderThree(now, dt); else drawTree(now);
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
        pokeDock();
        showHint(pure ? '🎄 圣诞模式 · 元素已隐藏, 底部按钮随时切回'
                      : '🎄 拖动转树 · 点屏幕弹钢琴 · 双击放烟花');
    } else {
        cancelAnimationFrame(raf);
        clearQueue(); stopDrums(); clearTimeout(idleTimer);
        setAutoPlay(false);
        setPure(false);
        rockets = []; sparks = []; ripples = []; notesFx = [];
        if (bctx) bctx.clearRect(0, 0, W, H);
        if (fctx) fctx.clearRect(0, 0, W, H);
    }
}
var fullLoaded = false;
var dockIdleTimer = null, dockFirstShow = true;
function pokeDock() {
    if (dock) dock.classList.remove('xmas-dock-idle');
    clearTimeout(dockIdleTimer);
    dockIdleTimer = setTimeout(function () {
        if (on && dock && !(songMenu && songMenu.classList.contains('show'))) {
            dock.classList.add('xmas-dock-idle');
        } else if (on) pokeDock();
    }, dockFirstShow ? 10000 : 4000);
    dockFirstShow = false;
}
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
// 圣诞演奏时禁用一切响应: 除右下角小卡与圣诞按钮外,
// 设置/解锁/壁纸/弹窗等所有点击在捕获阶段就被截断
function xmasAllowed(e) {
    return !!(e.target && e.target.closest &&
              e.target.closest('#car-xmas-dock, #car-xmas-btn'));
}
function shield(e) {
    if (!on || xmasAllowed(e)) return false;
    e.stopPropagation();
    if (e.type === 'click' || e.type === 'contextmenu') e.preventDefault();
    return true;
}
function localXY(e) {
    var r = root.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function bind() {
    // click/右键直接截断, 不让设置等任何元素响应
    root.addEventListener('click', shield, true);
    root.addEventListener('contextmenu', shield, true);
    root.addEventListener('pointerdown', function (e) {
        pokeDock();
        if (!on || xmasAllowed(e)) return;
        e.stopPropagation();
        if (songMenu) songMenu.classList.remove('show');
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
    }, true);
    root.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse') pokeDock();
        if (on && !xmasAllowed(e)) e.stopPropagation();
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
    }, true);
    function endPointer(e) {
        if (on && !xmasAllowed(e)) e.stopPropagation();
        // 点击圣诞树 (没拖动、短按、落在树身椭圆内) -> 倒计时特效
        if (on && e.type === 'pointerup' && dragMoved < 10 &&
            performance.now() - downT < 500 && !xmasAllowed(e)) {
            var g = treeGeom();
            var ex = (downX - g.cx) / (g.size * 0.85);
            var ey = (downY - g.cy) / (g.size * 1.45);
            if (ex * ex + ey * ey < 1) startCeremony();
        }
        pointers.delete(e.pointerId);
        if (pointers.size < 2) pinchDist = 0;
        if (pointers.size === 0) dragging = false;
    }
    root.addEventListener('pointerup', endPointer, true);
    root.addEventListener('pointercancel', endPointer, true);
    root.addEventListener('dblclick', function (e) {
        if (!on || xmasAllowed(e)) return;
        e.stopPropagation(); e.preventDefault();
        var p = localXY(e);
        launchFirework(p.x, true);
        if (ensureAudio()) [72, 76, 79, 84].forEach(function (m, i) {
            pianoNote(m, 0.42, audio.currentTime + i * 0.07);
        });
        showHint('🎆 圣诞快乐!');
    }, true);
    root.addEventListener('wheel', function (e) {
        if (!on || xmasAllowed(e)) return;
        e.stopPropagation();
        e.preventDefault();
        zoomTarget = Math.max(0.6, Math.min(1.8, zoomTarget * (e.deltaY < 0 ? 1.08 : 0.93)));
    }, { passive: false, capture: true });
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
    fctx = fx.getContext('2d');
    if (!initThree()) bctx = bg.getContext('2d');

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
    songBtn = document.createElement('button');
    songBtn.type = 'button'; songBtn.className = 'xmas-chip';
    songBtn.textContent = '🎵 ' + SONGS[songIdx].name;
    songMenu = document.createElement('div'); songMenu.id = 'car-xmas-songs';
    SONGS.forEach(function (sg, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'xmas-song-item';
        b.textContent = '🎵 ' + sg.name;
        b.addEventListener('click', function () {
            switchSong(i, true);
            songMenu.classList.remove('show');
        });
        songMenu.appendChild(b);
    });
    songBtn.addEventListener('click', function () {
        Array.prototype.forEach.call(songMenu.children, function (b, i) {
            b.classList.toggle('xmas-song-on', i === songIdx);
        });
        songMenu.classList.toggle('show');
    });
    instBtn = document.createElement('button');
    instBtn.type = 'button'; instBtn.className = 'xmas-chip';
    instBtn.textContent = INSTRUMENTS[instIdx].icon + ' ' + INSTRUMENTS[instIdx].name;
    instBtn.addEventListener('click', function () { switchInstrument(instIdx + 1, true); });
    drumBtn = document.createElement('button');
    drumBtn.type = 'button'; drumBtn.className = 'xmas-chip xmas-chip-on';
    drumBtn.textContent = '🥁 鼓点';
    drumBtn.addEventListener('click', function () {
        drumsOn = !drumsOn;
        store('drums', drumsOn ? '1' : '0');
        drumBtn.classList.toggle('xmas-chip-on', drumsOn);
        showHint(drumsOn ? '🥁 鼓点开 · 劲爆起来' : '🥁 鼓点关');
        if (drumsOn) startDrums(); else stopDrums();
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
    dock.appendChild(songMenu);
    dock.appendChild(hintEl); dock.appendChild(songBtn); dock.appendChild(instBtn); dock.appendChild(drumBtn); dock.appendChild(autoBtn);
    dock.appendChild(pureBtn); dock.appendChild(fsBtn); dock.appendChild(offBtn);
    root.appendChild(dock);

    bind();
    if (read('drums') === '0') {
        drumsOn = false;
        if (drumBtn) drumBtn.classList.remove('xmas-chip-on');
    }
    var savedInst = parseInt(read('inst') || '0', 10);
    if (savedInst > 0 && savedInst < INSTRUMENTS.length) switchInstrument(savedInst, false);
    var savedSong = parseInt(read('song') || '0', 10);
    if (savedSong > 0 && savedSong < SONGS.length) switchSong(savedSong, false);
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
                version: '3.4.1', desc: '车机锁屏圣诞特效: 3D 圣诞树/下雪/烟花/自由弹奏钢琴(缺音自动补全), 默认隐藏全部元素可随时切换',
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
