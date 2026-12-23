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

        // 旧氛围主题已移除 (2026-12-23): 主题只由壁纸全套座舱主题决定
        function loadSavedTheme() {
            try { localStorage.removeItem('bcos_car_theme'); } catch(e) {}
            ['theme-xpeng','theme-bunny','theme-aurora','theme-carbon','theme-stealth'].forEach(c=>{
                document.body.classList.remove(c);
                const r=document.getElementById('car-root'); if(r) r.classList.remove(c);
            });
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
                "theme": "snow",
                "themeName": "雪山日出 · 暖金"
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
                },
                "themeName": "海岸黄昏 · 暮橙"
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
                },
                "themeName": "城市霓虹 · 夜紫"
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
                },
                "themeName": "樱花公路 · 樱粉"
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
                },
                "themeName": "星空露营 · 深蓝"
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
                },
                "themeName": "沙地漂移 · 沙金"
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
                },
                "themeName": "沙丘拉力 · 金沙"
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
                },
                "themeName": "拉力赛道 · 赛道红"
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
                },
                "themeName": "拉力维修区 · 暮紫"
        },
        {
                "id": "et5t_snow_plain",
                "name": "紫兔子 × Muse · 雪原",
                "file": "wallpaper/et5t_snow_plain.min.b64",
                "b64": true,
                "parts": 6,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 401872,
                "theme": "ice",
                "angle": "前45°",
                "edgeColors": {
                        "dominant": "rgb(184,174,190)",
                        "dominantRgb": "184,174,190",
                        "top": "rgb(183,179,207)",
                        "topRgb": "183,179,207",
                        "bottom": "rgb(171,177,211)",
                        "bottomRgb": "171,177,211",
                        "left": "rgb(165,174,210)",
                        "leftRgb": "165,174,210",
                        "right": "rgb(202,183,190)",
                        "rightRgb": "202,183,190"
                },
                "themeName": "雪原 · 冰蓝"
        },
        {
                "id": "et5t_ice_lake",
                "name": "紫兔子 × Muse · 冰湖极光",
                "file": "wallpaper/et5t_ice_lake.min.b64",
                "b64": true,
                "parts": 6,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 384754,
                "theme": "ice",
                "angle": "正侧面",
                "edgeColors": {
                        "dominant": "rgb(93,106,150)",
                        "dominantRgb": "93,106,150",
                        "top": "rgb(55,83,130)",
                        "topRgb": "55,83,130",
                        "bottom": "rgb(58,86,138)",
                        "bottomRgb": "58,86,138",
                        "left": "rgb(59,91,150)",
                        "leftRgb": "59,91,150",
                        "right": "rgb(117,118,159)",
                        "rightRgb": "117,118,159"
                },
                "themeName": "冰湖极光 · 极光青"
        },
        {
                "id": "et5t_rainforest",
                "name": "紫兔子 × Muse · 雨林公路",
                "file": "wallpaper/et5t_rainforest.min.b64",
                "b64": true,
                "parts": 16,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 1019610,
                "theme": "forest",
                "angle": "后45°",
                "edgeColors": {
                        "dominant": "rgb(99,101,74)",
                        "dominantRgb": "99,101,74",
                        "top": "rgb(132,136,97)",
                        "topRgb": "132,136,97",
                        "bottom": "rgb(84,80,52)",
                        "bottomRgb": "84,80,52",
                        "left": "rgb(52,65,29)",
                        "leftRgb": "52,65,29",
                        "right": "rgb(54,62,25)",
                        "rightRgb": "54,62,25"
                },
                "themeName": "雨林公路 · 森绿"
        },
        {
                "id": "et5t_canyon",
                "name": "紫兔子 × Muse · 红岩峡谷",
                "file": "wallpaper/et5t_canyon.min.b64",
                "b64": true,
                "parts": 10,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 625549,
                "theme": "sand",
                "angle": "低仰角",
                "edgeColors": {
                        "dominant": "rgb(156,124,121)",
                        "dominantRgb": "156,124,121",
                        "top": "rgb(148,147,179)",
                        "topRgb": "148,147,179",
                        "bottom": "rgb(108,60,44)",
                        "bottomRgb": "108,60,44",
                        "left": "rgb(129,115,133)",
                        "leftRgb": "129,115,133",
                        "right": "rgb(152,104,82)",
                        "rightRgb": "152,104,82"
                },
                "themeName": "红岩峡谷 · 岩橙"
        },
        {
                "id": "et5t_volcano",
                "name": "紫兔子 × Muse · 火山公路",
                "file": "wallpaper/et5t_volcano.min.b64",
                "b64": true,
                "parts": 9,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 540429,
                "theme": "rally",
                "angle": "后45°",
                "edgeColors": {
                        "dominant": "rgb(107,74,66)",
                        "dominantRgb": "107,74,66",
                        "top": "rgb(85,75,88)",
                        "topRgb": "85,75,88",
                        "bottom": "rgb(53,34,29)",
                        "bottomRgb": "53,34,29",
                        "left": "rgb(59,61,77)",
                        "leftRgb": "59,61,77",
                        "right": "rgb(111,63,41)",
                        "rightRgb": "111,63,41"
                },
                "themeName": "火山公路 · 熔岩红"
        },
        {
                "id": "et5t_aurora",
                "name": "紫兔子 × Muse · 极光雪地",
                "file": "wallpaper/et5t_aurora.min.b64",
                "b64": true,
                "parts": 10,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 651102,
                "theme": "star",
                "angle": "前45°",
                "edgeColors": {
                        "dominant": "rgb(61,84,105)",
                        "dominantRgb": "61,84,105",
                        "top": "rgb(8,30,62)",
                        "topRgb": "8,30,62",
                        "bottom": "rgb(140,135,152)",
                        "bottomRgb": "140,135,152",
                        "left": "rgb(34,62,87)",
                        "leftRgb": "34,62,87",
                        "right": "rgb(55,64,86)",
                        "rightRgb": "55,64,86"
                },
                "themeName": "极光雪地 · 极光紫"
        },
        {
                "id": "et5t_galaxy_peak",
                "name": "紫兔子 × Muse · 银河山顶",
                "file": "wallpaper/et5t_galaxy_peak.min.b64",
                "b64": true,
                "parts": 12,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 781333,
                "theme": "star",
                "angle": "正侧面",
                "edgeColors": {
                        "dominant": "rgb(55,56,72)",
                        "dominantRgb": "55,56,72",
                        "top": "rgb(20,33,52)",
                        "topRgb": "20,33,52",
                        "bottom": "rgb(47,39,36)",
                        "bottomRgb": "47,39,36",
                        "left": "rgb(21,34,55)",
                        "leftRgb": "21,34,55",
                        "right": "rgb(42,40,49)",
                        "rightRgb": "42,40,49"
                },
                "themeName": "银河山顶 · 星河蓝"
        },
        {
                "id": "et5t_lake_mist",
                "name": "紫兔子 × Muse · 湖畔晨雾",
                "file": "wallpaper/et5t_lake_mist.min.b64",
                "b64": true,
                "parts": 10,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 656486,
                "theme": "ice",
                "angle": "俯瞰",
                "edgeColors": {
                        "dominant": "rgb(168,134,129)",
                        "dominantRgb": "168,134,129",
                        "top": "rgb(211,178,173)",
                        "topRgb": "211,178,173",
                        "bottom": "rgb(87,67,65)",
                        "bottomRgb": "87,67,65",
                        "left": "rgb(156,141,163)",
                        "leftRgb": "156,141,163",
                        "right": "rgb(116,76,54)",
                        "rightRgb": "116,76,54"
                },
                "themeName": "湖畔晨雾 · 雾青"
        },
        {
                "id": "et5t_bamboo",
                "name": "紫兔子 × Muse · 竹林公路",
                "file": "wallpaper/et5t_bamboo.min.b64",
                "b64": true,
                "parts": 14,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 905334,
                "theme": "forest",
                "angle": "低仰角",
                "edgeColors": {
                        "dominant": "rgb(121,129,88)",
                        "dominantRgb": "121,129,88",
                        "top": "rgb(125,143,73)",
                        "topRgb": "125,143,73",
                        "bottom": "rgb(98,92,50)",
                        "bottomRgb": "98,92,50",
                        "left": "rgb(74,93,48)",
                        "leftRgb": "74,93,48",
                        "right": "rgb(78,92,47)",
                        "rightRgb": "78,92,47"
                },
                "themeName": "竹林公路 · 竹青"
        },
        {
                "id": "et5t_maple",
                "name": "紫兔子 × Muse · 枫叶山道",
                "file": "wallpaper/et5t_maple.min.b64",
                "b64": true,
                "parts": 13,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 855458,
                "theme": "coast",
                "angle": "后45°",
                "edgeColors": {
                        "dominant": "rgb(168,105,77)",
                        "dominantRgb": "168,105,77",
                        "top": "rgb(196,127,106)",
                        "topRgb": "196,127,106",
                        "bottom": "rgb(148,92,68)",
                        "bottomRgb": "148,92,68",
                        "left": "rgb(185,152,133)",
                        "leftRgb": "185,152,133",
                        "right": "rgb(149,65,25)",
                        "rightRgb": "149,65,25"
                },
                "themeName": "枫叶山道 · 枫红"
        },
        {
                "id": "et5t_lavender",
                "name": "紫兔子 × Muse · 薰衣草田",
                "file": "wallpaper/et5t_lavender.min.b64",
                "b64": true,
                "parts": 9,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 561197,
                "theme": "sakura",
                "angle": "正侧面",
                "edgeColors": {
                        "dominant": "rgb(166,135,145)",
                        "dominantRgb": "166,135,145",
                        "top": "rgb(162,158,206)",
                        "topRgb": "162,158,206",
                        "bottom": "rgb(96,68,66)",
                        "bottomRgb": "96,68,66",
                        "left": "rgb(129,114,150)",
                        "leftRgb": "129,114,150",
                        "right": "rgb(193,151,138)",
                        "rightRgb": "193,151,138"
                },
                "themeName": "薰衣草田 · 薰衣紫"
        },
        {
                "id": "et5t_sunflower",
                "name": "紫兔子 × Muse · 向日葵田",
                "file": "wallpaper/et5t_sunflower.min.b64",
                "b64": true,
                "parts": 10,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 658818,
                "theme": "field",
                "angle": "前45°",
                "edgeColors": {
                        "dominant": "rgb(154,154,143)",
                        "dominantRgb": "154,154,143",
                        "top": "rgb(133,173,224)",
                        "topRgb": "133,173,224",
                        "bottom": "rgb(134,107,67)",
                        "bottomRgb": "134,107,67",
                        "left": "rgb(127,149,153)",
                        "leftRgb": "127,149,153",
                        "right": "rgb(160,145,93)",
                        "rightRgb": "160,145,93"
                },
                "themeName": "向日葵田 · 葵金"
        },
        {
                "id": "et5t_port",
                "name": "紫兔子 × Muse · 港口码头",
                "file": "wallpaper/et5t_port.min.b64",
                "b64": true,
                "parts": 10,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 646938,
                "theme": "dusk",
                "angle": "俯瞰",
                "edgeColors": {
                        "dominant": "rgb(152,114,108)",
                        "dominantRgb": "152,114,108",
                        "top": "rgb(146,138,173)",
                        "topRgb": "146,138,173",
                        "bottom": "rgb(89,62,56)",
                        "bottomRgb": "89,62,56",
                        "left": "rgb(99,103,142)",
                        "leftRgb": "99,103,142",
                        "right": "rgb(180,107,67)",
                        "rightRgb": "180,107,67"
                },
                "themeName": "港口码头 · 港湾暮"
        },
        {
                "id": "et5t_airport",
                "name": "紫兔子 × Muse · 机场跑道",
                "file": "wallpaper/et5t_airport.min.b64",
                "b64": true,
                "parts": 7,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 426231,
                "theme": "city",
                "angle": "前45°",
                "edgeColors": {
                        "dominant": "rgb(170,137,128)",
                        "dominantRgb": "170,137,128",
                        "top": "rgb(177,163,182)",
                        "topRgb": "177,163,182",
                        "bottom": "rgb(87,66,63)",
                        "bottomRgb": "87,66,63",
                        "left": "rgb(144,129,141)",
                        "leftRgb": "144,129,141",
                        "right": "rgb(210,148,116)",
                        "rightRgb": "210,148,116"
                },
                "themeName": "机场跑道 · 天际蓝"
        },
        {
                "id": "et5t_oldtown",
                "name": "紫兔子 × Muse · 老城石板路",
                "file": "wallpaper/et5t_oldtown.min.b64",
                "b64": true,
                "parts": 8,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 523864,
                "theme": "dusk",
                "angle": "低仰角",
                "edgeColors": {
                        "dominant": "rgb(150,113,103)",
                        "dominantRgb": "150,113,103",
                        "top": "rgb(132,116,130)",
                        "topRgb": "132,116,130",
                        "bottom": "rgb(119,79,64)",
                        "bottomRgb": "119,79,64",
                        "left": "rgb(141,135,155)",
                        "leftRgb": "141,135,155",
                        "right": "rgb(106,59,38)",
                        "rightRgb": "106,59,38"
                },
                "themeName": "老城石板路 · 暖石"
        },
        {
                "id": "et5t_future_city",
                "name": "紫兔子 × Muse · 未来都市",
                "file": "wallpaper/et5t_future_city.min.b64",
                "b64": true,
                "parts": 10,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 620219,
                "theme": "city",
                "angle": "后45°",
                "edgeColors": {
                        "dominant": "rgb(51,62,120)",
                        "dominantRgb": "51,62,120",
                        "top": "rgb(2,24,79)",
                        "topRgb": "2,24,79",
                        "bottom": "rgb(41,37,66)",
                        "bottomRgb": "41,37,66",
                        "left": "rgb(25,40,100)",
                        "leftRgb": "25,40,100",
                        "right": "rgb(57,87,133)",
                        "rightRgb": "57,87,133"
                },
                "themeName": "未来都市 · 霓虹紫"
        },
        {
                "id": "et5t_sea_bridge",
                "name": "紫兔子 × Muse · 跨海大桥",
                "file": "wallpaper/et5t_sea_bridge.min.b64",
                "b64": true,
                "parts": 7,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 413666,
                "theme": "ice",
                "angle": "正侧面",
                "edgeColors": {
                        "dominant": "rgb(174,148,143)",
                        "dominantRgb": "174,148,143",
                        "top": "rgb(135,141,178)",
                        "topRgb": "135,141,178",
                        "bottom": "rgb(109,82,75)",
                        "bottomRgb": "109,82,75",
                        "left": "rgb(131,126,150)",
                        "leftRgb": "131,126,150",
                        "right": "rgb(227,176,132)",
                        "rightRgb": "227,176,132"
                },
                "themeName": "跨海大桥 · 海蓝"
        },
        {
                "id": "et5t_island_palm",
                "name": "紫兔子 × Muse · 海岛椰林",
                "file": "wallpaper/et5t_island_palm.min.b64",
                "b64": true,
                "parts": 12,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 804038,
                "theme": "coast",
                "angle": "前45°",
                "edgeColors": {
                        "dominant": "rgb(120,135,140)",
                        "dominantRgb": "120,135,140",
                        "top": "rgb(95,125,152)",
                        "topRgb": "95,125,152",
                        "bottom": "rgb(135,115,96)",
                        "bottomRgb": "135,115,96",
                        "left": "rgb(122,173,218)",
                        "leftRgb": "122,173,218",
                        "right": "rgb(78,71,36)",
                        "rightRgb": "78,71,36"
                },
                "themeName": "海岛椰林 · 海岛青"
        },
        {
                "id": "et5t_desert_highway",
                "name": "紫兔子 × Muse · 沙漠公路",
                "file": "wallpaper/et5t_desert_highway.min.b64",
                "b64": true,
                "parts": 8,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 508961,
                "theme": "sand",
                "angle": "正侧面",
                "edgeColors": {
                        "dominant": "rgb(165,137,135)",
                        "dominantRgb": "165,137,135",
                        "top": "rgb(141,149,186)",
                        "topRgb": "141,149,186",
                        "bottom": "rgb(122,78,58)",
                        "bottomRgb": "122,78,58",
                        "left": "rgb(137,126,144)",
                        "leftRgb": "137,126,144",
                        "right": "rgb(191,146,120)",
                        "rightRgb": "191,146,120"
                },
                "themeName": "沙漠公路 · 沙金"
        },
        {
                "id": "et5t_snow_rally",
                "name": "紫兔子 × Muse · 雪地拉力",
                "file": "wallpaper/et5t_snow_rally.min.b64",
                "b64": true,
                "parts": 9,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 591227,
                "theme": "rally",
                "angle": "低仰角",
                "edgeColors": {
                        "dominant": "rgb(136,149,175)",
                        "dominantRgb": "136,149,175",
                        "top": "rgb(128,160,208)",
                        "topRgb": "128,160,208",
                        "bottom": "rgb(159,165,186)",
                        "bottomRgb": "159,165,186",
                        "left": "rgb(126,154,193)",
                        "leftRgb": "126,154,193",
                        "right": "rgb(156,162,179)",
                        "rightRgb": "156,162,179"
                },
                "themeName": "雪地拉力 · 雪红"
        },
        {
                "id": "et5t_sunset_bridge",
                "name": "紫兔子 × Muse · 日落大桥",
                "file": "wallpaper/et5t_sunset_bridge.min.b64",
                "b64": true,
                "parts": 10,
                "width": 2560,
                "height": 1600,
                "aspectRatio": 1.6,
                "orientation": "landscape",
                "size": 609235,
                "theme": "dusk",
                "angle": "俯瞰",
                "edgeColors": {
                        "dominant": "rgb(157,122,112)",
                        "dominantRgb": "157,122,112",
                        "top": "rgb(142,140,172)",
                        "topRgb": "142,140,172",
                        "bottom": "rgb(71,61,66)",
                        "bottomRgb": "71,61,66",
                        "left": "rgb(150,132,139)",
                        "leftRgb": "150,132,139",
                        "right": "rgb(102,81,81)",
                        "rightRgb": "102,81,81"
                },
                "themeName": "日落大桥 · 落日橙"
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

        // 壁纸源可配置: 本地(GitHub Pages)优先, raw 回退; beta 源确定后加到数组首位即可
        window.WP_SOURCES = window.WP_SOURCES || ['', 'https://raw.githubusercontent.com/kissggj123/kissggj123.github.com/master/'];
        let wpBase = '';
        const WP_BETA_BASE = 'https://beta.menglolita.com/car-wallpaper/v1/';
        function fetchJsonTimeout(url, ms) {
            const ctrl = ('AbortController' in window) ? new AbortController() : null;
            const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
            return fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
                .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
                .finally(() => { if (timer) clearTimeout(timer); });
        }
        function fetchWallpaperManifest(showNotice) {
            // 双源 (2026-12-23): beta 主源 (二进制 JPG, 2.5s 超时) -> 同源 GitHub manifest -> 内置清单。
            // 实时读取, no-store + 时间戳绕 SW/HTTP 缓存; 弹窗打开时也会重新拉取。
            const apply = (data, srcLabel) => {
                if (data && Array.isArray(data.wallpapers) && data.wallpapers.length > 0) {
                    allWallpapers = data.wallpapers.slice();
                } else {
                    fallbackWallpapers();
                }
                applyDefaultWallpaperMigration();
                if (currentWallpaperIdx >= allWallpapers.length) currentWallpaperIdx = 0;
                renderWallpaperUI();
                applyCurrentWallpaper();
                if (showNotice) showToast(`✓ 已实时读取 ${allWallpapers.length} 张壁纸 (${srcLabel})`);
            };
            fetchJsonTimeout(WP_BETA_BASE + 'manifest.json?t=' + Date.now(), 2500)
                .then(data => {
                    if (!data || !Array.isArray(data.wallpapers) || data.wallpapers.length === 0 ||
                        !data.wallpapers[0].sources) throw new Error('beta manifest invalid');
                    apply(data, 'beta');
                })
                .catch(() => fetchJsonTimeout('wallpaper/manifest.json?v=' + (window.BCOS_VERSION || '') + '&t=' + Date.now(), 8000)
                    .then(data => apply(data, 'GitHub'))
                    .catch(() => {
                        fallbackWallpapers();
                        applyDefaultWallpaperMigration();
                        if (currentWallpaperIdx >= allWallpapers.length) currentWallpaperIdx = 0;
                        renderWallpaperUI();
                        applyCurrentWallpaper();
                        if (showNotice) showToast(`已加载默认壁纸库 (${allWallpapers.length} 张)`);
                    }));
        }

        function fallbackWallpapers() {
            const map = new Map();
            BUILTIN_WALLPAPERS.forEach(w => map.set(w.file, w));
            allWallpapers = Array.from(map.values());
        }
        // 模糊占位图 (blur-up): 弱网下先显示低清模糊图, 避免黑屏
        const WP_PLACEHOLDER = {"wallpaper/purple-rabbit-et5t.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAeADADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDLSDParEdtntVuK3z2rQgtM44rtckjBRbKENmW7VoQWA6EVp21kMDjFQ3d+lm/lOnkP5gUPMuVZe5GD/PFc0qrk7ROmFK2rGLpJYbsYApBpwDcJn8K2zd2MURLTIx27gAetc/qHifygRbwKMevJrBTnLY1cYrctQWSqPmx+PFWVks4DhpAT6LzXI/2rK0gjbMhP944pwmlmfYz7Rg/KgwPz703Fv4mJNL4Ub+qeJbezs5PsqBpsYTdyM++K4ImZLWa6klVlUlio4Oc9s5zWjeRARmGUlpH5yp2gf1NZcOl72KSXMrDOCueDWkIODvEl1O5snUrWeySZCRtwrHJwfoKm0kxXS3D3kPlIGAQLkBxjuDUNnpcNmwaFEYom75+ePSraymRNgVGOeAwIA/Wocdb3LUm1qf/2Q==", "wallpaper/et5t_coast_sunset.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwBtva57Vq2un7iMjiqcerWES5CyN/wHFTDxNCkTSLEoAHHzck+lXVry+yi6dGPVmxBbwEtCGUsvVRyRVgWSBC4UKF6lua4VNav2votQklt4mlUxlc4JGemOc1eTxIGaSHaZCVJLeYFQc9zXBVc+jOyCicxDM7sE4A9QKfMNkbHrnjmiiumTblqcsUlEiis4c5bc+AcbmJpJnLAxnAQdgMUUVE9yo7H/2Q==", "wallpaper/et5t_city_neon.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDzoDmpoo97hR3piD5vWtTTVhUNLKPkQgH3zXWrLcws3oT2WjvI/wAy528lT3GKuvoyzx4Py7ctuxkAY5/HIp9xeW0b2+8gQy8hUJyuPerDXS3VwLS0LfMCd/mH8v1zTqVopWijajRS1kcVGxDcVesh5lvco3TYDRRWfQzW5oXtjbxaLZ3aKfNkdlYk54GMVYsJniNqy43bScn8aKKhbo6aW/8AXc//2Q==", "wallpaper/et5t_sakura.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDs5IA3aoBCy8VcN5bt0f8ASqd9qVvb27yFgu1c8kCm6llZlqnd3RHKqqAOpFZlzhmYncAo6rVP+171pTJJJbeWVyFXk/WqVxqTz3HkqkiggEOBlTmsXf4joTsrGhY3E10ZhI5AQkALxn8etKsgu7WaOeONk37SCvUUUVnJiiRiK3hhPlWsKY9F6/X1pLhVj05p41VWZyp2gAYx7UUUN6GjP//Z", "wallpaper/et5t_star_camp.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDhrUDPKg5GOavjTVMRkVWZAOT6VXhFsp5mGa0Le8htwVWXfuH3R0P516KSsc61djNlsypzjANV3gPYVrWztJIFnVEDg7SPmA96SWAxCVbvzDtHDRjCg9vrWM61OKNlRkYURy2KlY4U4+lFFYybEhYpHjyEYjI696kkuJWjALkgDgGiis5Fpn//2Q==", "wallpaper/et5t_sand_drift.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCO3td3atW107cRleKqw6naIPljkYj2xU02tqsR3Zh2jdheS3t+NRWxrekUdNPCW1kzais0CbCOKlFkgQuFVQvdua41fEuoJCs0rxKjkjZ/Ef19KnTU3uZHg+0yqChcuTlCPTPY1xVHVtdnTCMXojNWQogKhfxFULlmu5WeV2BPHynGKKKqG4qmxPbWkSr0Zto43HNOkwF8gKqx4zgDGaKKUnqOK90//9k=", "wallpaper/et5t_dune_rally.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC5Ba+1aEFnntSx3NhGcNOtXBf2scDyrkqik5IwD7ZNKpi49DSGGl1HwWikcYI6cVcitlBHy8+9efJqupiR57KWUvIWdYlXagJ55zWla6xrSqz3Lr8y8LkZB/KuepU8zeNPsZct3KXH3QR0IFTSu7RLJJIznPRjkUUVgkkkbN3bFSaVUkKyMMdhTnMjlczS/MP71FFDQ0f/2Q==", "wallpaper/et5t_rally_track.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDctLJ1wGAwfQ9K04bdYkLOxCDnc2OlYUHiRZjstLJmkIzknI/SqurDVbyCSe6cJbxDIjTjOa0qVkKFNvYvat4st4Iyump58uBtcjgfhXEX9/dapcMZ5XkzycDPTmrKSpAsIM4ZnXBjEYZR7mr1vPMJ0YQRx24JLK6DJ44x3Fc0p32N1SXUW2naGzLRKqE8/KMCoZJp7lvIkuJfLPJAPX60UVlE1ew5IIbVcwxqDnqeTUM0j7c7jnZu/XFFFDA//9k=", "wallpaper/et5t_rally_paddock.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwChb2ue1a1rpu8jK8Vmw6tZwKSySkj/AGcVZXxQzQsbS2UFR3OfpW9bFWXuo0p0V1Z0EOmxqu1sY/WnPHY26F3miTHTLAn8hXHtq17cmF7u4jQz5TGPTPYex61UluokuhAxlmBY+YN+Ao7/AHe9cUpTb1Z1KyWxTnY20qQR42kBssAT09acLqXyJUz8rDkUUUQ+Ey+0UYIFchpGdyvTLHinyTO2VzgY7d6KKuZnHY//2Q==", "wallpaper/et5t_snow_plain.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDagtRgcVfhswcZFJC4A4Q0l/qTWFlJcsqBVwBnPUnArec5PYUIRW5dhjibcisrFTggc4qb7OApbAUD1rz+LXru21Rrm6uo9lxhHEXcjpWxFqMF9L5MdxcGRhu2tjp+dc7i29zfm8i2sr9jihlEoxINwPY80UV2HKyCXS7CUfvLSFvqgqe3sbWGM+VAiZ4O0YzRRUy2Kjuf/9k=", "wallpaper/et5t_ice_lake.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDItbDeQDjpmpzp6rJyRj9afCwx0NWnuo7SBp3hBC+rf/Wr0ZJrVs5oq+lyEW6ocRRZGOpHNRNZuxJCde55pLTVJk2N/orxMSzLvIJz6HHFXYdb+2SvBaQ26yIMnfuasFWhfQ2+rpasw45XGADVh5Ha1YFjg+lFFdb2OVblZNoThF49qs2TMlxuU4OO1FFc9jdM/9k=", "wallpaper/et5t_rainforest.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCh4bUNMp8zGcZWtrVrnyYnjjIyev8A+r+tc3oUjLcBeB7npWlrJkU/MykY7HrWFtBK/Qdp1xFaOtwSXkYdT61l6zficlS/3R8q9cDsf1pu9oY4zLLDtmXBUMc5z2qg8Uc8zLC29gCSzYCge5zUtJPcuUZJFm0+SRHU84zWrq7ltPJIH3aKKqGwkYUNlE7DzS8mF/ibNNlc4aFQFRRwFGKKKlvUo//Z", "wallpaper/et5t_canyon.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCWC0yOlaNvYbsfLVBdetY3CpbMRnG4tx/Kp38WW0KEJbMZcfKu4HmqqYpv4UXDDW+Jmvb20TO0SsrMn3gOoqeSK3tYjLO6RoP4nNcN/bOoy3sd+80EDyqY8KdpwDnAHOao3M8txL5cdyzjlizH5QPrnrXLOTb3OqMElsU4FMrqHZjn3qxLGkUT7V68UUUPcUFpciisoc7m3uQCRvYmmzuXXyzgIOwGKKKT3KtaJ//Z", "wallpaper/et5t_volcano.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDEgtsjpV2K0Ru2fpWKdXfzMgqqDouMitCHxEwA2WkZPryAadWc0vdRpShBv3mXxp4kZkBGV/hUZIpv9kSDc6qq4/vnJ/KqA1K9e5S8eaCJpVMZA4OPQDnNVbm/u5mMK3zsuCWOQFA/A1xy9o3ozsXs0tjIgiVsZzU8nyRnb9KKK6OpyLYYsK5+Ys2BxuOaa8jMuzgKOwFFFJ7jWx//2Q==", "wallpaper/et5t_aurora.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDg47VjHu9eK0I9JkSBZZUO1vu8ferTsrbZGFcI47ZHQ1olLiSNFec7R8q4Tn6Cuu9uhy3qdEc7JaIrFmXLEDAHQfjVO4iyCSwx/dUcVr3EUxvGiheJRGctvbn68dqelpb3Mjp8skijccEhEH1P8qzlVhexccPUa5mzrtN0i0aFXcOxx0LUupaTayIGBlTZyAjkUUVg23KzOpJJHPGwtYZnYRBm9X+bP51Tnmd90ZwFAzgDFFFdNkrGTbP/2Q==", "wallpaper/et5t_galaxy_peak.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDibUDgNyvcVoSWAFv5qKpRjjOehqtaeVI4VA2fpWtgW1uzNuIbgL6mt2upETFltCjEVVeLHatm3Mk0cjEWzKSAPn6EVFcrCsgjXY0hGcBs/rip9pDa5XspbooQSyKnDsPxqUfvVPmfN9SaKKxbLiRuqqwVVUD6UpkIUkBR9Biiikxo/9k=", "wallpaper/et5t_lake_mist.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDore2UCrq+Qg5Zc+g5NYEEsaAb5CxHqxP86tLqFvEjMdoAGSTU1Ls6Y2NT7fAJWjhjMrqPmxgYrldendrmV5JVijfgqDkkjtWc+s30t7/aiSQ2ygmIZGCVzxxzkmqk9ylzctI/zRElncn5mPbmsZpXLQ77RLn71RLPLM5EjkqATt7UUV01zmolCGPz2PnO7qGyFJ4p9zISojwNtFFYy3NY7H//2Q==", "wallpaper/et5t_bamboo.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwBfD1osm0HcR6HnBrTn2W12d/JycH61j6HdeW6qTjmp9fu4UWQOwLSjao9D1rkjTV7shdi/Pp8CR/abgEk/dTOffmsTUJPODAyEAAjaOAuKrW+tobgRXlxcSEoAASu3P58VTvbiG4meO1aRpM5bPI/QVPs7Fyi+hDb3U0XlvGxQkc4q/wDapbiNBcES9G+cZ5oopybWxUSTyoAA/wBngJxnmMelMnvJUhwgRB1wqgdvaiiqi3cpn//Z", "wallpaper/et5t_maple.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDu5IkB5wBWPrU9pHbeVmOR26Kea56PVGZ9pZnJ4XOTUU3mSsZJVZFUbwTwc+mK5KlR8vu6ndSpLm9/Qr3TyNJ5rRx8dAOP0rMnaKThAWkJwIyM5NSzzzb42m8lBIpVfmIIOc8Utvd2e8R7UEgG4zBsjjtmsJQcdVqdnt76bIuW6Jb58tRnHU8mppmJjcHuO3H8qKK6qhxU9jNOkWrndIZXI6bnzSPaxBdoXAxRRWM2zanFa6H/2Q==", "wallpaper/et5t_lavender.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDSitCQPlq7DY88rXPp4mlXjZbgj1Y1P/wlFwYXZUt2UKcg9Pxya2nXmzSNGKOmjs0FWEtlAyFH/Aq4uy13UobRIlVcZJLbg3BOeOakbxPdKH23KFkHzqo5GTjpXLOUm9zdRS2OIt7uYnlga0kcXSBJ0RlHoMfyoorZ9TKGu5KYoI1AWBMA45J/xpzzCzUvbwQo5HLbeaKK5pvU0XU//9k=", "wallpaper/et5t_sunflower.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC7BZ9OK0bbTixBKkL3NVf7YkReIYEHbfJn+QpreIZMHY8Ix1IHH6mtZZlCWkNfQwjhWviNpFiV0tHcgtkouOSKsH7NbfeeGLHdiC1cVPPqV/qIuGv4UFueE6mPI5yB6+9JdTwzSMljJK0kWGldiNhB989f8a5q2Jkl7m/U6oUFa7KUBMrFGPH05pqW4ub/AGGSSMKMfIeo9wciiiuWktWadDQbS7O0RmWLzHbktKd2T9On6VmXE0kp2E7VXkBRgUUUm9TSWx//2Q==", "wallpaper/et5t_port.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwBtvb7scVqW1huxlay7PUXk/wBRage8j4FSvqOp/ZpZZPLtUjGcDBLH0FXXxUlpFGtLDp6tm7FBbgsodSy9QD0qGa9soULPLGAuMgEE85/z+Nccl3cyyxz3Uke2ZdjK0hBOOwx7VIlxpyyvFFaxYKkl2O4D6kmuCrzN/EdkOVdDNiuZh0cj6VZluZPsbqTu3jBJoorrrI46D3KUNrEdpfc+Om5icVNbTEX6ptTZHyF28ZoorCrszaluj//Z", "wallpaper/et5t_airport.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC9b2uccVqW9iDjisyPXLGPpvY+y4/nUjeI+P3KxxjsZG6/QVM685fCjeFGMd2bKLbLdLalv3pXcFI6j29atLDF1BQdsk155c6hdXWotdNqSo0DEKFH+rHcdv51PBfx3sz+WZCI2AZpGyGJ54rCbfc2jG/kYscrjpiq07ySXW7zGU4x8veiitznb0FitYlJO3cc5yxzzWrpv+sI7UUVFT4WaUviR//Z", "wallpaper/et5t_oldtown.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwBbe29q07Wx3kcVNa2vAPFGoarHYDyLdPNnZfvKRhPTNFbE9ImtKhbVlDXLqGNTYxq7T7lycAKO+Ca5G93SMI41AWI580dzjnFWb65cpPLdEkP1Iwxzn8uaa+pxfZ0ggCvHIf8AVqvI45+g/GuWfMndanSuXZhNqt7dbmlmYAjBVSQuPpVyG2jliXzMkMpyucDp7UUVU9ETDVmf9jhAG5S+OBvOasxYS2fYqrgjoMUUUMIn/9k=", "wallpaper/et5t_future_city.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDz5YgehFTR27N0FacNkuRuxk/ia1ltLaG0MrbmI6KByT6V6vLGKvI51GUtEYdtpzzMF2kZ6HHera6bGkj+YjgBOVx3x649amt7m5jniuWNsm8Fdrnr+HOatLexXUsiXEqFljL7uNowRx9eaj61Svyobw0lHmkzIhvJIkeRVXchwCQe4psFzNcITPIzgK2BnGOPaiisY6y1NpaKPoZ8a72G9mYAdCaWWRiNnAUdgMUUVyl9D//Z", "wallpaper/et5t_sea_bridge.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCSG1zjir0NlntRb3ln3bP0Bq8mpWUSFyeF68VdTF9ky4Ybu0OSyEcTPtztUkVIlvE8ayKN25QcAVk2/iaGUSLcW8oVi2x9vAXtmtSy1q0a0dIWQiPgHcOOehriq1Z9TohBdDz/AM+QfxH8zTnZpYmV2YgjkZooroRkyulvEo2qpAHYMa2tFtIEikxGvzdcjNFFY4jSBrh175//2Q==", "wallpaper/et5t_island_palm.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC3FbH0q5BbHPSrsd5Y/wAIDf7qE1Dq169vZiS0hALttBk4ycdAK9Gddpao4IU03ZO5zV9bRvcNcQ3KhDxjBJP5/SqF88IgVJFRDksMjlycD8BTmNwbporpoYRKuT8xB45JGKhv7FZXJjvFlO3PlrnK49Se1ePVevqejGDSOkbUpklWGFIogw+8q89ffNVbwNfALdyyyqnKhnPBA60UUJuUtSoxUY6IoR6TaS5kYSbkB24kPFUWijV5ERAo7kdW+pooonuVHY//2Q==", "wallpaper/et5t_desert_highway.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCeK1HpV2Gzz/DVddXskHyQyv8AQVMviBFGVsnwO7NitJ4xP4UXDByW5pQ2XqKuR2Y7gVx0Pie6We6liFttdwAGlyFxTh4pvJpXjiuYg6jJG3jHse9clSc2zeEIoxLWR5X2sxHyk5FSIhb5mkdhzlSeDRRUPqX2G+TCoO2GMf8AARR5YWIsGYZ9+lFFMVj/2Q==", "wallpaper/et5t_snow_rally.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCeG16cVoW9luIGKfLc2VnsPmLMr8hU5Zh9O1Q3El/NA8/NpaqoOBjcT9a7pVl0OWNJ9SU3lnbvKkrBTCRkeuehFZ9xqd3qBkgsIhBCy4yeC341hR+YurF7i6DFQDs4wRz19RxXQafqUWpTSC0iZnjXlhwPoK55VE3Y6FCyuNt9trZrPFGm9jzkZpZLi4vJVhuJnZCBkDA/lRRVQRMi4mgaY4SWa3EzY4LnOKvxQpFFthHlqOirwKKKze5aP//Z", "wallpaper/et5t_sunset_bridge.min.b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAUACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC7a6azgHbxV+HSgDll4qCz1yKeXbYwFwvVn4Ap2sXVwqE/a0RiM7VH+f1rGeMqSlypWOuGFhFX3J2Sxt92+WP5Oo6n/wDXWXc6zaRkvtDFfupuAwff1P8AKudN5cu/2qVoljOY2Mh5Pp9TVSW5jZz5a/uxn5+7Gna71dwbUVorGmt7NBbusW1VjHCgYFUpLmaZ28xyT60UVckuZsxg3ZGWimeRvOd3VMsFJ4zSMTiiirWxmz//2Q=="};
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
            // beta 主源: 二进制 JPG 直下 (省 b64 膨胀与分片请求); 失败/校验不过回退 GitHub 分片。
            const betaUrl = (cur.sources && cur.sources[0]) ||
                (cur.b64 && cur.id ? WP_BETA_BASE + cur.id + '.jpg' : null);
            if (betaUrl) {
                try {
                    const bCtrl = ('AbortController' in window) ? new AbortController() : null;
                    const bTimer = bCtrl ? setTimeout(() => bCtrl.abort(), 8000) : null;
                    if (signal && bCtrl) signal.addEventListener('abort', () => bCtrl.abort(), { once: true });
                    const resp = await fetch(betaUrl, bCtrl ? { signal: bCtrl.signal } : fetchOpts);
                    if (bTimer) clearTimeout(bTimer);
                    if (!resp.ok) throw new Error('HTTP ' + resp.status);
                    const total = cur.bytes || cur.size || parseInt(resp.headers.get('Content-Length') || '0', 10);
                    let blob;
                    if (resp.body && total) {
                        const reader = resp.body.getReader(); const chunks = []; let loaded = 0;
                        while (true) {
                            const { done, value } = await reader.read();
                            if (done) break;
                            chunks.push(value); loaded += value.length;
                            if (onProgress) onProgress(loaded, total);
                        }
                        blob = new Blob(chunks, { type: 'image/jpeg' });
                    } else {
                        blob = await resp.blob();
                        if (onProgress) onProgress(blob.size, blob.size);
                    }
                    const expect = cur.bytes || cur.size;
                    if (expect && blob.size !== expect) throw new Error('size mismatch ' + blob.size + '/' + expect);
                    storeWallpaperBlob(cur.file, blob);
                    return blob;
                } catch (e) {
                    if (signal && signal.aborted) throw e;
                    // 回退同源分片链路
                }
            }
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
                    const url = wpBase + cur.file + '.p' + i;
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
            snow:   { glass:'34,30,46',    glassA:0.66, tint:'255,244,230', border:'255,236,214', accent:'#ffc48c', text:'#ffffff', sub:'rgba(255,240,224,0.82)' },
            coast:  { glass:'46,28,24',    glassA:0.66, tint:'255,214,170', border:'255,205,160', accent:'#ffb066', text:'#ffffff', sub:'rgba(255,232,214,0.85)' },
            city:   { glass:'10,14,38',    glassA:0.66, tint:'150,190,255', border:'140,200,255', accent:'#6ee7ff', text:'#f2f7ff', sub:'rgba(190,220,255,0.82)' },
            sakura: { glass:'58,34,48',    glassA:0.66, tint:'255,214,228', border:'255,205,224', accent:'#ffb7d1', text:'#ffffff', sub:'rgba(255,236,244,0.88)' },
            sand:   { glass:'62,38,18',    glassA:0.66, tint:'255,220,170', border:'255,210,150', accent:'#ffbe78', text:'#ffffff', sub:'rgba(255,238,214,0.88)' },
            rally:  { glass:'30,34,44',    glassA:0.66, tint:'255,200,170', border:'255,190,160', accent:'#ff9d6e', text:'#ffffff', sub:'rgba(255,230,214,0.86)' },
            forest: { glass:'14,40,30',    glassA:0.66, tint:'190,240,205', border:'170,230,190', accent:'#8fe3ae', text:'#f2fff6', sub:'rgba(205,245,220,0.86)' },
            ice:    { glass:'24,44,66',    glassA:0.66, tint:'205,235,255', border:'190,225,255', accent:'#a8dcff', text:'#ffffff', sub:'rgba(220,242,255,0.88)' },
            field:  { glass:'52,42,16',    glassA:0.66, tint:'255,240,190', border:'255,230,170', accent:'#ffd76e', text:'#ffffff', sub:'rgba(255,246,214,0.88)' },
            dusk:   { glass:'36,26,58',    glassA:0.66, tint:'255,205,190', border:'240,200,220', accent:'#ffb59d', text:'#ffffff', sub:'rgba(255,232,224,0.86)' },
            star:   { glass:'8,14,40',     glassA:0.66, tint:'170,200,255', border:'160,190,255', accent:'#9db8ff', text:'#f4f7ff', sub:'rgba(200,216,255,0.84)' }
        };
        // 30套专属座舱配色: 每张壁纸一套, 贯穿全部组件
        const WP_PALETTES = {
            'purple_rabbit_et5t':{accent:'#ffc48c',accent2:'#ff9d9d',glass:'34,30,46',tint:'255,244,230',border:'255,236,214'},
            'et5t_coast_sunset':{accent:'#ffb066',accent2:'#ff7e67',glass:'46,28,24',tint:'255,214,170',border:'255,205,160'},
            'et5t_city_neon':{accent:'#6ee7ff',accent2:'#c084fc',glass:'10,14,38',tint:'150,190,255',border:'140,200,255'},
            'et5t_sakura':{accent:'#ffb7d1',accent2:'#ffd9a0',glass:'58,34,48',tint:'255,214,228',border:'255,205,224'},
            'et5t_star_camp':{accent:'#9db8ff',accent2:'#6ee7c8',glass:'8,14,40',tint:'170,200,255',border:'160,190,255'},
            'et5t_sand_drift':{accent:'#ffbe78',accent2:'#ff8a5c',glass:'62,38,18',tint:'255,220,170',border:'255,210,150'},
            'et5t_dune_rally':{accent:'#ffd166',accent2:'#ff9d6e',glass:'58,40,16',tint:'255,228,180',border:'255,218,160'},
            'et5t_rally_track':{accent:'#ff6e5c',accent2:'#ffd166',glass:'34,28,36',tint:'255,205,190',border:'255,190,170'},
            'et5t_rally_paddock':{accent:'#c4a8ff',accent2:'#ffb59d',glass:'36,26,58',tint:'225,205,255',border:'215,195,255'},
            'et5t_snow_plain':{accent:'#a8dcff',accent2:'#ffffff',glass:'24,44,66',tint:'205,235,255',border:'190,225,255'},
            'et5t_ice_lake':{accent:'#5eead4',accent2:'#a8dcff',glass:'12,42,52',tint:'190,245,235',border:'170,235,225'},
            'et5t_rainforest':{accent:'#8fe3ae',accent2:'#d9f99d',glass:'14,40,30',tint:'190,240,205',border:'170,230,190'},
            'et5t_canyon':{accent:'#ff9d6e',accent2:'#ffc48c',glass:'56,30,20',tint:'255,215,185',border:'255,200,170'},
            'et5t_volcano':{accent:'#ff5c47',accent2:'#ffb066',glass:'40,20,22',tint:'255,200,180',border:'255,185,165'},
            'et5t_aurora':{accent:'#a78bfa',accent2:'#5eead4',glass:'22,20,52',tint:'215,205,255',border:'200,190,255'},
            'et5t_galaxy_peak':{accent:'#8ab8ff',accent2:'#c4a8ff',glass:'10,16,44',tint:'185,210,255',border:'170,200,255'},
            'et5t_lake_mist':{accent:'#9fd8d2',accent2:'#cfe8ff',glass:'26,46,52',tint:'210,240,238',border:'195,230,228'},
            'et5t_bamboo':{accent:'#7ed491',accent2:'#d9f99d',glass:'16,44,30',tint:'200,245,210',border:'180,235,195'},
            'et5t_maple':{accent:'#ff8a6e',accent2:'#ffd166',glass:'52,28,24',tint:'255,214,190',border:'255,200,175'},
            'et5t_lavender':{accent:'#c4a8ff',accent2:'#ffb7d1',glass:'42,32,64',tint:'228,214,255',border:'218,200,255'},
            'et5t_sunflower':{accent:'#ffd76e',accent2:'#ffb066',glass:'52,42,16',tint:'255,240,190',border:'255,230,170'},
            'et5t_port':{accent:'#ffb59d',accent2:'#8ab8ff',glass:'30,30,54',tint:'255,220,205',border:'240,210,225'},
            'et5t_airport':{accent:'#7ec8ff',accent2:'#a8f0ff',glass:'16,34,58',tint:'200,232,255',border:'185,222,255'},
            'et5t_oldtown':{accent:'#e8c39e',accent2:'#ffb59d',glass:'44,34,28',tint:'245,228,205',border:'238,218,195'},
            'et5t_future_city':{accent:'#e879f9',accent2:'#6ee7ff',glass:'26,14,48',tint:'240,200,255',border:'230,185,255'},
            'et5t_sea_bridge':{accent:'#6ec8ff',accent2:'#5eead4',glass:'14,38,62',tint:'195,232,255',border:'180,222,255'},
            'et5t_island_palm':{accent:'#5eead4',accent2:'#ffd9a0',glass:'12,46,44',tint:'195,245,232',border:'175,235,222'},
            'et5t_desert_highway':{accent:'#ffc478',accent2:'#ff9d6e',glass:'60,40,20',tint:'255,224,180',border:'255,214,165'},
            'et5t_snow_rally':{accent:'#ff7e7e',accent2:'#a8dcff',glass:'38,30,44',tint:'255,225,220',border:'245,215,225'},
            'et5t_sunset_bridge':{accent:'#ffab6e',accent2:'#ff7e9d',glass:'48,28,34',tint:'255,220,190',border:'255,208,180'}
        };
        // 每套主题组件位置: 按壁纸构图避开车身/兔子主体, 落留白区
        const WP_LAYOUT = {
            purple_rabbit_et5t:'left', et5t_coast_sunset:'left-top', et5t_city_neon:'left-top',
            et5t_sakura:'left-low', et5t_star_camp:'left-top', et5t_sand_drift:'left-top',
            et5t_dune_rally:'right-low', et5t_rally_track:'left-top', et5t_rally_paddock:'left',
            et5t_snow_plain:'left-low', et5t_ice_lake:'left-top', et5t_rainforest:'right-low',
            et5t_canyon:'left-top', et5t_volcano:'left', et5t_aurora:'left-low',
            et5t_galaxy_peak:'left-top', et5t_lake_mist:'right-low', et5t_bamboo:'left',
            et5t_maple:'left-top', et5t_lavender:'left-top', et5t_sunflower:'left-top',
            et5t_port:'left', et5t_airport:'left-low', et5t_oldtown:'right-low',
            et5t_future_city:'left-top', et5t_sea_bridge:'left-low', et5t_island_palm:'left-top',
            et5t_desert_highway:'right-low', et5t_snow_rally:'left-top', et5t_sunset_bridge:'left'
        };
        function applyWallpaperTheme(cur) {
            const base = WP_THEMES[(cur && cur.theme) || 'snow'] || WP_THEMES.snow;
            const p = (cur && WP_PALETTES[cur.id]) || {};
            const t = Object.assign({}, base, p);
            const root = document.getElementById('car-root') || document.getElementById('bcos-car-lockscreen') || document.body;
            const targets = [document.documentElement, document.body, root].filter(Boolean);
            const hexRgb = h => { const n=parseInt(h.slice(1),16); return ((n>>16)&255)+','+((n>>8)&255)+','+(n&255); };
            const accRgb = hexRgb(t.accent), acc2Rgb = hexRgb(t.accent2 || t.accent);
            targets.forEach(el => {
                el.dataset.wpTheme = (cur && cur.id) || (cur && cur.theme) || 'snow';
                el.dataset.wpLayout = (cur && WP_LAYOUT[cur.id]) || 'left';
                const s = el.style;
                s.setProperty('--wp-glass-rgb', t.glass);
                s.setProperty('--wp-glass-alpha', 0.66);
                s.setProperty('--wp-tint-rgb', t.tint);
                s.setProperty('--wp-border-rgb', t.border);
                s.setProperty('--wp-accent', t.accent);
                s.setProperty('--wp-accent-rgb', accRgb);
                s.setProperty('--wp-accent2', t.accent2 || t.accent);
                s.setProperty('--wp-accent2-rgb', acc2Rgb);
                s.setProperty('--wp-text', '#ffffff');
                s.setProperty('--wp-text-sub', 'rgba('+t.tint+',0.88)');
                // 既有组件变量同步换色: 顶栏/胶囊/dock/按钮/进度/电池/弹窗全套跟随
                s.setProperty('--car-accent', t.accent);
                s.setProperty('--car-accent2', t.accent2 || t.accent);
                s.setProperty('--car-glow', 'rgba('+accRgb+',0.45)');
                s.setProperty('--car-panel', 'rgba('+t.glass+',0.78)');
                s.setProperty('--car-border', 'rgba('+t.border+',0.45)');
                s.setProperty('--car-text', '#ffffff');
                s.setProperty('--car-text-dim', 'rgba('+t.tint+',0.82)');
            });
            const meta=document.querySelector('meta[name="theme-color"]'); if(meta) meta.setAttribute('content', t.accent);
            const tn=document.getElementById('car-theme-name');
            if(tn) tn.innerHTML='<span class="theme-dot"></span>'+((cur&&cur.themeName)||(cur&&cur.name)||'');
        }
        function applyCurrentWallpaper() {
            const mode = localStorage.getItem('car_wp_mode') || 'slideshow';
            const layer = document.getElementById('car-wallpaper-layer');
            const badge = document.getElementById('car-wp-badge-txt');
            if (!layer) return;

            if (allWallpapers.length === 0) {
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
                updateWallpaperBadge(`🖼️ ${cur.themeName || cur.name}`);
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
                    updateWallpaperBadge(`🖼️ ${cur.themeName || cur.name}`);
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
                    updateWallpaperBadge(`🖼️ ${cur.themeName || cur.name}`);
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
                    updateWallpaperBadge(`🖼️ ${cur.themeName || cur.name}`);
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
            updateWallpaperBadge(`🖼️ ${cur.themeName || cur.name}`);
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
                    <div class="label">${w.name}<br><span style="opacity:.75;font-size:.85em">${w.themeName || w.name}</span></div>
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
