/* ศูนย์รวมมินิเกมแอ็กชันสนุก ๆ สำหรับเกมคนดีศรีบ้านแบง 3D */
(() => {
  window.initArcadeGames = function (api) {
    const { $, esc, st, cl, hud, saveGame, toast, openModal, closeModal, beep, tone, noise, burst3D, getPlayer, warpTo, startPK3D, startBball3D, startVolley3D, startTakraw3D, startPetanque3D, startFutsal3D, startStage3D, startRace3D } = api;

    function ensureDailyTrack() {
      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
      if (!st.dq || st.dq.date !== today) {
        st.dq = { date: today, coins: 0, fish: 0, arcade: 0, obby: 0, claimed: {} };
      }
      return st.dq;
    }
    function trackDaily(key, amt = 1) {
      const dq = ensureDailyTrack();
      dq[key] = (dq[key] || 0) + amt;
    }

    function rewardArcade(label, money, pts, xp) {
      st.m += money;
      st.pt += pts;
      st.xp = (st.xp || 0) + xp;
      st.h = cl(st.h + 5);
      trackDaily('arcade', 1);
      hud(); saveGame();
      const p = getPlayer();
      burst3D(p.x, p.z, '#facc15', 24);
      beep([523, 659, 784, 1047], .06);
      toast(`${label} (+฿${money}${pts ? ' · +' + pts + ' แต้ม' : ''} · +${xp} XP)`);
    }

    /* ============ 1. มินิเกมตกปลา 3D ริมหนองน้ำ (ระบบเลี้ยงปลาแบบกดค้าง/ปล่อย!) ============ */
    function startFishing3D() {
      api.setMode('menu');
      const FISH = [
        { nm: '🐟 ปลานิลสด', m: 10, pt: 0, xp: 8, spd: 0.42, barW: 0.32 },
        { nm: '🐠 ปลาดุกยักษ์', m: 16, pt: 1, xp: 12, spd: 0.58, barW: 0.28 },
        { nm: '🐡 ปลาช่อนบ้านแบง', m: 24, pt: 1, xp: 18, spd: 0.76, barW: 0.25 },
        { nm: '✨ 🐠 ปลาทองในตำนาน!', m: 55, pt: 3, xp: 40, spd: 1.02, barW: 0.22 }
      ];
      let phase = 'idle', waitTm = null, rafId = 0, alive = true, holding = false;
      let curFish = FISH[0], fishX = 0.5, fishTarget = 0.5, fishTimer = 0;
      let barX = 0.5, barVel = 0, prog = 30;
      const onKD = e => { if (e.code === 'Space') { e.preventDefault(); holding = true; } };
      const onKU = e => { if (e.code === 'Space') holding = false; };
      addEventListener('keydown', onKD);
      addEventListener('keyup', onKU);
      const cleanup = () => {
        alive = false; holding = false;
        clearTimeout(waitTm); cancelAnimationFrame(rafId);
        removeEventListener('keydown', onKD); removeEventListener('keyup', onKU);
      };

      const startReel = () => {
        const r = Math.random();
        curFish = r < 0.14 ? FISH[3] : r < 0.38 ? FISH[2] : r < 0.70 ? FISH[1] : FISH[0];
        phase = 'reel'; fishX = 0.5; fishTarget = 0.25 + Math.random() * 0.5; fishTimer = 0.5;
        barX = 0.5; barVel = 0; prog = 32; holding = false;
        beep([660, 880, 1100], .05);
        openModal(`<h3 class="mh">🎣 ปลากินเบ็ดแล้ว!! เลี้ยงปลาให้อยู่ในแถบสีเขียว!</h3>
          <p class="tag"><b>กดค้าง</b> ปุ่มด้านล่าง (หรือ <b>Space</b>) เพื่อเลื่อนแถบไปขวา · <b>ปล่อย</b> เพื่อไหลกลับซ้าย</p>
          <div style="background:linear-gradient(180deg,#0ea5e9,#0369a1);border-radius:14px;padding:16px;color:#fff;margin:8px 0">
            <div style="position:relative;height:44px;background:rgba(15,23,42,.5);border-radius:99px;border:2.5px solid #fff;overflow:hidden;margin-bottom:12px">
              <div id="f-zone" style="position:absolute;top:2px;bottom:2px;width:${Math.round(curFish.barW * 100)}%;left:35%;background:rgba(74,222,128,.75);border:2px solid #dcfce7;border-radius:99px"></div>
              <div id="f-fish" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:26px;transition:none">🐟</div>
            </div>
            <div style="font:600 13px Mitr,sans-serif;margin-bottom:4px">ความคืบหน้าการดึงปลา: <b id="f-pct">32%</b></div>
            <div style="height:14px;background:rgba(15,23,42,.45);border-radius:99px;overflow:hidden;border:1.5px solid #fff">
              <div id="f-bar" style="height:100%;width:32%;background:linear-gradient(90deg,#facc15,#4ade80)"></div>
            </div>
          </div>
          <div class="row" style="justify-content:center;gap:10px">
            <button type="button" class="go" id="f-hold" style="min-width:200px;touch-action:none">⚡ กดค้างเพื่อดึงขวา! (Space)</button>
            <button type="button" class="go ghost sm" id="f-x">ออก</button>
          </div>`);
        $('f-x').onclick = () => { cleanup(); closeModal(); };
        const hb = $('f-hold');
        hb.onpointerdown = e => { e.preventDefault(); holding = true; hb.style.transform = 'scale(0.96)'; };
        const rel = () => { holding = false; hb.style.transform = ''; };
        hb.onpointerup = rel; hb.onpointerleave = rel; hb.onpointercancel = rel;

        let lastT = performance.now(), tickSnd = 0;
        const loop = now => {
          if (!alive || phase !== 'reel') return;
          rafId = requestAnimationFrame(loop);
          const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
          // ปลาว่ายดิ้นหนีแบบมีชีวิต
          fishTimer -= dt;
          if (fishTimer <= 0) {
            fishTimer = 0.45 + Math.random() * 0.85;
            fishTarget = 0.08 + Math.random() * 0.84;
          }
          const df = fishTarget - fishX;
          fishX += Math.sign(df) * Math.min(Math.abs(df), curFish.spd * dt);
          // แถบสีเขียวของผู้เล่น (กดค้าง = แรงดึงไปขวา, ปล่อย = ไหลกลับซ้าย)
          barVel += (holding ? 3.2 : -2.8) * dt;
          barVel *= Math.pow(0.86, dt * 60);
          barX += barVel * dt;
          const half = curFish.barW / 2;
          if (barX < half) { barX = half; barVel = Math.max(0, barVel); }
          if (barX > 1 - half) { barX = 1 - half; barVel = Math.min(0, barVel); }
          const inside = Math.abs(fishX - barX) <= half + 0.03;
          prog = Math.max(0, Math.min(100, prog + (inside ? 26 : -17) * dt));
          if (inside) {
            tickSnd += dt;
            if (tickSnd > 0.16) { tickSnd = 0; tone(460 + prog * 4, 0, .04, 'triangle', .04); }
          }
          const zn = $('f-zone'), fi = $('f-fish'), br = $('f-bar'), pc = $('f-pct');
          if (zn) { zn.style.left = ((barX - half) * 100) + '%'; zn.style.background = inside ? 'rgba(74,222,128,.85)' : 'rgba(250,204,21,.55)'; }
          if (fi) fi.style.left = (fishX * 100) + '%';
          if (br) br.style.width = prog + '%';
          if (pc) pc.textContent = Math.round(prog) + '%';

          if (prog >= 100) {
            phase = 'idle'; holding = false;
            trackDaily('fish', 1);
            rewardArcade(`🎣 ตกได้ ${curFish.nm}!`, curFish.m, curFish.pt, curFish.xp);
            renderIdle(`🎉 ยอดเยี่ยม! ตกได้ ${curFish.nm}! ขายได้ +฿${curFish.m}${curFish.pt ? ' · +' + curFish.pt + ' แต้ม' : ''}`, '🎣 เหวี่ยงเบ็ดตกต่อ!');
          } else if (prog <= 0) {
            phase = 'idle'; holding = false; tone(200, 0, .2);
            renderIdle('😅 ปลาสะบัดหลุดไปแล้ว! ลองเลี้ยงแถบสีเขียวตามตัวปลาใหม่อีกทีนะ', '🎣 เหวี่ยงเบ็ดใหม่');
          }
        };
        rafId = requestAnimationFrame(loop);
      };

      const renderIdle = (msg, btnTxt, wait = false) => {
        openModal(`<h3 class="mh">🎣 ตกปลา 3D ริมหนองน้ำโรงเรียน</h3>
          <div style="background:linear-gradient(180deg,#38bdf8,#0284c7);border-radius:14px;padding:18px;text-align:center;color:#fff;margin:8px 0">
            <div style="font-size:44px;line-height:1.2">${wait ? '🎣〰️' : '🪷🎣🪷'}</div>
            <p style="font:600 16px Mitr,sans-serif;margin-top:6px">${msg}</p>
          </div>
          <div class="row" style="justify-content:center;gap:10px">
            <button type="button" class="go" id="f-cast" ${wait ? 'disabled' : ''}>${btnTxt}</button>
            <button type="button" class="go ghost" id="f-x">ออก</button>
          </div>`);
        $('f-x').onclick = () => { cleanup(); closeModal(); };
        if ($('f-cast')) $('f-cast').onclick = () => {
          phase = 'wait'; tone(380, 0, .09, 'sine', .07);
          renderIdle('กำลังรอปลากินเบ็ด... เตรียมกดค้างนะ!', 'รอปลากินเบ็ด...', true);
          waitTm = setTimeout(() => { if (alive) startReel(); }, 1100 + Math.random() * 1400);
        };
      };
      renderIdle('เหวี่ยงเบ็ดลงหนองน้ำ แล้วเลี้ยงแถบสีเขียวตามตัวปลาให้เต็ม 100%!', '🎣 เหวี่ยงเบ็ดเลย!');
    }

    /* ============ 2. มินิเกมตีตัวตุ่นต้านโกง (20 วินาทีสุดมันส์!) ============ */
    function startWhack3D() {
      api.setMode('menu');
      let score = 0, combo = 0, timeLeft = 20, activeIdx = -1, activeGood = false, alive = true;
      let spawnTm = null, tickIv = null;
      const cleanup = () => { alive = false; clearTimeout(spawnTm); clearInterval(tickIv); };

      openModal(`<h3 class="mh">🔨 ตีตัวตุ่นต้านโกง! (20 วิ)</h3>
        <p class="tag">กดตี <b>👹 โจรขี้โกง (+1)</b> ให้ไวที่สุด! ห้ามตี <b>😇 เพื่อนคนดี (-1)</b> นะ!</p>
        <div style="display:flex;justify-content:space-between;font:700 15px Mitr,sans-serif;margin:6px 0;color:var(--navy)">
          <span>🎯 คะแนน: <b id="w-sc">0</b></span>
          <span>🔥 คอมโบ: <b id="w-cb">0</b></span>
          <span>⏱️ เหลือ: <b id="w-tm">20</b> วิ</span>
        </div>
        <div id="w-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0">
          ${Array.from({ length: 9 }, (_, i) => `<button type="button" data-i="${i}" style="height:74px;border-radius:14px;border:2.5px solid #cbd5e1;background:#e2e8f0;font-size:32px;cursor:pointer;transition:transform .08s,background .08s">🕳️</button>`).join('')}
        </div>
        <div class="row" style="justify-content:flex-end"><button type="button" class="go ghost sm" id="w-x">ออก</button></div>`);
      $('w-x').onclick = () => { cleanup(); closeModal(); };
      const btns = [...$('w-grid').querySelectorAll('button')];

      const popNext = () => {
        if (!alive) return;
        btns.forEach(b => { b.textContent = '🕳️'; b.style.background = '#e2e8f0'; b.style.borderColor = '#cbd5e1'; });
        activeIdx = Math.floor(Math.random() * 9);
        activeGood = Math.random() < 0.24;
        const b = btns[activeIdx];
        b.textContent = activeGood ? '😇' : '👹';
        b.style.background = activeGood ? '#dcfce7' : '#fee2e2';
        b.style.borderColor = activeGood ? '#22c55e' : '#ef4444';
        const spd = Math.max(460, 920 - score * 22);
        spawnTm = setTimeout(popNext, spd);
      };

      btns.forEach(b => b.onpointerdown = e => {
        e.preventDefault();
        if (!alive) return;
        const idx = +b.dataset.i;
        if (idx !== activeIdx) return;
        clearTimeout(spawnTm);
        if (activeGood) {
          score = Math.max(0, score - 1); combo = 0; tone(190, 0, .18);
          b.textContent = '💦';
        } else {
          combo++; score += combo >= 5 ? 2 : 1;
          tone(520 + Math.min(400, combo * 45), 0, .07, 'triangle', .08);
          b.textContent = '💥';
        }
        activeIdx = -1;
        $('w-sc').textContent = score;
        $('w-cb').textContent = combo;
        spawnTm = setTimeout(popNext, 160);
      });

      popNext();
      tickIv = setInterval(() => {
        timeLeft--;
        const el = $('w-tm'); if (el) el.textContent = timeLeft;
        if (timeLeft <= 0) {
          cleanup();
          const money = Math.min(40, score * 2 + 5), pts = score >= 12 ? 3 : score >= 6 ? 2 : 1;
          rewardArcade(`🔨 จบเกมตีตัวตุ่น ได้ ${score} คะแนน!`, money, pts, score + 10);
          openModal(`<h3 class="mh">🏆 จบเกมตีตัวตุ่นต้านโกง!</h3>
            <p class="txt" style="text-align:center">คุณทำได้ <b style="font-size:28px;color:var(--red)">${score}</b> คะแนน!<br>รับรางวัล <b>+฿${money} · +${pts} แต้มความดี</b></p>
            <div class="row" style="justify-content:center;gap:10px"><button class="go" id="w-re">เล่นอีกรอบ!</button><button class="go ghost" id="w-cl">กลับโรงเรียน</button></div>`);
          $('w-re').onclick = startWhack3D;
          $('w-cl').onclick = closeModal;
        }
      }, 1000);
    }

    /* ============ 3. มินิเกมรับเหรียญหลบระเบิด (Canvas 60fps 25 วิ!) ============ */
    function startCatchGame() {
      api.setMode('menu');
      let alive = true, score = 0, timeLeft = 25, px = 0.5, rafId = 0;
      const items = [];
      openModal(`<h3 class="mh">🧺 รับเหรียญหลบระเบิด! (25 วิ)</h3>
        <p class="tag">ลากนิ้ว/เมาส์ซ้าย-ขวา รับ <b>🪙 ⭐ 🍎</b> และหลบ <b>💣 ระเบิด</b>!</p>
        <div style="display:flex;justify-content:space-between;font:700 15px Mitr,sans-serif;margin-bottom:6px;color:var(--navy)">
          <span>🪙 คะแนน: <b id="c-sc">0</b></span><span>⏱️ เหลือ: <b id="c-tm">25</b> วิ</span>
        </div>
        <canvas id="c-cv" width="440" height="300" style="width:100%;height:auto;border-radius:14px;border:2.5px solid var(--navy);background:linear-gradient(180deg,#bae6fd,#dcfce7);touch-action:none;display:block"></canvas>
        <div class="row" style="justify-content:flex-end"><button type="button" class="go ghost sm" id="c-x">ออก</button></div>`);
      const cv = $('c-cv'), o = cv.getContext('2d');
      const stop = () => { alive = false; cancelAnimationFrame(rafId); clearInterval(tmIv); };
      $('c-x').onclick = () => { stop(); closeModal(); };
      const setX = clientX => {
        const r = cv.getBoundingClientRect();
        px = Math.max(0.08, Math.min(0.92, (clientX - r.left) / r.width));
      };
      cv.onpointerdown = e => { e.preventDefault(); setX(e.clientX); };
      cv.onpointermove = e => { if (e.buttons || e.pointerType === 'touch') setX(e.clientX); };

      let spawnT = 0, lastT = performance.now();
      const tmIv = setInterval(() => {
        timeLeft--; const el = $('c-tm'); if (el) el.textContent = timeLeft;
        if (timeLeft <= 0) {
          stop();
          const money = Math.min(45, Math.max(5, score * 2)), pts = score >= 15 ? 3 : score >= 8 ? 2 : 1;
          rewardArcade(`🧺 รับเหรียญได้ ${score} คะแนน!`, money, pts, score + 10);
          openModal(`<h3 class="mh">🏆 จบเกมรับเหรียญหลบระเบิด!</h3>
            <p class="txt" style="text-align:center">คะแนนรวม <b style="font-size:28px;color:var(--navy)">${score}</b> แต้ม!<br>รับรางวัล <b>+฿${money} · +${pts} แต้มความดี</b></p>
            <div class="row" style="justify-content:center;gap:10px"><button class="go" id="c-re">เล่นอีกรอบ!</button><button class="go ghost" id="c-cl">กลับโรงเรียน</button></div>`);
          $('c-re').onclick = startCatchGame;
          $('c-cl').onclick = closeModal;
        }
      }, 1000);

      const loop = now => {
        if (!alive) return;
        rafId = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = 0.36;
          const r = Math.random();
          const kind = r < 0.28 ? 'bomb' : r < 0.45 ? 'star' : 'coin';
          items.push({ x: 0.08 + Math.random() * 0.84, y: -0.05, vy: 0.48 + Math.random() * 0.32, kind });
        }
        o.clearRect(0, 0, 440, 300);
        // ตะกร้าผู้เล่น
        const bx = px * 440, by = 266;
        o.fillStyle = '#1d3a7a'; o.beginPath(); o.roundRect(bx - 36, by - 14, 72, 26, 10); o.fill();
        o.fillStyle = '#facc15'; o.font = '700 18px Mitr,sans-serif'; o.textAlign = 'center'; o.fillText('🧺', bx, by + 6);

        o.font = '26px sans-serif';
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i]; it.y += it.vy * dt;
          const ix = it.x * 440, iy = it.y * 300;
          o.fillText(it.kind === 'bomb' ? '💣' : it.kind === 'star' ? '⭐' : '🪙', ix, iy);
          if (Math.abs(ix - bx) < 40 && Math.abs(iy - by) < 24) {
            items.splice(i, 1);
            if (it.kind === 'bomb') { score = Math.max(0, score - 3); noise(0, .12, .2); tone(160, 0, .18); }
            else { score += it.kind === 'star' ? 2 : 1; tone(it.kind === 'star' ? 880 : 660, 0, .06, 'triangle', .07); }
            const el = $('c-sc'); if (el) el.textContent = score;
          } else if (it.y > 1.1) items.splice(i, 1);
        }
      };
      rafId = requestAnimationFrame(loop);
    }

    /* ============ 4. มินิเกมวิ่งกระโดด Double-Jump (Endless Runner 25 วิ!) ============ */
    function startRunnerGame() {
      api.setMode('menu');
      let alive = true, score = 0, timeLeft = 25, py = 0, vy = 0, jumps = 0, rafId = 0;
      const obs = [];
      openModal(`<h3 class="mh">🏃 วิ่งกระโดดโรงเรียนบ้านแบง! (25 วิ)</h3>
        <p class="tag">แตะหน้าจอ หรือกด <b>Space</b> เพื่อกระโดด (กด 2 ทีกระโดด 2 ชั้นได้!)</p>
        <div style="display:flex;justify-content:space-between;font:700 15px Mitr,sans-serif;margin-bottom:6px;color:var(--navy)">
          <span>⭐ คะแนน: <b id="r-sc">0</b></span><span>⏱️ เหลือ: <b id="r-tm">25</b> วิ</span>
        </div>
        <canvas id="r-cv" width="440" height="220" style="width:100%;height:auto;border-radius:14px;border:2.5px solid var(--navy);background:linear-gradient(180deg,#7dd3fc 0%,#e0f2fe 76%,#4ade80 76%,#22c55e 100%);touch-action:none;display:block"></canvas>
        <div class="row" style="justify-content:space-between;margin-top:8px"><button type="button" class="go" id="r-jmp">⬆️ กระโดด! (Space)</button><button type="button" class="go ghost sm" id="r-x">ออก</button></div>`);
      const cv = $('r-cv'), o = cv.getContext('2d');
      const doJump = () => {
        if (!alive || jumps >= 2) return;
        vy = 520; jumps++; tone(jumps === 2 ? 680 : 440, 0, .08, 'sine', .07);
      };
      const onKey = e => { if (e.code === 'Space') { e.preventDefault(); doJump(); } };
      addEventListener('keydown', onKey);
      const stop = () => { alive = false; cancelAnimationFrame(rafId); clearInterval(tmIv); removeEventListener('keydown', onKey); };
      $('r-x').onclick = () => { stop(); closeModal(); };
      $('r-jmp').onpointerdown = e => { e.preventDefault(); doJump(); };
      cv.onpointerdown = e => { e.preventDefault(); doJump(); };

      let spawnT = 0.7, lastT = performance.now();
      const tmIv = setInterval(() => {
        timeLeft--; const el = $('r-tm'); if (el) el.textContent = timeLeft;
        if (timeLeft <= 0) {
          stop();
          const money = Math.min(45, score * 2 + 8), pts = score >= 14 ? 3 : score >= 7 ? 2 : 1;
          rewardArcade(`🏃 วิ่งกระโดดได้ ${score} คะแนน!`, money, pts, score + 12);
          openModal(`<h3 class="mh">🏆 จบเกมวิ่งกระโดด!</h3>
            <p class="txt" style="text-align:center">ทำได้ <b style="font-size:28px;color:var(--green)">${score}</b> คะแนน!<br>รับรางวัล <b>+฿${money} · +${pts} แต้มความดี</b></p>
            <div class="row" style="justify-content:center;gap:10px"><button class="go" id="r-re">วิ่งอีกรอบ!</button><button class="go ghost" id="r-cl">กลับโรงเรียน</button></div>`);
          $('r-re').onclick = startRunnerGame;
          $('r-cl').onclick = closeModal;
        }
      }, 1000);

      const loop = now => {
        if (!alive) return;
        rafId = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
        vy -= 1450 * dt; py += vy * dt;
        if (py <= 0) { py = 0; vy = 0; jumps = 0; }
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = 0.75 + Math.random() * 0.55;
          const isStar = Math.random() < 0.42;
          obs.push({ x: 460, y: isStar ? (50 + Math.random() * 65) : 0, star: isStar, spd: 260 + score * 4 });
        }
        o.clearRect(0, 0, 440, 220);
        const groundY = 168;
        o.font = '32px sans-serif'; o.textAlign = 'center';
        o.fillText('🏃', 76, groundY - py);
        o.font = '26px sans-serif';
        for (let i = obs.length - 1; i >= 0; i--) {
          const b = obs[i]; b.x -= b.spd * dt;
          o.fillText(b.star ? '⭐' : '🚧', b.x, groundY - b.y);
          if (Math.abs(b.x - 76) < 24 && Math.abs((groundY - b.y) - (groundY - py)) < 26) {
            obs.splice(i, 1);
            if (b.star) { score += 2; tone(880, 0, .06, 'triangle', .07); }
            else { score = Math.max(0, score - 2); noise(0, .1, .18); tone(180, 0, .16); }
            const el = $('r-sc'); if (el) el.textContent = score;
          } else if (b.x < -30) {
            if (!b.star) { score += 1; const el = $('r-sc'); if (el) el.textContent = score; }
            obs.splice(i, 1);
          }
        }
      };
      rafId = requestAnimationFrame(loop);
    }

    /* ============ ศูนย์รวมมินิเกม + กระดานภารกิจสนุกประจำวัน ============ */
    function openArcadeHub() {
      api.setMode('menu');
      const dq = ensureDailyTrack();
      const quests = [
        { k: 'coins', nm: '🪙 เก็บเหรียญทอง 5 เหรียญ', cur: dq.coins, max: 5, m: 25, pt: 2 },
        { k: 'fish', nm: '🎣 ตกปลาที่หนองน้ำ 2 ตัว', cur: dq.fish, max: 2, m: 25, pt: 2 },
        { k: 'arcade', nm: '🎮 เล่นมินิเกมแอ็กชัน 2 ครั้ง', cur: dq.arcade, max: 2, m: 20, pt: 2 },
        { k: 'obby', nm: '🧗 พิชิตด่านกระโดดลอยฟ้า 1 ครั้ง', cur: dq.obby, max: 1, m: 30, pt: 3 }
      ];
      openModal(`<h3 class="mh">🎮 ศูนย์รวมมินิเกมสนุก & ภารกิจประจำวัน</h3>
        <p class="tag" style="font-weight:700;color:var(--navy)">🔥 มินิเกมแอ็กชันเล่นได้เลยทันที!</p>
        <div class="mgrid" style="margin-bottom:10px">
          <button type="button" class="btn" id="ag-fish" style="background:#e0f2fe;border-color:#0284c7">🎣 ตกปลา 3D (สุ่มปลาทอง ฿50!)</button>
          <button type="button" class="btn" id="ag-whack" style="background:#fee2e2;border-color:#ef4444">🔨 ตีตัวตุ่นต้านโกง (20 วิ)</button>
          <button type="button" class="btn" id="ag-catch" style="background:#fef9c3;border-color:#eab308">🧺 รับเหรียญหลบระเบิด (25 วิ)</button>
          <button type="button" class="btn" id="ag-run" style="background:#dcfce7;border-color:#22c55e">🏃 วิ่งกระโดด 2 ชั้น (25 วิ)</button>
          <button type="button" class="btn" id="ag-pk">⚽ ยิงจุดโทษ 3D กับครูโจ้</button>
          <button type="button" class="btn" id="ag-bb">🏀 ชู้ตบาส 3D ศูนย์กีฬา</button>
          <button type="button" class="btn" id="ag-vb">🏐 วอลเลย์บอล 3D</button>
          <button type="button" class="btn" id="ag-tk">🏸 เซปักตะกร้อ 3D</button>
          <button type="button" class="btn" id="ag-pt">🪨 เปตอง 3D</button>
          <button type="button" class="btn" id="ag-fz">⚽ ฟุตซอล 3D</button>
          <button type="button" class="btn" id="ag-st">🎤 คาราโอเกะเวทีโดม 3D</button>
          <button type="button" class="btn" id="ag-rc">♻️ แข่งเก็บขยะ 3D (45 วิ)</button>
        </div>
        <p class="tag" style="font-weight:700;color:#b45309">📋 ภารกิจสนุกประจำวัน (ทำครบกดรับรางวัล!)</p>
        <div style="display:grid;gap:6px;margin-bottom:8px">
          ${quests.map(q => {
            const done = q.cur >= q.max, clm = !!dq.claimed[q.k];
            return `<div style="display:flex;justify-content:space-between;align-items:center;background:#f8fafc;border:1.5px solid var(--line);border-radius:10px;padding:6px 10px;font-size:13px">
              <span><b>${q.nm}</b> (${Math.min(q.cur, q.max)}/${q.max})</span>
              <button type="button" class="go sm" data-dq="${q.k}" ${!done || clm ? 'disabled' : ''} style="min-height:30px;padding:3px 10px;font-size:12px">${clm ? '✅ รับแล้ว' : done ? `รับ +฿${q.m}` : `+฿${q.m}`}</button>
            </div>`;
          }).join('')}
        </div>
        <div class="row" style="justify-content:flex-end"><button type="button" class="go ghost sm" id="ag-x">ปิด</button></div>`);
      $('ag-fish').onclick = startFishing3D;
      $('ag-whack').onclick = startWhack3D;
      $('ag-catch').onclick = startCatchGame;
      $('ag-run').onclick = startRunnerGame;
      $('ag-pk').onclick = () => { closeModal(); startPK3D(); };
      $('ag-bb').onclick = () => { closeModal(); startBball3D(); };
      $('ag-vb').onclick = () => { closeModal(); startVolley3D(); };
      $('ag-tk').onclick = () => { closeModal(); startTakraw3D(); };
      $('ag-pt').onclick = () => { closeModal(); startPetanque3D(); };
      $('ag-fz').onclick = () => { closeModal(); startFutsal3D(); };
      $('ag-st').onclick = () => { closeModal(); startStage3D(); };
      $('ag-rc').onclick = () => { closeModal(); startRace3D(); };
      $('panel').querySelectorAll('[data-dq]').forEach(b => b.onclick = () => {
        const q = quests.find(x => x.k === b.dataset.dq);
        if (!q || q.cur < q.max || dq.claimed[q.k]) return;
        dq.claimed[q.k] = true;
        st.m += q.m; st.pt += q.pt; st.xp = (st.xp || 0) + 25; hud(); saveGame();
        beep([523, 659, 784, 1047], .06);
        toast(`🎉 รับรางวัลภารกิจ "${q.nm}" +฿${q.m} · +${q.pt} แต้ม!`);
        openArcadeHub();
      });
      $('ag-x').onclick = closeModal;
    }

    return { startFishing3D, startWhack3D, startCatchGame, startRunnerGame, openArcadeHub, trackDaily };
  };
})();
