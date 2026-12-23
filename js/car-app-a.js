/* ===== js/car-app-a.js — 车机锁屏 核心 (自 car.html 内联抽取 v9.1.0)
 * 职责: polyfill/安全存储/主题/伴侣语录/toast/时钟/壁纸核心
 * 依赖: modules.json carLoadOrder 中位于 wallpaper.js 之后加载
 * ============================================================ */
        // Global resilience polyfills
        if (typeof Element !== 'undefined' && !Element.prototype.remove) {
            Element.prototype.remove = function() {
                if (this.parentNode) this.parentNode.removeChild(this);
            };
        }
        function isStandaloneMode() {
            try {
                return (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) || (window.navigator && window.navigator.standalone) || false;
            } catch(e) { return false; }
        }
        function safeSetItem(key, value) {
            try { localStorage.setItem(key, value); return true; }
            catch(e) { console.warn('[localStorage] Failed to save:', key, e); return false; }
        }
        function safeGetItem(key, fallback) {
            try { const v = localStorage.getItem(key); return v === null ? fallback : v; }
            catch(e) { return fallback; }
        }
        function safeRemoveItem(key) {
            try { localStorage.removeItem(key); return true; }
            catch(e) { console.warn('[localStorage] Failed to remove:', key, e); return false; }
        }
        window.safeSetItem = safeSetItem;
        window.safeGetItem = safeGetItem;
        window.safeRemoveItem = safeRemoveItem;


        const THEMES = [
            { id: 'theme-xpeng', name: '小鹏赛博 · 霓虹青' },
            { id: 'theme-bunny', name: '棉花糖兔 · 梦幻粉' },
            { id: 'theme-aurora', name: '极光深空 · 翡翠绿' },
            { id: 'theme-carbon', name: '运动竞速 · 烈焰红' },
            { id: 'theme-stealth', name: '极简护眼 · OLED黑' }
        ];

        const COMPANION_QUOTES = [
            "清晨的第一缕阳光洒向车窗，兔可可已为您准备好今日份的元气与好运！",
            "无论驶向繁华都市还是寂静原野，都有兔可可柔软的目光为您导航。",
            "道路千万条，安全第一条。请系好安全带，兔可可与您一路平平安安~",
            "累了就进服务区歇歇脚吧，喝口热茶，也给兔兔喂一根赛博胡萝卜🥕",
            "电量充沛，星光护航！在虚拟与现实的交织中，兔可可是您最忠实的守望者。",
            "车外的世界车水马龙，车内的时光有兔兔静静陪伴。愿您享受每一段旅程。",
            "风扬起发梢，也吹动了兔可可的长耳朵。出发吧，去追逐下一个美好的目的地！",
            "不要着急，按自己的节奏行驶。兔可可在车机里为您放慢时光的脚步。",
            "跨越山海的漫长旅途，因为有兔兔的相伴而不再孤单。✨",
            "夜幕降临，仪表盘的微光与星辰同频。兔可可为您点亮回家的温暖路灯。",
            "每一次启程都是全新的冒险，每一段归途都有兔可可在原地等候您。",
            "雨天路滑，请减速慢行。兔可可为您撑起一把无形的保护伞🌂"
        ];
        let currentQuoteIdx = 0;

        let carToastTimer = null;
        function showToast(msg) {
            const t = document.getElementById('car-toast');
            if (!t) return;
            if (carToastTimer) clearTimeout(carToastTimer);
            t.textContent = msg;
            t.classList.add('show');
            carToastTimer = setTimeout(() => {
                t.classList.remove('show');
                carToastTimer = null;
            }, 2400);
        }

        // --- Theme Management ---
        let currentThemeIdx = 0;
        function loadSavedTheme() {
            const saved = localStorage.getItem('bcos_car_theme');
            const idx = THEMES.findIndex(t => t.id === saved);
            if (idx !== -1) currentThemeIdx = idx;
            applyTheme();
        }
        function applyTheme() {
            const carRoot = document.getElementById('car-root') || document.getElementById('bcos-car-lockscreen');
            if (carRoot) {
                THEMES.forEach(theme => carRoot.classList.remove(theme.id));
                carRoot.classList.add(THEMES[currentThemeIdx].id);
            }
            // Safely update body theme class using classList without replacing existing classes (like bcos-carlock-active)
            THEMES.forEach(theme => document.body.classList.remove(theme.id));
            document.body.classList.add(THEMES[currentThemeIdx].id);
            const badge = document.getElementById('car-theme-name');
            if (badge) badge.textContent = THEMES[currentThemeIdx].name;
            localStorage.setItem('bcos_car_theme', THEMES[currentThemeIdx].id);
        }
        function cycleTheme() {
            currentThemeIdx = (currentThemeIdx + 1) % THEMES.length;
            applyTheme();
            showToast('已切换氛围主题: ' + THEMES[currentThemeIdx].name);
        }

        // --- Top Bar Buttons Toggle (User Request: Hide top buttons by default) ---
        function initTopActionsToggle() {
            const show = localStorage.getItem('car_show_top_actions') === 'true';
            applyTopActionsState(show);
        }
        function applyTopActionsState(show) {
            const lockEl = document.getElementById('car-root') || document.getElementById('bcos-car-lockscreen');
            if (lockEl) {
                if (show) {
                    lockEl.classList.add('show-top-actions');
                } else {
                    lockEl.classList.remove('show-top-actions');
                }
            }
            const btn = document.getElementById('toggle-top-btn');
            if (btn) btn.textContent = show ? '常驻显示中 (点击隐藏)' : '已隐藏 (点击显示)';
        }
        function toggleTopActions() {
            const lockEl = document.getElementById('car-root') || document.getElementById('bcos-car-lockscreen');
            const current = lockEl ? lockEl.classList.contains('show-top-actions') : (localStorage.getItem('car_show_top_actions') === 'true');
            const next = !current;
            localStorage.setItem('car_show_top_actions', next ? 'true' : 'false');
            applyTopActionsState(next);
            showToast(next ? '✓ 顶部操作按键已常驻显示' : '✓ 顶部操作按键已隐藏（可在设置中随时恢复）');
        }

        // --- Lockscreen Avatar Management (Sync with Sidebar Avatar style: Emoji / Photo) ---
        function updateLockscreenAvatar(targetMode) {
            const mode = targetMode || localStorage.getItem('sidebarAvatar') || 'emoji';
            
            // 1. Top Brand bar avatar
            const brandAvatar = document.getElementById('car-brand-avatar');
            if (brandAvatar) {
                if (mode === 'photo') {
                    brandAvatar.innerHTML = '<img src="./dist/Bunny CC_Profile.JPG" alt="兔可可" class="car-avatar-img" onerror="this.parentElement.textContent=\'🐰\'">';
                } else {
                    brandAvatar.textContent = '🐰';
                }
            }

            // 2. Cockpit companion box avatar
            const compAvatar = document.getElementById('car-companion-avatar');
            if (compAvatar) {
                if (mode === 'photo') {
                    compAvatar.classList.add('avatar-photo');
                    compAvatar.innerHTML = '<img src="./dist/Bunny CC_Profile.JPG" alt="兔可可" class="car-companion-avatar-img" onerror="this.onerror=null;this.parentElement.textContent=\'🐰\';this.parentElement.classList.remove(\'avatar-photo\');">';
                } else {
                    compAvatar.classList.remove('avatar-photo');
                    compAvatar.textContent = '🐰';
                }
            }

            // 2.1 Companion title icon
            const compTitleIcon = document.getElementById('car-companion-title-icon');
            if (compTitleIcon) {
                if (mode === 'photo') {
                    compTitleIcon.innerHTML = '<img src="./dist/Bunny CC_Profile.JPG" alt="兔可可" class="car-title-avatar-img" onerror="this.onerror=null;this.parentElement.textContent=\'🐰\';">';
                } else {
                    compTitleIcon.textContent = '🐰';
                }
            }

            // 3. Slider thumb avatar
            const thumbAvatar = document.getElementById('car-thumb');
            if (thumbAvatar) {
                if (mode === 'photo') {
                    thumbAvatar.classList.add('thumb-photo');
                    thumbAvatar.innerHTML = '<img src="./dist/Bunny CC_Profile.JPG" alt="兔可可" class="car-thumb-img" draggable="false" onerror="this.onerror=null;this.parentElement.textContent=\'🐰\';this.parentElement.classList.remove(\'thumb-photo\');">';
                } else {
                    thumbAvatar.classList.remove('thumb-photo');
                    thumbAvatar.textContent = '🐰';
                }
            }

            // 4. Quick Actions toggle button in car navigation modal
            const avatarToggleBtn = document.getElementById('toggle-avatar-btn');
            if (avatarToggleBtn) {
                avatarToggleBtn.textContent = mode === 'photo' ? '📷 照片模式' : '🐰 Emoji模式';
            }

            // 5. Context menu avatar badge
            const ctxAvatarBadge = document.getElementById('ctx-avatar-badge');
            if (ctxAvatarBadge) {
                ctxAvatarBadge.textContent = mode === 'photo' ? '照片' : 'Emoji';
            }
        }

        function toggleLockscreenAvatar() {
            const current = safeGetItem('sidebarAvatar', 'emoji');
            const next = current === 'photo' ? 'emoji' : 'photo';
            if (typeof window.setSidebarAvatar === 'function') {
                window.setSidebarAvatar(next);
            } else {
                safeSetItem('sidebarAvatar', next);
                updateLockscreenAvatar(next);
            }
            showToast(next === 'photo' ? '🐰 已切换为兔可可写真照片头像' : '🐰 已切换为经典 Emoji 头像');
        }

        // --- EV Battery & Range Management ---
        let carBatteryData = {
            soc: 88,
            range: 535,
            standard: 'WLTP', // 'WLTP' or '实估' (Only these two options)
            mode: '🌱 标准节能',
            temp: 22
        };

        function saveCarBatteryData() {
            localStorage.setItem('car_soc', carBatteryData.soc);
            localStorage.setItem('car_range', carBatteryData.range);
            localStorage.setItem('car_range_standard', carBatteryData.standard);
            localStorage.setItem('car_drive_mode', carBatteryData.mode);
            localStorage.setItem('car_cabin_temp', carBatteryData.temp);
        }

        function quickCycleDriveMode() {
            const modes = ['🌱 标准节能', '⚡ 极速运动', '🛋️ 舒适惬意', '🚀 狂暴弹射'];
            const curIdx = modes.indexOf(carBatteryData.mode);
            const nextIdx = (curIdx + 1) % modes.length;
            carBatteryData.mode = modes[nextIdx];
            saveCarBatteryData();
            renderBatteryUI();
            showToast(`🚗 驾驶模式已切换: ${carBatteryData.mode}`);
        }

        function quickAdjustCabinTemp() {
            const temps = [22, 20, 24, 21.5];
            const curIdx = temps.indexOf(carBatteryData.temp);
            const nextIdx = (curIdx + 1) % temps.length;
            carBatteryData.temp = temps[nextIdx];
            saveCarBatteryData();
            renderBatteryUI();
            showToast(`❄️ 座舱温度已调节: ${carBatteryData.temp}°C`);
        }

        function loadBatteryData() {
            try {
                const s = localStorage.getItem('car_soc');
                if (s !== null) carBatteryData.soc = Math.max(0, Math.min(100, parseInt(s, 10)));
                const r = localStorage.getItem('car_range');
                if (r !== null) carBatteryData.range = Math.max(0, parseInt(r, 10));
                const std = localStorage.getItem('car_range_standard');
                if (std === 'WLTP' || std === '实估') carBatteryData.standard = std;
                const m = localStorage.getItem('car_drive_mode');
                if (m) carBatteryData.mode = m;
                const t = localStorage.getItem('car_cabin_temp');
                if (t !== null) carBatteryData.temp = parseInt(t, 10);
            } catch(e) {}
            renderBatteryUI();
        }

        function renderBatteryUI() {
            // Update numbers
            const socEl = document.getElementById('car-soc-num');
            const rangeEl = document.getElementById('car-range-num');
            const topBatEl = document.getElementById('car-top-battery-txt');
            const fillEl = document.getElementById('car-battery-fill');
            const modeEl = document.getElementById('car-drive-mode');
            const tempEl = document.getElementById('car-temp-status');
            const rangeTypeEl = document.getElementById('car-range-type-label');

            if (socEl) socEl.textContent = carBatteryData.soc;
            if (rangeEl) rangeEl.textContent = carBatteryData.range;
            if (rangeTypeEl) rangeTypeEl.textContent = `${carBatteryData.standard} 预估续航`;
            if (topBatEl) topBatEl.textContent = `🔋 ${carBatteryData.soc}% · ${carBatteryData.range} km (${carBatteryData.standard})`;
            if (modeEl) modeEl.textContent = carBatteryData.mode;
            if (tempEl) tempEl.textContent = `🌤️ ${carBatteryData.temp}°C / 舒适`;

            if (fillEl) {
                fillEl.style.width = carBatteryData.soc + '%';
                fillEl.classList.remove('low', 'mid');
                if (carBatteryData.soc < 20) fillEl.classList.add('low');
                else if (carBatteryData.soc < 50) fillEl.classList.add('mid');
            }
        }

        function openBatteryModal() {
            closeMenuModal();
            document.getElementById('input-car-soc').value = carBatteryData.soc;
            document.getElementById('slider-car-soc').value = carBatteryData.soc;
            document.getElementById('battery-slider-val').textContent = carBatteryData.soc + '%';
            document.getElementById('input-car-range').value = carBatteryData.range;
            document.getElementById('range-display-preview').textContent = `${carBatteryData.range} km (${carBatteryData.standard})`;
            document.getElementById('select-car-mode').value = carBatteryData.mode;
            document.getElementById('input-car-temp').value = carBatteryData.temp;
            updateRangeStandardButtons(carBatteryData.standard);
            document.getElementById('car-battery-modal').classList.add('active');
        }

        function closeBatteryModal() {
            document.getElementById('car-battery-modal').classList.remove('active');
            window.scrollTo(0, 0);
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
        }

        function selectRangeStandard(std) {
            carBatteryData.standard = (std === '实估') ? '实估' : 'WLTP';
            updateRangeStandardButtons(carBatteryData.standard);
            updateRangePreview(document.getElementById('input-car-range').value);
        }

        function updateRangeStandardButtons(std) {
            document.querySelectorAll('.range-type-btn').forEach(btn => {
                btn.classList.remove('active');
                btn.style.borderColor = '';
                btn.style.color = '';
            });
            const activeId = (std === '实估') ? 'range-type-est' : 'range-type-wltp';
            const active = document.getElementById(activeId);
            if (active) {
                active.classList.add('active');
            }
        }

        function syncBatterySlider(val) {
            const num = Math.max(0, Math.min(100, parseInt(val, 10) || 0));
            document.getElementById('slider-car-soc').value = num;
            document.getElementById('battery-slider-val').textContent = num + '%';
        }

        function syncBatteryInput(val) {
            document.getElementById('input-car-soc').value = val;
            document.getElementById('battery-slider-val').textContent = val + '%';
        }

        function quickSetSoc(pct) {
            syncBatteryInput(pct);
            syncBatterySlider(pct);
        }

        function updateRangePreview(val) {
            document.getElementById('range-display-preview').textContent = `${val || 0} km (${carBatteryData.standard})`;
        }

        function stepRange(delta) {
            const el = document.getElementById('input-car-range');
            let current = parseInt(el.value, 10) || 0;
            current = Math.max(0, current + delta);
            el.value = current;
            updateRangePreview(current);
        }

        function quickSetRange(val) {
            const el = document.getElementById('input-car-range');
            el.value = val;
            updateRangePreview(val);
        }

        function saveBatteryModalData() {
            const soc = Math.max(0, Math.min(100, parseInt(document.getElementById('input-car-soc').value, 10) || 0));
            const range = Math.max(0, parseInt(document.getElementById('input-car-range').value, 10) || 0);
            const mode = document.getElementById('select-car-mode').value;
            const temp = parseInt(document.getElementById('input-car-temp').value, 10) || 22;

            carBatteryData = {
                soc,
                range,
                standard: carBatteryData.standard,
                mode,
                temp
            };
            localStorage.setItem('car_soc', soc);
            localStorage.setItem('car_range', range);
            localStorage.setItem('car_range_standard', carBatteryData.standard);
            localStorage.setItem('car_drive_mode', mode);
            localStorage.setItem('car_cabin_temp', temp);

            renderBatteryUI();
            closeBatteryModal();
            showToast(`✓ 车辆动力能耗已更新 (${carBatteryData.standard} 标准)！`);
        }

        // --- Wallpaper Engine ---
        // b64+parts: 壁纸以 base64 文本分片存储(绕开二进制上传限制), 前端并行下载分片后解码显示
        const BUILTIN_WALLPAPERS = [
        {
                "id": "purple_rabbit_et5t",
                "name": "紫兔子 × Muse · 雪山日出",
                "file": "wallpaper/purple-rabbit-et5t.min.b64",
                "b64": true,
                "parts": 7,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 826537,
                "edgeColors": {
                        "dominant": "rgb(152,137,148)",
                        "dominantRgb": "152,137,148",
                        "top": "rgb(99,110,146)",
                        "topRgb": "99,110,146",
                        "bottom": "rgb(113,100,116)",
                        "bottomRgb": "113,100,116",
                        "left": "rgb(119,125,152)",
                        "leftRgb": "119,125,152",
                        "right": "rgb(158,135,138)",
                        "rightRgb": "158,135,138"
                },
                "theme": "snow"
        },
        {
                "id": "et5t_coast_sunset",
                "name": "紫兔子 × Muse · 海岸黄昏",
                "file": "wallpaper/et5t_coast_sunset.min.b64",
                "b64": true,
                "parts": 6,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 517450,
                "theme": "coast",
                "angle": "后45°",
                "edgeColors": {
                        "dominant": "rgb(158,128,121)",
                        "dominantRgb": "158,128,121",
                        "top": "rgb(147,139,164)",
                        "topRgb": "147,139,164",
                        "bottom": "rgb(83,61,53)",
                        "bottomRgb": "83,61,53",
                        "left": "rgb(108,113,145)",
                        "leftRgb": "108,113,145",
                        "right": "rgb(191,137,92)",
                        "rightRgb": "191,137,92"
                }
        },
        {
                "id": "et5t_city_neon",
                "name": "紫兔子 × Muse · 城市夜景",
                "file": "wallpaper/et5t_city_neon.min.b64",
                "b64": true,
                "parts": 5,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 447103,
                "theme": "city",
                "angle": "前45°低角度",
                "edgeColors": {
                        "dominant": "rgb(49,56,92)",
                        "dominantRgb": "49,56,92",
                        "top": "rgb(6,28,65)",
                        "topRgb": "6,28,65",
                        "bottom": "rgb(51,51,74)",
                        "bottomRgb": "51,51,74",
                        "left": "rgb(0,18,45)",
                        "leftRgb": "0,18,45",
                        "right": "rgb(121,89,122)",
                        "rightRgb": "121,89,122"
                }
        },
        {
                "id": "et5t_sakura",
                "name": "紫兔子 × Muse · 樱花公路",
                "file": "wallpaper/et5t_sakura.min.b64",
                "b64": true,
                "parts": 9,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 720361,
                "theme": "sakura",
                "angle": "正侧面",
                "edgeColors": {
                        "dominant": "rgb(196,167,167)",
                        "dominantRgb": "196,167,167",
                        "top": "rgb(201,176,184)",
                        "topRgb": "201,176,184",
                        "bottom": "rgb(178,139,119)",
                        "bottomRgb": "178,139,119",
                        "left": "rgb(218,203,207)",
                        "leftRgb": "218,203,207",
                        "right": "rgb(159,122,108)",
                        "rightRgb": "159,122,108"
                }
        },
        {
                "id": "et5t_star_camp",
                "name": "紫兔子 × Muse · 星空露营",
                "file": "wallpaper/et5t_star_camp.min.b64",
                "b64": true,
                "parts": 9,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 752927,
                "theme": "star",
                "angle": "后45°低机位",
                "edgeColors": {
                        "dominant": "rgb(41,49,90)",
                        "dominantRgb": "41,49,90",
                        "top": "rgb(7,26,66)",
                        "topRgb": "7,26,66",
                        "bottom": "rgb(20,24,32)",
                        "bottomRgb": "20,24,32",
                        "left": "rgb(11,30,72)",
                        "leftRgb": "11,30,72",
                        "right": "rgb(40,39,54)",
                        "rightRgb": "40,39,54"
                }
        },
        {
                "id": "et5t_sand_drift",
                "name": "紫兔子 × Muse · 沙地漂移",
                "file": "wallpaper/et5t_sand_drift.min.b64",
                "b64": true,
                "parts": 6,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 517319,
                "theme": "sand",
                "angle": "后45°漂移",
                "edgeColors": {
                        "dominant": "rgb(178,129,107)",
                        "dominantRgb": "178,129,107",
                        "top": "rgb(150,135,160)",
                        "topRgb": "150,135,160",
                        "bottom": "rgb(131,75,46)",
                        "bottomRgb": "131,75,46",
                        "left": "rgb(136,110,123)",
                        "leftRgb": "136,110,123",
                        "right": "rgb(208,137,85)",
                        "rightRgb": "208,137,85"
                }
        },
        {
                "id": "et5t_dune_rally",
                "name": "紫兔子 × Muse · 沙丘拉力",
                "file": "wallpaper/et5t_dune_rally.min.b64",
                "b64": true,
                "parts": 5,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 422879,
                "theme": "sand",
                "angle": "前45°",
                "edgeColors": {
                        "dominant": "rgb(187,156,139)",
                        "dominantRgb": "187,156,139",
                        "top": "rgb(162,162,182)",
                        "topRgb": "162,162,182",
                        "bottom": "rgb(155,101,64)",
                        "bottomRgb": "155,101,64",
                        "left": "rgb(162,148,150)",
                        "leftRgb": "162,148,150",
                        "right": "rgb(213,168,130)",
                        "rightRgb": "213,168,130"
                }
        },
        {
                "id": "et5t_rally_track",
                "name": "紫兔子 × Muse · 拉力赛道",
                "file": "wallpaper/et5t_rally_track.min.b64",
                "b64": true,
                "parts": 8,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 709757,
                "theme": "rally",
                "angle": "低角度弯道",
                "edgeColors": {
                        "dominant": "rgb(145,130,126)",
                        "dominantRgb": "145,130,126",
                        "top": "rgb(173,178,198)",
                        "topRgb": "173,178,198",
                        "bottom": "rgb(130,96,72)",
                        "bottomRgb": "130,96,72",
                        "left": "rgb(142,145,159)",
                        "leftRgb": "142,145,159",
                        "right": "rgb(122,92,72)",
                        "rightRgb": "122,92,72"
                }
        },
        {
                "id": "et5t_rally_paddock",
                "name": "紫兔子 × Muse · 拉力维修区",
                "file": "wallpaper/et5t_rally_paddock.min.b64",
                "b64": true,
                "parts": 7,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 575891,
                "theme": "dusk",
                "angle": "后45°黄昏",
                "edgeColors": {
                        "dominant": "rgb(141,107,113)",
                        "dominantRgb": "141,107,113",
                        "top": "rgb(127,112,164)",
                        "topRgb": "127,112,164",
                        "bottom": "rgb(69,48,41)",
                        "bottomRgb": "69,48,41",
                        "left": "rgb(93,85,124)",
                        "leftRgb": "93,85,124",
                        "right": "rgb(142,102,86)",
                        "rightRgb": "142,102,86"
                }
        }
];

        // 默认壁纸: 紫兔子 × Muse · 雪山日出 (2026-12-20 用户指定)
        const WP_DEFAULT_ID = 'purple_rabbit_et5t';
        const WP_DEFAULT_MIGRATION = '2026-12-23-muse-only-wallpapers';
        let allWallpapers = [...BUILTIN_WALLPAPERS];
        let currentWallpaperIdx = Math.max(0, BUILTIN_WALLPAPERS.findIndex(w => w.id === WP_DEFAULT_ID));

        // 一次性迁移: 旧版本存的序号在新版本首次启动时重置为新默认;
        // 标记写入后不再干预, 用户之后手动选哪张都尊重其选择。
        function applyDefaultWallpaperMigration() {
            try {
                if (localStorage.getItem('car_wp_default_migration') === WP_DEFAULT_MIGRATION) return false;
                const idx = allWallpapers.findIndex(w => w.id === WP_DEFAULT_ID);
                if (idx < 0) return false;
                currentWallpaperIdx = idx;
                localStorage.setItem('car_wp_current_idx', idx);
                localStorage.setItem('car_wp_default_migration', WP_DEFAULT_MIGRATION);
                return true;
            } catch (e) { return false; }
        }
        let displayTimer = null;
        let wallpaperTimer = null;

        function getCustomWallpapers() {
            try {
                return JSON.parse(safeGetItem('car_custom_wallpapers', '[]'));
            } catch(e) { return []; }
        }

        function saveCustomWallpapers(list) {
            safeSetItem('car_custom_wallpapers', JSON.stringify(list));
        }

        function fetchWallpaperManifest(showNotice) {
            fetch('wallpaper/manifest.json?t=' + Date.now())
                .then(r => r.json())
                .then(data => {
                    if (data && Array.isArray(data.wallpapers) && data.wallpapers.length > 0) {
                        const map = new Map();
                        // Put scanned manifest wallpapers first
                        data.wallpapers.forEach(w => map.set(w.file, w));
                        // Merge builtin fallbacks
                        BUILTIN_WALLPAPERS.forEach(w => { if (!map.has(w.file)) map.set(w.file, w); });
                        // Merge user custom
                        getCustomWallpapers().forEach(w => map.set(w.file, w));
                        allWallpapers = Array.from(map.values());
                    } else {
                        fallbackWallpapers();
                    }
                    applyDefaultWallpaperMigration();
                    if (currentWallpaperIdx >= allWallpapers.length) currentWallpaperIdx = 0;
                    renderWallpaperUI();
                    applyCurrentWallpaper();
                    if (showNotice) showToast(`✓ 已检测到 ${allWallpapers.length} 张壁纸`);
                })
                .catch(err => {
                    fallbackWallpapers();
                    applyDefaultWallpaperMigration();
                    if (currentWallpaperIdx >= allWallpapers.length) currentWallpaperIdx = 0;
                    renderWallpaperUI();
                    applyCurrentWallpaper();
                    if (showNotice) showToast(`已加载默认壁纸库 (${allWallpapers.length} 张)`);
                });
        }

        function fallbackWallpapers() {
            const map = new Map();
            BUILTIN_WALLPAPERS.forEach(w => map.set(w.file, w));
            getCustomWallpapers().forEach(w => map.set(w.file, w));
            allWallpapers = Array.from(map.values());
        }
        // 模糊占位图 (blur-up): 弱网下先显示低清模糊图, 避免黑屏
        const WP_PLACEHOLDER = {"wallpaper/purple-rabbit-et5t.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAeADADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDLSDParEdtntVuK3z2rQgtM44rtckjBRbKENmW7VoQWA6EVp21kMDjFQ3d+lm/lOnkP5gUPMuVZe5GD/PFc0qrk7ROmFK2rGLpJYbsYApBpwDcJn8K2zd2MURLTIx27gAetc/qHifygRbwKMevJrBTnLY1cYrctQWSqPmx+PFWVks4DhpAT6LzXI/2rK0gjbMhP944pwmlmfYz7Rg/KgwPz703Fv4mJNL4Ub+qeJbezs5PsqBpsYTdyM++K4ImZLWa6klVlUlio4Oc9s5zWjeRARmGUlpH5yp2gf1NZcOl72KSXMrDOCueDWkIODvEl1O5snUrWeySZCRtwrHJwfoKm0kxXS3D3kPlIGAQLkBxjuDUNnpcNmwaFEYom75+ePSraymRNgVGOeAwIA/Wocdb3LUm1qf/2Q==", "wallpaper/et5t_coast_sunset.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwBtva57Vq2un7iMjiqcerWES5CyN/wHFTDxNCkTSLEoAHHzck+lXVry+yi6dGPVmxBbwEtCGUsvVRyRVgWSBC4UKF6lua4VNav2votQklt4mlUxlc4JGemOc1eTxIGaSHaZCVJLeYFQc9zXBVc+jOyCicxDM7sE4A9QKfMNkbHrnjmiiumTblqcsUlEiis4c5bc+AcbmJpJnLAxnAQdgMUUVE9yo7H/2Q==", "wallpaper/et5t_city_neon.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDzoDmpoo97hR3piD5vWtTTVhUNLKPkQgH3zXWrLcws3oT2WjvI/wAy528lT3GKuvoyzx4Py7ctuxkAY5/HIp9xeW0b2+8gQy8hUJyuPerDXS3VwLS0LfMCd/mH8v1zTqVopWijajRS1kcVGxDcVesh5lvco3TYDRRWfQzW5oXtjbxaLZ3aKfNkdlYk54GMVYsJniNqy43bScn8aKKhbo6aW/8AXc//2Q==", "wallpaper/et5t_sakura.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDs5IA3aoBCy8VcN5bt0f8ASqd9qVvb27yFgu1c8kCm6llZlqnd3RHKqqAOpFZlzhmYncAo6rVP+171pTJJJbeWVyFXk/WqVxqTz3HkqkiggEOBlTmsXf4joTsrGhY3E10ZhI5AQkALxn8etKsgu7WaOeONk37SCvUUUVnJiiRiK3hhPlWsKY9F6/X1pLhVj05p41VWZyp2gAYx7UUUN6GjP//Z", "wallpaper/et5t_star_camp.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDhrUDPKg5GOavjTVMRkVWZAOT6VXhFsp5mGa0Le8htwVWXfuH3R0P516KSsc61djNlsypzjANV3gPYVrWztJIFnVEDg7SPmA96SWAxCVbvzDtHDRjCg9vrWM61OKNlRkYURy2KlY4U4+lFFYybEhYpHjyEYjI696kkuJWjALkgDgGiis5Fpn//2Q==", "wallpaper/et5t_sand_drift.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCO3td3atW107cRleKqw6naIPljkYj2xU02tqsR3Zh2jdheS3t+NRWxrekUdNPCW1kzais0CbCOKlFkgQuFVQvdua41fEuoJCs0rxKjkjZ/Ef19KnTU3uZHg+0yqChcuTlCPTPY1xVHVtdnTCMXojNWQogKhfxFULlmu5WeV2BPHynGKKKqG4qmxPbWkSr0Zto43HNOkwF8gKqx4zgDGaKKUnqOK90//9k=", "wallpaper/et5t_dune_rally.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC5Ba+1aEFnntSx3NhGcNOtXBf2scDyrkqik5IwD7ZNKpi49DSGGl1HwWikcYI6cVcitlBHy8+9efJqupiR57KWUvIWdYlXagJ55zWla6xrSqz3Lr8y8LkZB/KuepU8zeNPsZct3KXH3QR0IFTSu7RLJJIznPRjkUUVgkkkbN3bFSaVUkKyMMdhTnMjlczS/MP71FFDQ0f/2Q==", "wallpaper/et5t_rally_track.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDctLJ1wGAwfQ9K04bdYkLOxCDnc2OlYUHiRZjstLJmkIzknI/SqurDVbyCSe6cJbxDIjTjOa0qVkKFNvYvat4st4Iyump58uBtcjgfhXEX9/dapcMZ5XkzycDPTmrKSpAsIM4ZnXBjEYZR7mr1vPMJ0YQRx24JLK6DJ44x3Fc0p32N1SXUW2naGzLRKqE8/KMCoZJp7lvIkuJfLPJAPX60UVlE1ew5IIbVcwxqDnqeTUM0j7c7jnZu/XFFFDA//9k=", "wallpaper/et5t_rally_paddock.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwChb2ue1a1rpu8jK8Vmw6tZwKSySkj/AGcVZXxQzQsbS2UFR3OfpW9bFWXuo0p0V1Z0EOmxqu1sY/WnPHY26F3miTHTLAn8hXHtq17cmF7u4jQz5TGPTPYex61UluokuhAxlmBY+YN+Ao7/AHe9cUpTb1Z1KyWxTnY20qQR42kBssAT09acLqXyJUz8rDkUUUQ+Ey+0UYIFchpGdyvTLHinyTO2VzgY7d6KKuZnHY//2Q=="};
        // --- High-Speed Wallpaper Engine with IndexedDB Local Caching (Optimized for China Network) ---
        const WP_DB_NAME = 'bcos_wp_cache_v2';
        const WP_STORE = 'blobs';

        function openWallpaperDB() {
            return new Promise((resolve) => {
                if (!('indexedDB' in window)) return resolve(null);
                try {
                    const req = indexedDB.open(WP_DB_NAME, 1);
                    req.onupgradeneeded = (e) => {
                        const db = e.target.result;
                        if (!db.objectStoreNames.contains(WP_STORE)) {
                            db.createObjectStore(WP_STORE);
                        }
                    };
                    req.onsuccess = (e) => resolve(e.target.result);
                    req.onerror = () => resolve(null);
                } catch(e) { resolve(null); }
            });
        }

        async function getStoredWallpaperBlob(fileKey) {
            try {
                const db = await openWallpaperDB();
                if (!db) return null;
                return new Promise((res) => {
                    const tx = db.transaction(WP_STORE, 'readonly');
                    const req = tx.objectStore(WP_STORE).get(fileKey);
                    req.onsuccess = () => res(req.result || null);
                    req.onerror = () => res(null);
                });
            } catch(e) { return null; }
        }

        async function storeWallpaperBlob(fileKey, blob) {
            try {
                const db = await openWallpaperDB();
                if (!db) return;
                const tx = db.transaction(WP_STORE, 'readwrite');
                tx.objectStore(WP_STORE).put(blob, fileKey);
            } catch(e) {}
        }

        // 已预加载的壁纸集合 (轮播切换零等待)
        const wpPreloaded = new Set();
        // 已解码壁纸的 objectURL 缓存: file -> objectURL, 避免重复下载/解码
        const wpBlobCache = window.wpBlobCache || (window.wpBlobCache = {});
        // base64 文本 -> JPEG Blob
        function b64ToJpegBlob(b64Text) {
            try {
                const bin = atob(b64Text.replace(/\s+/g, ''));
                const bytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                return new Blob([bytes], { type: 'image/jpeg' });
            } catch(e) {
                console.warn('b64ToJpegBlob decode error:', e);
                return new Blob([], { type: 'image/jpeg' });
            }
        }
        let wpLoadToken = 0; // 防竞态: 快速切换壁纸时只保留最后一次请求
        let wpAbortCtrl = null; // 取消上一次未完成的壁纸下载

        // 统一壁纸数据加载, 返回 Promise<Blob>
        // ① 先读本地 IndexedDB 缓存 (零网络等待, 离线秒开)
        // ② 无本地缓存则进行并行分片下载, 支持弱网自动重试
        // ③ 下载完成后静默存入 IndexedDB
        async function loadWallpaperBlob(cur, signal, onProgress) {
            try {
                const cached = await getStoredWallpaperBlob(cur.file);
                if (cached && (cached instanceof Blob || cached instanceof File)) {
                    if (onProgress) onProgress(cached.size, cached.size);
                    return cached;
                }
            } catch(e) {}

            const fetchOpts = signal ? { signal } : {};
            if (cur.b64 && cur.parts) {
                const total = cur.size || 0;
                const partLoaded = new Array(cur.parts).fill(0);
                const report = () => {
                    const sum = partLoaded.reduce((a, b) => a + b, 0);
                    if (onProgress) onProgress(sum, total);
                };
                const jobs = [];
                for (let i = 1; i <= cur.parts; i++) {
                    const idx = i - 1;
                    const url = cur.file + '.p' + i;
                    const fetchPart = async (attempt = 0) => {
                        try {
                            const resp = await fetch(url, fetchOpts);
                            if (!resp.ok) throw new Error('HTTP ' + resp.status);
                            if (!resp.body) {
                                const t = await resp.text();
                                partLoaded[idx] = t.length;
                                report();
                                return t;
                            }
                            const reader = resp.body.getReader();
                            const chunks = [];
                            const dec = new TextDecoder();
                            while (true) {
                                const { done, value } = await reader.read();
                                if (done) break;
                                chunks.push(value);
                                partLoaded[idx] += value.length;
                                report();
                            }
                            let s = '';
                            chunks.forEach(ch => { s += dec.decode(ch, { stream: true }); });
                            return s + dec.decode();
                        } catch(err) {
                            if (attempt < 2 && (!signal || !signal.aborted)) {
                                await new Promise(r => setTimeout(r, 600));
                                return fetchPart(attempt + 1);
                            }
                            throw err;
                        }
                    };
                    jobs.push(fetchPart());
                }
                const texts = await Promise.all(jobs);
                const blob = b64ToJpegBlob(texts.join(''));
                storeWallpaperBlob(cur.file, blob);
                return blob;
            }
            return fetch(cur.file, fetchOpts).then(resp => {
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                const total = parseInt(resp.headers.get('Content-Length') || '0', 10);
                if (!resp.body || !total) return resp.blob();
                const reader = resp.body.getReader();
                const chunks = [];
                let loaded = 0;
                const pump = () => reader.read().then(({ done, value }) => {
                    if (done) {
                        const b = new Blob(chunks, { type: resp.headers.get('Content-Type') || 'image/jpeg' });
                        storeWallpaperBlob(cur.file, b);
                        return b;
                    }
                    chunks.push(value);
                    loaded += value.length;
                    if (onProgress) onProgress(loaded, total);
                    return pump();
                });
                return pump();
            });
        }

        function updateWallpaperBadge(text) {
            const badge = document.getElementById('car-wp-badge-txt');
            if (badge) badge.textContent = text;
            const wpStatus = document.getElementById('car-wp-status');
            if (wpStatus) wpStatus.textContent = text;
        }

        function syncAmbientWallpaper(bgUrl, wpObj) {
            const amb = document.getElementById('car-wallpaper-ambient');
            if (!amb) return;
            if (bgUrl) amb.style.backgroundImage = bgUrl;
            const cur = wpObj || (typeof allWallpapers !== 'undefined' && allWallpapers[currentWallpaperIdx]);
            if (cur && cur.edgeColors) {
                const dom = cur.edgeColors.dominant || '#0d121d';
                const domRgb = cur.edgeColors.dominantRgb || dom.replace(/[^0-9,]/g, '') || '13,18,29';
                const top = cur.edgeColors.top || dom;
                const topRgb = cur.edgeColors.topRgb || top.replace(/[^0-9,]/g, '') || domRgb;
                const bot = cur.edgeColors.bottom || dom;
                const botRgb = cur.edgeColors.bottomRgb || bot.replace(/[^0-9,]/g, '') || domRgb;
                const left = cur.edgeColors.left || dom;
                const leftRgb = cur.edgeColors.leftRgb || left.replace(/[^0-9,]/g, '') || domRgb;
                const right = cur.edgeColors.right || dom;
                const rightRgb = cur.edgeColors.rightRgb || right.replace(/[^0-9,]/g, '') || domRgb;

                amb.style.setProperty('--wp-edge-dominant', dom);
                amb.style.setProperty('--wp-edge-dominant-rgb', domRgb);
                amb.style.setProperty('--wp-edge-top', top);
                amb.style.setProperty('--wp-edge-top-rgb', topRgb);
                amb.style.setProperty('--wp-edge-bottom', bot);
                amb.style.setProperty('--wp-edge-bottom-rgb', botRgb);
                amb.style.setProperty('--wp-edge-left', left);
                amb.style.setProperty('--wp-edge-left-rgb', leftRgb);
                amb.style.setProperty('--wp-edge-right', right);
                amb.style.setProperty('--wp-edge-right-rgb', rightRgb);
            } else {
                amb.style.removeProperty('--wp-edge-dominant');
                amb.style.removeProperty('--wp-edge-dominant-rgb');
                amb.style.removeProperty('--wp-edge-top');
                amb.style.removeProperty('--wp-edge-top-rgb');
                amb.style.removeProperty('--wp-edge-bottom');
                amb.style.removeProperty('--wp-edge-bottom-rgb');
                amb.style.removeProperty('--wp-edge-left');
                amb.style.removeProperty('--wp-edge-left-rgb');
                amb.style.removeProperty('--wp-edge-right');
                amb.style.removeProperty('--wp-edge-right-rgb');
            }
            const fit = typeof getWallpaperFit === 'function' ? getWallpaperFit() : 'smart';
            if (fit === 'smart') {
                const smartRes = typeof computeSmartWallpaperFit === 'function' ? computeSmartWallpaperFit(cur) : { isContain: false };
                amb.classList.toggle('active', smartRes.isContain);
            } else if (fit === 'fit' || fit === 'center') {
                amb.classList.add('active');
            } else {
                amb.classList.remove('active');
            }
        }

        // 国内网络优化: ①模糊占位先行(无黑屏) ②分片并行下载+实时进度 ③预加载下一张(切换零等待) ④SW 离线缓存

        // --- 壁纸主题适配 (2026-12-23): 每张壁纸一套玻璃色调/文字对比, 切换壁纸同步切换 ---
        const WP_THEMES = {
            snow:   { glass:'34,30,46',    glassA:0.30, tint:'255,244,230', border:'255,236,214', accent:'#ffc48c', text:'#ffffff', sub:'rgba(255,240,224,0.82)' },
            coast:  { glass:'46,28,24',    glassA:0.32, tint:'255,214,170', border:'255,205,160', accent:'#ffb066', text:'#ffffff', sub:'rgba(255,232,214,0.85)' },
            city:   { glass:'10,14,38',    glassA:0.42, tint:'150,190,255', border:'140,200,255', accent:'#6ee7ff', text:'#f2f7ff', sub:'rgba(190,220,255,0.82)' },
            sakura: { glass:'58,34,48',    glassA:0.30, tint:'255,214,228', border:'255,205,224', accent:'#ffb7d1', text:'#ffffff', sub:'rgba(255,236,244,0.88)' },
            sand:   { glass:'62,38,18',    glassA:0.34, tint:'255,220,170', border:'255,210,150', accent:'#ffbe78', text:'#ffffff', sub:'rgba(255,238,214,0.88)' },
            rally:  { glass:'30,34,44',    glassA:0.38, tint:'255,200,170', border:'255,190,160', accent:'#ff9d6e', text:'#ffffff', sub:'rgba(255,230,214,0.86)' },
            forest: { glass:'14,40,30',    glassA:0.38, tint:'190,240,205', border:'170,230,190', accent:'#8fe3ae', text:'#f2fff6', sub:'rgba(205,245,220,0.86)' },
            ice:    { glass:'24,44,66',    glassA:0.36, tint:'205,235,255', border:'190,225,255', accent:'#a8dcff', text:'#ffffff', sub:'rgba(220,242,255,0.88)' },
            field:  { glass:'52,42,16',    glassA:0.34, tint:'255,240,190', border:'255,230,170', accent:'#ffd76e', text:'#ffffff', sub:'rgba(255,246,214,0.88)' },
            dusk:   { glass:'36,26,58',    glassA:0.38, tint:'255,205,190', border:'240,200,220', accent:'#ffb59d', text:'#ffffff', sub:'rgba(255,232,224,0.86)' },
            star:   { glass:'8,14,40',     glassA:0.40, tint:'170,200,255', border:'160,190,255', accent:'#9db8ff', text:'#f4f7ff', sub:'rgba(200,216,255,0.84)' }
        };
        function applyWallpaperTheme(cur) {
            const t = WP_THEMES[(cur && cur.theme) || 'snow'] || WP_THEMES.snow;
            const root = document.getElementById('car-root') || document.getElementById('bcos-car-lockscreen') || document.body;
            if (!root) return;
            root.dataset.wpTheme = (cur && cur.theme) || 'snow';
            const s = root.style;
            s.setProperty('--wp-glass-rgb', t.glass);
            s.setProperty('--wp-glass-alpha', t.glassA);
            s.setProperty('--wp-tint-rgb', t.tint);
            s.setProperty('--wp-border-rgb', t.border);
            s.setProperty('--wp-accent', t.accent);
            s.setProperty('--wp-text', t.text);
            s.setProperty('--wp-text-sub', t.sub);
        }
        function applyCurrentWallpaper() {
            const mode = localStorage.getItem('car_wp_mode') || 'slideshow';
            const layer = document.getElementById('car-wallpaper-layer');
            const badge = document.getElementById('car-wp-badge-txt');
            if (!layer) return;

            if (mode === 'theme' || allWallpapers.length === 0) {
                layer.classList.remove('active');
                layer.classList.remove('wp-loading');
                const amb = document.getElementById('car-wallpaper-ambient');
                if (amb) amb.classList.remove('active');
                updateWallpaperBadge('🎨 纯净座舱');
                return;
            }

            if (currentWallpaperIdx >= allWallpapers.length) currentWallpaperIdx = 0;
            const cur = allWallpapers[currentWallpaperIdx];
            if (!cur) return;
            applyWallpaperTheme(cur);

            // 取消上一次未完成的下载, 只保留最后一次请求
            if (wpAbortCtrl) { try { wpAbortCtrl.abort(); } catch (e) {} }
            const ctrl = new AbortController();
            wpAbortCtrl = ctrl;
            const token = ++wpLoadToken;
            applyWallpaperFit(getWallpaperFit(), cur);

            // 缓存命中: 直接平滑显示，绝不闪现占位图或loading微光，彻底杜绝发抽搐
            if (wpBlobCache[cur.file]) {
                layer.classList.remove('wp-loading');
                layer.style.backgroundImage = `url("${wpBlobCache[cur.file]}")`;
                layer.classList.add('active');
                syncAmbientWallpaper(layer.style.backgroundImage, cur);
                updateWallpaperBadge(`🖼️ ${cur.name}`);
                highlightActiveThumbnail();
                wpPreloaded.add(cur.file);
                preloadNextWallpaper();
                return;
            }

            // ① 仅在未缓存时才显示模糊占位图与微光进度
            const ph = WP_PLACEHOLDER[cur.file];
            if (ph) {
                layer.style.backgroundImage = `url("${ph}")`;
                layer.classList.add('active');
                syncAmbientWallpaper(layer.style.backgroundImage, cur);
            }
            layer.classList.add('wp-loading');
            updateWallpaperBadge(`🖼️ ${cur.name} · 0%`);

            // ② 下载壁纸数据, 实时显示进度
            loadWallpaperBlob(cur, ctrl.signal, (loaded, total) => {
                if (token !== wpLoadToken) return;
                const txt = total > 0
                    ? `🖼️ ${cur.name} · ${Math.min(99, Math.round(loaded / total * 100))}%`
                    : `🖼️ ${cur.name} · ${Math.round(loaded / 1024)}KB`;
                updateWallpaperBadge(txt);
            }).then(blob => {
                if (token !== wpLoadToken || ctrl.signal.aborted) return;
                const objUrl = URL.createObjectURL(blob);
                wpBlobCache[cur.file] = objUrl; // 缓存解码结果
                showWallpaperBlob(layer, badge, cur, token, objUrl);
            }).catch(err => {
                if (ctrl.signal.aborted || token !== wpLoadToken) return;
                // 下载失败 (如用户添加的跨域 URL 无 CORS 头或 file:// 协议): 回退 Image 或本地占位图
                console.warn('Wallpaper fetch failed, fallback to direct Image/placeholder:', cur.file, err);
                const placeholder = WP_PLACEHOLDER[cur.file];
                if (cur.b64 && placeholder) {
                    layer.style.backgroundImage = `url("${placeholder}")`;
                    layer.classList.remove('wp-loading');
                    layer.classList.add('active');
                    syncAmbientWallpaper(layer.style.backgroundImage, cur);
                    updateWallpaperBadge(`🖼️ ${cur.name}`);
                    highlightActiveThumbnail();
                    return;
                }
                const img = new Image();
                img.onload = () => {
                    if (token !== wpLoadToken) return;
                    layer.style.backgroundImage = `url("${cur.file}")`;
                    layer.classList.remove('wp-loading');
                    layer.classList.add('active');
                    syncAmbientWallpaper(layer.style.backgroundImage, cur);
                    updateWallpaperBadge(`🖼️ ${cur.name}`);
                    highlightActiveThumbnail();
                    wpPreloaded.add(cur.file);
                    preloadNextWallpaper();
                };
                img.onerror = () => {
                    layer.classList.remove('wp-loading');
                    if (placeholder) {
                        layer.style.backgroundImage = `url("${placeholder}")`;
                        layer.classList.add('active');
                        syncAmbientWallpaper(layer.style.backgroundImage, cur);
                    }
                    updateWallpaperBadge(`🖼️ ${cur.name}`);
                };
                img.src = cur.file;
            });
        }

        // 把解码后的壁纸显示到锁屏层 (带淡入)
        function showWallpaperBlob(layer, badge, cur, token, objUrl) {
            if (token !== wpLoadToken) return;
            layer.style.backgroundImage = `url("${objUrl}")`;
            layer.classList.remove('wp-loading');
            layer.classList.add('active');
            syncAmbientWallpaper(layer.style.backgroundImage, cur);
            updateWallpaperBadge(`🖼️ ${cur.name}`);
            highlightActiveThumbnail();
            wpPreloaded.add(cur.file);
            preloadNextWallpaper();
        }

        // 后台静默预加载下一张壁纸: 轮播切换时零等待
        function preloadNextWallpaper() {
            if (allWallpapers.length <= 1) return;
            const next = allWallpapers[(currentWallpaperIdx + 1) % allWallpapers.length];
            if (!next || wpPreloaded.has(next.file) || wpBlobCache[next.file]) return;
            if (next.b64 && next.parts) {
                // b64 分片壁纸: 后台下载分片并解码缓存, 切换时直接可用
                loadWallpaperBlob(next, null, null).then(blob => {
                    wpBlobCache[next.file] = URL.createObjectURL(blob);
                    wpPreloaded.add(next.file);
                }).catch(() => {});
                return;
            }
            const img = new Image();
            img.onload = () => wpPreloaded.add(next.file);
            img.onerror = () => {};
            img.src = next.file;
        }

        function nextWallpaper(isUserAction) {
            if (!isUserAction && document.hidden) return;
            if (allWallpapers.length <= 1) return;
            currentWallpaperIdx = (currentWallpaperIdx + 1) % allWallpapers.length;
            localStorage.setItem('car_wp_current_idx', currentWallpaperIdx);
            applyCurrentWallpaper();
            if (isUserAction) showToast(`切换壁纸: ${allWallpapers[currentWallpaperIdx].name}`);
        }

        function prevWallpaper(isUserAction) {
            if (!isUserAction && document.hidden) return;
            if (allWallpapers.length <= 1) return;
            currentWallpaperIdx = (currentWallpaperIdx - 1 + allWallpapers.length) % allWallpapers.length;
            localStorage.setItem('car_wp_current_idx', currentWallpaperIdx);
            applyCurrentWallpaper();
            if (isUserAction) showToast(`切换壁纸: ${allWallpapers[currentWallpaperIdx].name}`);
        }

        function selectWallpaperByIdx(idx) {
            currentWallpaperIdx = idx;
            localStorage.setItem('car_wp_current_idx', currentWallpaperIdx);
            applyCurrentWallpaper();
            highlightActiveThumbnail();
            showToast(`已选择壁纸: ${allWallpapers[idx].name}`);
        }

        function setWallpaperMode(mode) {
            localStorage.setItem('car_wp_mode', mode);
            updateWallpaperModeButtons(mode);
            applyCurrentWallpaper();
            restartWallpaperTimer();
            showToast(`已设为: ${mode === 'slideshow' ? '📁 自动轮播' : (mode === 'single' ? '🖼️ 固定单张' : '🎨 纯净座舱')}`);
        }

        function updateWallpaperModeButtons(mode) {
            document.querySelectorAll('.wp-mode-btn').forEach(btn => {
                btn.classList.remove('active');
                btn.style.borderColor = '';
                btn.style.color = '';
            });
            const activeBtn = document.getElementById('wp-mode-' + mode);
            if (activeBtn) {
                activeBtn.classList.add('active');
            }
        }

        function updateWallpaperDim(val) {
            const pct = parseInt(val, 10);
            const overlay = document.getElementById('car-wallpaper-overlay');
            const lbl = document.getElementById('wp-dim-val');
            if (lbl) lbl.textContent = pct + '%';
            if (overlay) overlay.style.background = `rgba(5, 8, 17, ${pct / 100})`;
            localStorage.setItem('car_wp_dim', pct);
        }

        function updateWallpaperBlur(val) {
            const px = parseInt(val, 10);
            const overlay = document.getElementById('car-wallpaper-overlay');
            const lbl = document.getElementById('wp-blur-val');
            if (lbl) lbl.textContent = px + 'px';
            if (overlay) {
                overlay.style.backdropFilter = `blur(${px}px)`;
                overlay.style.webkitBackdropFilter = `blur(${px}px)`;
            }
            localStorage.setItem('car_wp_blur', px);
        }

        function changeWallpaperInterval(val) {
            localStorage.setItem('car_wp_interval', val);
            restartWallpaperTimer();
            showToast(`轮播间隔已改为: ${val} 分钟`);
        }

        function restartWallpaperTimer() {
            if (wallpaperTimer) clearInterval(wallpaperTimer);
            const mode = localStorage.getItem('car_wp_mode') || 'slideshow';
            if (mode === 'slideshow') {
                const mins = parseInt(localStorage.getItem('car_wp_interval') || '5', 10);
                wallpaperTimer = setInterval(() => {
                    nextWallpaper(false);
                }, mins * 60 * 1000);
            }
        }

        function renderWallpaperUI() {
            const grid = document.getElementById('car-wp-grid');
            const count = document.getElementById('wp-count');
            if (count) count.textContent = allWallpapers.length;
            if (!grid) return;

            grid.innerHTML = allWallpapers.map((w, idx) => {
                const isActive = (idx === currentWallpaperIdx);
                const thumbSrc = wpBlobCache[w.file] || WP_PLACEHOLDER[w.file] || w.file;
                return `<div class="car-wp-item ${isActive ? 'active' : ''}" onclick="selectWallpaperByIdx(${idx})">
                    <img src="${thumbSrc}" alt="${w.name}" loading="lazy">
                    <div class="label">${w.name}</div>
                    ${isActive ? '<span class="badge">当前</span>' : ''}
                </div>`;
            }).join('');
        }

        function highlightActiveThumbnail() {
            document.querySelectorAll('.car-wp-item').forEach((item, idx) => {
                if (idx === currentWallpaperIdx) {
                    item.classList.add('active');
                    if (!item.querySelector('.badge')) {
                        const b = document.createElement('span');
                        b.className = 'badge';
                        b.textContent = '当前';
                        item.appendChild(b);
                    }
                    const img = item.querySelector('img');
                    const w = allWallpapers[idx];
                    if (img && w && wpBlobCache[w.file] && img.src !== wpBlobCache[w.file]) {
                        img.src = wpBlobCache[w.file];
                    }
                } else {
                    item.classList.remove('active');
                    const b = item.querySelector('.badge');
                    if (b) b.remove();
                }
            });
        }

        // ==========================================
        // Wallpaper Scaling / Fit Engine (macOS Style)
        // Options: smart, fill, fit, stretch, center, tile
        // ==========================================
        const WP_FIT_CONFIGS = {
            smart: {
                title: 'Smart Fit',
                sub: '智能全景自适应 (比例感知无黑边)',
                notice: 'Smart Fit (智能自适应 · 比例感知无黑边)',
                size: 'smart',
                pos: 'center center',
                repeat: 'no-repeat',
                bg: 'transparent'
            },
            fill: {
                title: 'Fill Screen',
                sub: '充满屏幕 (等比裁切铺满)',
                notice: 'Fill Screen (充满屏幕 · 等比铺满)',
                size: 'cover',
                pos: 'center center',
                repeat: 'no-repeat',
                bg: 'transparent'
            },
            fit: {
                title: 'Fit to Screen',
                sub: '适应屏幕 (全景无裁切+光晕)',
                notice: 'Fit to Screen (适应屏幕 · 毛玻璃光晕填充)',
                size: 'contain',
                pos: 'center center',
                repeat: 'no-repeat',
                bg: 'transparent'
            },
            stretch: {
                title: 'Stretch to Fill Screen',
                sub: '拉伸充满屏幕 (强制填满)',
                notice: 'Stretch to Fill Screen (拉伸充满屏幕)',
                size: '100% 100%',
                pos: 'center center',
                repeat: 'no-repeat',
                bg: 'transparent'
            },
            center: {
                title: 'Center',
                sub: '居中 (原始1:1像素+光晕)',
                notice: 'Center (居中 · 原始1:1像素+毛玻璃)',
                size: 'auto',
                pos: 'center center',
                repeat: 'no-repeat',
                bg: 'transparent'
            },
            tile: {
                title: 'Tile',
                sub: '平铺 (阵列网格铺满)',
                notice: 'Tile (平铺 · 横纵重复阵列)',
                size: 'auto',
                pos: 'center center',
                repeat: 'repeat',
                bg: 'transparent'
            }
        };
