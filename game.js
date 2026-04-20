(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const hud = {
    hp: document.getElementById('hp'),
    cash: document.getElementById('cash'),
    heat: document.getElementById('heat'),
    mission: document.getElementById('mission')
  };

  const world = {
    w: 2400,
    h: 1400,
    cameraX: 0,
    cameraY: 0,
    inputX: 0,
    inputY: 0,
    boosting: false,
    firing: false
  };

  const missions = [
    { text: 'Collect $120 from street drops', type: 'collect', goal: 120 },
    { text: 'Escape heat level 4 for 20 seconds', type: 'evade', goal: 20 },
    { text: 'Neutralize 12 drones', type: 'combat', goal: 12 }
  ];

  const state = {
    hp: 100,
    cash: 0,
    heat: 0,
    score: 0,
    currentMission: 0,
    missionProgress: 0,
    evadeTimer: 0,
    lastShotAt: 0
  };

  const player = {
    x: world.w / 2,
    y: world.h / 2,
    r: 16,
    speed: 2.7,
    inCar: false,
    angle: 0
  };

  const car = {
    x: player.x + 70,
    y: player.y + 20,
    r: 24,
    active: true,
    speed: 4.2,
    hp: 100
  };

  const drops = Array.from({ length: 28 }, () => ({
    x: 80 + Math.random() * (world.w - 160),
    y: 80 + Math.random() * (world.h - 160),
    value: 10 + (Math.random() * 25 | 0),
    live: true
  }));

  const enemies = Array.from({ length: 18 }, () => spawnEnemy());
  const bullets = [];

  function spawnEnemy() {
    return {
      x: Math.random() * world.w,
      y: Math.random() * world.h,
      r: 12,
      hp: 40,
      alive: true,
      cooldown: Math.random() * 800
    };
  }

  function resize() {
    canvas.width = Math.floor(window.innerWidth * devicePixelRatio);
    canvas.height = Math.floor(window.innerHeight * devicePixelRatio);
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  const stickArea = document.getElementById('stickArea');
  const stickKnob = document.getElementById('stickKnob');
  const btnShoot = document.getElementById('btnShoot');
  const btnEnter = document.getElementById('btnEnter');
  const btnBoost = document.getElementById('btnBoost');

  let stickId = null;
  let stickCenter = { x: 75, y: 75 };

  function setStick(clientX, clientY) {
    const rect = stickArea.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const dx = x - stickCenter.x;
    const dy = y - stickCenter.y;
    const mag = Math.hypot(dx, dy);
    const max = 48;
    const nx = mag > max ? (dx / mag) * max : dx;
    const ny = mag > max ? (dy / mag) * max : dy;
    stickKnob.style.transform = `translate(${nx}px, ${ny}px)`;
    world.inputX = nx / max;
    world.inputY = ny / max;
  }

  function resetStick() {
    stickKnob.style.transform = 'translate(0px, 0px)';
    world.inputX = 0;
    world.inputY = 0;
    stickId = null;
  }

  stickArea.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    stickId = t.identifier;
    setStick(t.clientX, t.clientY);
    e.preventDefault();
  }, { passive: false });

  stickArea.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        setStick(t.clientX, t.clientY);
        e.preventDefault();
        return;
      }
    }
  }, { passive: false });

  stickArea.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) resetStick();
    }
  });

  stickArea.addEventListener('touchcancel', resetStick);

  btnShoot.addEventListener('touchstart', (e) => { world.firing = true; e.preventDefault(); }, { passive: false });
  btnShoot.addEventListener('touchend', () => { world.firing = false; });

  btnEnter.addEventListener('click', () => {
    const d = Math.hypot(player.x - car.x, player.y - car.y);
    if (d < 70) player.inCar = !player.inCar;
  });

  btnBoost.addEventListener('touchstart', () => { world.boosting = true; });
  btnBoost.addEventListener('touchend', () => { world.boosting = false; });

  function shoot(now) {
    if (now - state.lastShotAt < 140) return;
    state.lastShotAt = now;
    const owner = player.inCar ? car : player;
    bullets.push({
      x: owner.x,
      y: owner.y,
      vx: Math.cos(player.angle) * 8,
      vy: Math.sin(player.angle) * 8,
      life: 90
    });
    state.heat = Math.min(5, state.heat + 0.12);
  }

  function update(dt, now) {
    const speedBase = player.inCar ? car.speed : player.speed;
    const speed = speedBase * (world.boosting ? 1.5 : 1);

    const mover = player.inCar ? car : player;
    mover.x += world.inputX * speed * dt;
    mover.y += world.inputY * speed * dt;

    mover.x = Math.max(10, Math.min(world.w - 10, mover.x));
    mover.y = Math.max(10, Math.min(world.h - 10, mover.y));

    if (player.inCar) {
      player.x = car.x;
      player.y = car.y;
    } else {
      car.x += (player.x - car.x) * 0.02;
      car.y += (player.y - car.y) * 0.02;
    }

    if (world.inputX || world.inputY) player.angle = Math.atan2(world.inputY, world.inputX);
    if (world.firing) shoot(now);

    for (const d of drops) {
      if (!d.live) continue;
      if (Math.hypot(player.x - d.x, player.y - d.y) < 22) {
        d.live = false;
        state.cash += d.value;
        state.score += d.value;
        if (missions[state.currentMission].type === 'collect') state.missionProgress += d.value;
      }
    }

    for (const b of bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      for (const e of enemies) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + 4) {
          e.hp -= 20;
          b.life = 0;
          if (e.hp <= 0) {
            e.alive = false;
            state.cash += 15;
            state.heat = Math.min(5, state.heat + 0.22);
            if (missions[state.currentMission].type === 'combat') state.missionProgress += 1;
          }
        }
      }
    }

    for (const e of enemies) {
      if (!e.alive) {
        if (Math.random() < 0.0015) Object.assign(e, spawnEnemy());
        continue;
      }
      const target = player.inCar ? car : player;
      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const dist = Math.hypot(dx, dy) + 0.01;
      e.x += (dx / dist) * (0.8 + state.heat * 0.35) * dt;
      e.y += (dy / dist) * (0.8 + state.heat * 0.35) * dt;
      e.cooldown -= 16 * dt;
      if (dist < 24 && e.cooldown < 0) {
        state.hp -= player.inCar ? 2 : 4;
        e.cooldown = 900 - state.heat * 120;
      }
    }

    state.heat = Math.max(0, state.heat - 0.0016 * dt);

    const m = missions[state.currentMission];
    if (m.type === 'evade') {
      if (state.heat < 0.4) state.evadeTimer += dt / 60;
      else state.evadeTimer = Math.max(0, state.evadeTimer - dt / 60);
      state.missionProgress = state.evadeTimer;
    }

    if (state.missionProgress >= m.goal) {
      state.cash += 100;
      state.currentMission = (state.currentMission + 1) % missions.length;
      state.missionProgress = 0;
      state.evadeTimer = 0;
      state.heat = 1.3;
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      if (b.life <= 0 || b.x < 0 || b.x > world.w || b.y < 0 || b.y > world.h) bullets.splice(i, 1);
    }

    if (state.hp <= 0) {
      state.hp = 100;
      state.heat = 0;
      state.cash = Math.max(0, state.cash - 80);
      player.x = world.w / 2;
      player.y = world.h / 2;
    }

    world.cameraX = mover.x - window.innerWidth / 2;
    world.cameraY = mover.y - window.innerHeight / 2;
    world.cameraX = Math.max(0, Math.min(world.w - window.innerWidth, world.cameraX));
    world.cameraY = Math.max(0, Math.min(world.h - window.innerHeight, world.cameraY));

    hud.hp.textContent = Math.floor(state.hp);
    hud.cash.textContent = Math.floor(state.cash);
    hud.heat.textContent = state.heat.toFixed(1);
    const p = missions[state.currentMission];
    hud.mission.textContent = `${p.text} (${Math.floor(state.missionProgress)}/${p.goal})`;
  }

  function drawGrid() {
    const tile = 80;
    const startX = Math.floor(world.cameraX / tile) * tile;
    const startY = Math.floor(world.cameraY / tile) * tile;

    ctx.fillStyle = '#232a34';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    for (let x = startX; x < world.cameraX + window.innerWidth + tile; x += tile) {
      for (let y = startY; y < world.cameraY + window.innerHeight + tile; y += tile) {
        const sx = x - world.cameraX;
        const sy = y - world.cameraY;
        const road = (x / tile | 0) % 4 === 0 || (y / tile | 0) % 4 === 0;
        ctx.fillStyle = road ? '#353d49' : '#1e252f';
        ctx.fillRect(sx, sy, tile - 2, tile - 2);
      }
    }
  }

  function draw() {
    drawGrid();

    for (const d of drops) {
      if (!d.live) continue;
      ctx.fillStyle = '#6df58f';
      ctx.fillRect(d.x - 5 - world.cameraX, d.y - 5 - world.cameraY, 10, 10);
    }

    if (car.active) {
      ctx.fillStyle = player.inCar ? '#5ca2ff' : '#4378c2';
      ctx.fillRect(car.x - 18 - world.cameraX, car.y - 10 - world.cameraY, 36, 20);
    }

    for (const e of enemies) {
      if (!e.alive) continue;
      ctx.fillStyle = '#ff5c5c';
      ctx.beginPath();
      ctx.arc(e.x - world.cameraX, e.y - world.cameraY, e.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of bullets) {
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(b.x - 2 - world.cameraX, b.y - 2 - world.cameraY, 4, 4);
    }

    const p = player.inCar ? car : player;
    ctx.save();
    ctx.translate(p.x - world.cameraX, p.y - world.cameraY);
    ctx.rotate(player.angle);
    ctx.fillStyle = '#2ec4ff';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, 10);
    ctx.lineTo(-12, -10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (state.heat > 0.4) {
      ctx.fillStyle = `rgba(255, 45, 45, ${Math.min(0.2, state.heat * 0.04)})`;
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(2, (now - last) / 16.6667);
    last = now;
    update(dt, now);
    draw();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
