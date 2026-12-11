(function (global) {
  'use strict';

  function nearestSafeBay(safeBays, x, y) {
    let best = safeBays[0];
    let bestDist = Infinity;
    for (const bay of safeBays) {
      const d = Math.hypot(bay.x - x, bay.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = bay;
      }
    }
    return best;
  }

  function findNearbyFish(fishList, x, y, maxRange = 460) {
    let best = null;
    let bestDist = maxRange;
    for (const f of fishList) {
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = f;
      }
    }
    return best;
  }

  function steerWaterStep(boat, tx, ty, speed, dt, isClearWater) {
    const dx = tx - boat.x;
    const dy = ty - boat.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 4) return;

    const stepDist = Math.min(dist, speed * dt);
    const baseAngle = Math.atan2(dy, dx);
    const offsets = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.55, -1.55, Math.PI];

    for (const off of offsets) {
      const ang = baseAngle + off;
      const nx = boat.x + Math.cos(ang) * stepDist;
      const ny = boat.y + Math.sin(ang) * stepDist;
      if (isClearWater(nx, ny, 8)) {
        boat.x = nx;
        boat.y = ny;
        return;
      }
    }
  }

  function updateFleetAndFish({ state, dt, safeBays, selectedBoat, isClearWater, addPopup, worldW, worldH }) {
    let hudDirty = false;

    // Gentle fish movement
    state.fish.forEach(f => {
      const nx = f.x + f.vx * dt;
      const ny = f.y + f.vy * dt;
      if (!isClearWater(nx, f.y, 8)) f.vx *= -1;
      else f.x = nx;
      if (!isClearWater(f.x, ny, 8)) f.vy *= -1;
      else f.y = ny;
    });

    // Pirate patrol
    state.pirates.forEach(p => {
      const nx = p.x + p.vx * dt;
      const ny = p.y + p.vy * dt;
      if (!isClearWater(nx, p.y, 8)) p.vx *= -1;
      else p.x = nx;
      if (!isClearWater(p.x, ny, 8)) p.vy *= -1;
      else p.y = ny;
    });

    // Trawlers & PT Boats
    state.boats.forEach(v => {
      if (v.catchCooldown > 0) v.catchCooldown = Math.max(0, v.catchCooldown - dt);
      const isManual = (selectedBoat === v.id);

      if (v.type === 'trawler') {
        if (!isManual) {
          if (state.pirates.length > 0) {
            const bay = nearestSafeBay(safeBays, v.x, v.y);
            v.tx = bay.x;
            v.ty = bay.y;
          } else {
            const prey = findNearbyFish(state.fish, v.x, v.y, 460);
            if (prey) {
              v.tx = prey.x;
              v.ty = prey.y;
            } else {
              const bay = nearestSafeBay(safeBays, v.x, v.y);
              v.tx = bay.x;
              v.ty = bay.y;
            }
          }
        }

        steerWaterStep(v, v.tx, v.ty, 52, dt, isClearWater);

        if (v.catchCooldown === 0) {
          const idx = state.fish.findIndex(f => Math.hypot(f.x - v.x, f.y - v.y) < 28);
          if (idx !== -1) {
            const caught = state.fish[idx];
            state.fish.splice(idx, 1);
            state.food += 40;
            state.gold += 25;
            v.catchCooldown = 0.8;
            addPopup(caught.x, caught.y - 12, '🐟 +40 Food, +$25');
            hudDirty = true;
          }
        }
      } else {
        if (!isManual && state.pirates.length > 0) {
          v.tx = state.pirates[0].x;
          v.ty = state.pirates[0].y;
        }
        steerWaterStep(v, v.tx, v.ty, 56, dt, isClearWater);

        const pIdx = state.pirates.findIndex(p => Math.hypot(p.x - v.x, p.y - v.y) < 30);
        if (pIdx !== -1) {
          const sunk = state.pirates[pIdx];
          state.pirates.splice(pIdx, 1);
          state.gold += 100;
          addPopup(sunk.x, sunk.y - 12, '💥 Pirate Sunk! +$100');
          hudDirty = true;
        }
      }
    });

    // Respawn fish if below 3
    if (state.fish.length < 3) {
      state._respawnTimer = (state._respawnTimer || 0) + dt;
      if (state._respawnTimer >= 3.5) {
        state._respawnTimer = 0;
        for (let tries = 0; tries < 30; tries++) {
          const fx = 80 + Math.random() * (worldW - 160);
          const fy = 80 + Math.random() * (worldH - 160);
          if (isClearWater(fx, fy, 12)) {
            const dir = Math.random() < 0.5 ? -1 : 1;
            state.fish.push({
              id: 'f-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
              x: fx,
              y: fy,
              vx: dir * (5 + Math.random() * 3),
              vy: (Math.random() - 0.5) * 4.5
            });
            break;
          }
        }
      }
    }

    return hudDirty;
  }

  global.UtopiaFleetAI = Object.freeze({
    nearestSafeBay,
    findNearbyFish,
    steerWaterStep,
    updateFleetAndFish
  });
})(window);