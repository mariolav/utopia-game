function isStrictlyWater(x, y, pad = 22) {
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  const g = (typeof globalThis !== 'undefined') ? globalThis : window;
  const clearFn = (typeof isClearWater === 'function')
    ? isClearWater
    : (g && typeof g.isClearWater === 'function'
      ? g.isClearWater
      : (g && g.UtopiaIslandMap && typeof g.UtopiaIslandMap.isClearWater === 'function' ? g.UtopiaIslandMap.isClearWater : null));
  if (clearFn) {
    return Boolean(clearFn(x, y, pad));
  }
  const landFn = (typeof isLand === 'function') ? isLand : (g && typeof g.isLand === 'function' ? g.isLand : null);
  if (landFn) {
    return !Boolean(landFn(x, y));
  }
  return true;
}

// Pick a spawn/entry point along top, bottom, left, or right map borders in water
function pickBorderWaterPoint(w, h, pad = 16) {
  const edges = ['top', 'bottom', 'left', 'right'];
  for (let attempt = 0; attempt < 60; attempt++) {
    const edge = edges[attempt % edges.length];
    let x = 0;
    let y = 0;
    if (edge === 'top') {
      x = 48 + Math.random() * Math.max(80, w - 96);
      y = 32;
    } else if (edge === 'bottom') {
      x = 48 + Math.random() * Math.max(80, w - 96);
      y = h - 32;
    } else if (edge === 'left') {
      x = 32;
      y = 48 + Math.random() * Math.max(80, h - 96);
    } else {
      x = w - 32;
      y = 48 + Math.random() * Math.max(80, h - 96);
    }
    if (isStrictlyWater(x, y, pad)) {
      return { x, y, edge };
    }
  }
  return { x: Math.max(36, w - 36), y: Math.max(36, h * 0.5), edge: 'right' };
}

function findSafeWaterPoint(w, h, pad = 34) {
  const bp = pickBorderWaterPoint(w, h, Math.min(20, pad));
  if (bp && isStrictlyWater(bp.x, bp.y, Math.min(20, pad))) {
    return { x: bp.x, y: bp.y };
  }
  for (let i = 0; i < 80; i++) {
    const cx = 60 + Math.random() * Math.max(120, w - 120);
    const cy = 60 + Math.random() * Math.max(120, h - 120);
    if (isStrictlyWater(cx, cy, pad)) {
      return { x: cx, y: cy };
    }
  }
  return { x: Math.max(60, w * 0.8), y: Math.max(60, h * 0.8) };
}

function findNearestPirateDist(stateObj, x, y) {
  let minDist = Infinity;
  const candidates = [];
  if (Array.isArray(stateObj.boats)) {
    stateObj.boats.forEach(b => {
      if (!b) return;
      const t = String(b.type || b.kind || '').toLowerCase();
      if (t.includes('pirate') || b.isPirate) candidates.push(b);
    });
  }
  if (Array.isArray(stateObj.pirates)) stateObj.pirates.forEach(p => { if (p) candidates.push(p); });
  if (Array.isArray(stateObj.enemies)) stateObj.enemies.forEach(e => { if (e) candidates.push(e); });
  for (const p of candidates) {
    if (typeof p.x === 'number' && typeof p.y === 'number') {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < minDist) minDist = d;
    }
  }
  if (stateObj.pirateThreat || stateObj.pirateRaidActive) {
    minDist = Math.min(minDist, 140);
  }
  return minDist;
}

function findBayHideout(stateObj, safeBaysList, portsList, x, y) {
  const spots = [];
  if (Array.isArray(safeBaysList)) safeBaysList.forEach(sb => { if (sb && typeof sb.x === 'number' && typeof sb.y === 'number') spots.push({ x: sb.x, y: sb.y }); });
  if (spots.length === 0 && Array.isArray(stateObj.safeBays)) stateObj.safeBays.forEach(sb => { if (sb && typeof sb.x === 'number' && typeof sb.y === 'number') spots.push({ x: sb.x, y: sb.y }); });
  if (spots.length === 0 && Array.isArray(portsList)) portsList.forEach(pt => { if (pt && typeof pt.x === 'number' && typeof pt.y === 'number') spots.push({ x: pt.x, y: pt.y }); });
  if (spots.length === 0) return null;
  let best = spots[0];
  let bestD = Math.hypot(best.x - x, best.y - y);
  for (let i = 1; i < spots.length; i++) {
    const d = Math.hypot(spots[i].x - x, spots[i].y - y);
    if (d < bestD) { bestD = d; best = spots[i]; }
  }
  return best;
}

function stepTrawlerCargoAndPort(stateObj, dt, extraCtx) {
  if (!stateObj) return;
  const safeDt = (typeof dt === 'number' && Number.isFinite(dt) && dt > 0) ? Math.min(dt, 0.25) : 0.016;
  const w = (typeof getFleetWorldW === 'function') ? getFleetWorldW(stateObj) : 1200;
  const h = (typeof getFleetWorldH === 'function') ? getFleetWorldH(stateObj) : 800;
  const fishList = Array.isArray(stateObj.fish) ? stateObj.fish : [];
  const safeBaysList = (extraCtx && Array.isArray(extraCtx.safeBays)) ? extraCtx.safeBays : stateObj.safeBays;

  // Route any newly spawned fish without coordinates onto an outer border water entry
  fishList.forEach((f, idx) => {
    if (!f) return;
    if (!f._borderInitialized && (!isStrictlyWater(f.x, f.y, 16) || (typeof f.x !== 'number' || typeof f.y !== 'number'))) {
      const bp = pickBorderWaterPoint(w, h, 14);
      f.x = bp.x;
      f.y = bp.y;
      f._borderInitialized = true;
      f._swimAngle = Math.atan2(h * 0.5 - f.y, w * 0.5 - f.x) + ((idx % 3) - 1) * 0.25;
    } else {
      f._borderInitialized = true;
    }
    if (!isStrictlyWater(f.x, f.y, 18)) {
      const bp = pickBorderWaterPoint(w, h, 14);
      f.x = bp.x;
      f.y = bp.y;
    }

    if (!Number.isFinite(f._swimAngle)) f._swimAngle = (idx * 1.45) % (Math.PI * 2);
    if (!Number.isFinite(f._swimTimer)) f._swimTimer = 0.8 + (idx % 4) * 0.3;
    f._swimTimer -= safeDt;
    if (f._swimTimer <= 0) {
      f._swimTimer = 1.1 + Math.random() * 1.2;
      f._swimAngle += (Math.random() - 0.5) * 0.9;
    }

    let sepX = 0, sepY = 0;
    for (let j = 0; j < fishList.length; j++) {
      if (idx === j) continue;
      const other = fishList[j];
      if (!other || typeof other.x !== 'number' || typeof other.y !== 'number') continue;
      const dx = f.x - other.x;
      const dy = f.y - other.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 105) {
        const push = (105 - d) / 105;
        sepX += (dx / d) * push * 18;
        sepY += (dy / d) * push * 18;
      }
    }

    // Gentle fish swim speed
    const swimSpeed = 14;
    const vx = Math.cos(f._swimAngle) * swimSpeed + sepX;
    const vy = Math.sin(f._swimAngle) * swimSpeed + sepY;
    const nx = f.x + vx * safeDt;
    const ny = f.y + vy * safeDt;
    if (nx > 36 && nx < w - 36 && ny > 36 && ny < h - 36 && isStrictlyWater(nx, ny, 18)) {
      f.x = nx;
      f.y = ny;
      f.vx = vx;
      f.vy = vy;
    } else {
      f._swimAngle += Math.PI * 0.8 + (Math.random() - 0.5) * 0.4;
      f.vx = Math.cos(f._swimAngle) * swimSpeed;
      f.vy = Math.sin(f._swimAngle) * swimSpeed;
    }
  });

  // Route any newly spawned pirate boats from outer map borders rather than random interior coordinates
  if (Array.isArray(stateObj.boats)) {
    stateObj.boats.forEach((b, idx) => {
      if (!b) return;
      const t = String(b.type || b.kind || '').toLowerCase();
      if ((t.includes('pirate') || b.isPirate) && !b._borderEntered) {
        b._borderEntered = true;
        if (!isStrictlyWater(b.x, b.y, 16)) {
          const bp = pickBorderWaterPoint(w, h, 14);
          b.x = bp.x;
          b.y = bp.y;
        }
      }
    });
  }

  if (!Array.isArray(stateObj.boats)) return;
  const ports = Array.isArray(stateObj.buildings)
    ? stateObj.buildings.filter(b => b && b.type === 'port' && typeof b.x === 'number' && typeof b.y === 'number')
    : [];
  const waterFish = fishList.filter(f => f && isStrictlyWater(f.x, f.y, 18));

  // Trawlers move at a calm, measured speed: hide in bay near pirates, otherwise pursue water fish up to 4/4 and unload at port
  stateObj.boats.forEach((boat, idx) => {
    if (!boat || boat.type !== 'trawler') return;
    if (!isStrictlyWater(boat.x, boat.y, 16)) {
      const wp = findSafeWaterPoint(w, h, 28);
      boat.x = wp.x;
      boat.y = wp.y;
    }
    if (typeof boat.cargo !== 'number' || !Number.isFinite(boat.cargo)) boat.cargo = 0;
    if (typeof boat._fishCooldown !== 'number' || !Number.isFinite(boat._fishCooldown)) boat._fishCooldown = 0;
    if (typeof boat._hideCooldown !== 'number' || !Number.isFinite(boat._hideCooldown)) boat._hideCooldown = 0;
    if (typeof boat._stuckTimer !== 'number' || !Number.isFinite(boat._stuckTimer)) boat._stuckTimer = 0;
    if (typeof boat._heading !== 'number' || !Number.isFinite(boat._heading)) {
      boat._heading = (idx * 1.1) % (Math.PI * 2);
    }

    boat.cargo = 0;
    if (boat._fishCooldown > 0) boat._fishCooldown = Math.max(0, boat._fishCooldown - safeDt);
    if (boat._hideCooldown > 0) boat._hideCooldown = Math.max(0, boat._hideCooldown - safeDt);

    const tryMoveWater = (tx, ty, spd, pad = 20) => {
      const dx = tx - boat.x;
      const dy = ty - boat.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = boat.x + (dx / dist) * spd * safeDt;
      const ny = boat.y + (dy / dist) * spd * safeDt;
      if (nx > 36 && nx < w - 36 && ny > 36 && ny < h - 36 && isStrictlyWater(nx, ny, pad)) {
        boat.x = nx;
        boat.y = ny;
        boat.vx = (dx / dist) * spd;
        boat.vy = (dy / dist) * spd;
        boat._stuckTimer = 0;
        return true;
      }
      boat._stuckTimer += safeDt;
      boat._heading += Math.PI * 0.65 + (Math.random() - 0.5) * 0.35;
      const px = boat.x + Math.cos(boat._heading) * spd * 0.7 * safeDt;
      const py = boat.y + Math.sin(boat._heading) * spd * 0.7 * safeDt;
      if (px > 28 && px < w - 28 && py > 28 && py < h - 28 && isStrictlyWater(px, py, pad)) {
        boat.x = px;
        boat.y = py;
        boat.vx = Math.cos(boat._heading) * spd * 0.7;
        boat.vy = Math.sin(boat._heading) * spd * 0.7;
      } else {
        boat.vx = 0;
        boat.vy = 0;
      }
      return false;
    };

    const pirateDist = findNearestPirateDist(stateObj, boat.x, boat.y);
    if (pirateDist <= 240) {
      boat._hidingInBay = true;
      const baySpot = findBayHideout(stateObj, safeBaysList, ports, boat.x, boat.y);
      if (baySpot) {
        const dBay = Math.hypot(baySpot.x - boat.x, baySpot.y - boat.y);
        if (dBay > 30) {
          tryMoveWater(baySpot.x, baySpot.y, 34, 12);
        } else {
          boat.vx = 0;
          boat.vy = 0;
        }
      } else {
        boat.vx = 0;
        boat.vy = 0;
      }
      if (boat._hideCooldown <= 0 && typeof addPopup === 'function') {
        boat._hideCooldown = 4.5;
        addPopup(boat.x, boat.y - 14, '🏴‍☠️ Pirate nearby — hiding in bay!');
      }
      return;
    }
    boat._hidingInBay = false;

    if (false && ports.length > 0) {
      let nearestPort = ports[0];
      let bestDist = Math.hypot(nearestPort.x - boat.x, nearestPort.y - boat.y);
      for (let i = 1; i < ports.length; i++) {
        const d = Math.hypot(ports[i].x - boat.x, ports[i].y - boat.y);
        if (d < bestDist) { bestDist = d; nearestPort = ports[i]; }
      }
      if (bestDist > 38) {
        tryMoveWater(nearestPort.x, nearestPort.y, 34, 12);
      } else {
        const count = boat.cargo;
        const foodGain = count * 15;
        const goldGain = count * 20;
        stateObj.food = (Number(stateObj.food) || 0) + foodGain;
        stateObj.gold = (Number(stateObj.gold) || 0) + goldGain;
        stateObj._fishFoodMo = (stateObj._fishFoodMo || 0) + foodGain;
        stateObj._fishGoldMo = (stateObj._fishGoldMo || 0) + goldGain;
        boat.cargo = 0;
        boat._fishCooldown = 0.6;
        if (typeof addPopup === 'function') {
          addPopup(nearestPort.x, nearestPort.y - 14, `⚓ Unloaded +${foodGain} Food / +$${goldGain}`);
        }
      }
      return;
    }

    let targetFish = null;
    let bestFishDist = Infinity;
    for (let i = 0; i < waterFish.length; i++) {
      const f = waterFish[i];
      if (boat._stuckTimer > 1.2 && boat._lastBlockedFishId === f.id) continue;
      const d = Math.hypot(f.x - boat.x, f.y - boat.y);
      if (d < bestFishDist) {
        bestFishDist = d;
        targetFish = f;
      }
    }

    if (typeof boat._catchPause !== 'number' || !Number.isFinite(boat._catchPause)) boat._catchPause = 0;
    if (boat._catchPause > 0) {
      boat._catchPause = Math.max(0, boat._catchPause - safeDt);
      boat.vx = 0;
      boat.vy = 0;
      return;
    }

    if (targetFish && bestFishDist > 6) {
      const moved = tryMoveWater(targetFish.x, targetFish.y, 36, 20);
      if (!moved && boat._stuckTimer > 1.2) {
        boat._lastBlockedFishId = targetFish.id;
        boat._stuckTimer = 0;
      }
    } else if (!targetFish) {
      const patrolX = boat.x + Math.cos(boat._heading) * 90;
      const patrolY = boat.y + Math.sin(boat._heading) * 90;
      tryMoveWater(patrolX, patrolY, 22, 22);
    }

    if (targetFish && bestFishDist <= 16 && boat._fishCooldown <= 0) {
      boat._fishCooldown = 1.2;
      boat._catchPause = 0.4;
      boat._stuckTimer = 0;
      boat.vx = 0;
      boat.vy = 0;
      stateObj.food = (Number(stateObj.food) || 0) + 15;
      stateObj.gold = (Number(stateObj.gold) || 0) + 20;
      stateObj._fishFoodMo = (stateObj._fishFoodMo || 0) + 15;
      stateObj._fishGoldMo = (stateObj._fishGoldMo || 0) + 20;
      // Scatter the fish school away from the trawler on contact
      const fleeAngle = Math.atan2(targetFish.y - boat.y, targetFish.x - boat.x) + (Math.random() - 0.5) * 0.7;
      targetFish._swimAngle = fleeAngle;
      targetFish._swimTimer = 1.2;
      if (typeof addPopup === 'function') {
        const cx = (boat.x + targetFish.x) * 0.5;
        const cy = (boat.y + targetFish.y) * 0.5;
        addPopup(cx, cy - 14, '🕸️🐟 Catch! +15 Food • +$20');
      }
    }
  });
}

(function (global) {
  'use strict';
  function nearestSafeBay(safeBays, x, y, index = 0) {
    let best = safeBays[0];
    let bestDist = Infinity;
    for (const bay of safeBays) {
      const d = Math.hypot(bay.x - x, bay.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = bay;
      }
    }
    const angle = index * 2.1;
    const radius = index === 0 ? 0 : 22;
    return {
      x: best.x + Math.cos(angle) * radius,
      y: best.y + Math.sin(angle) * radius
    };
  }
  function findNearbyFish(fishList, x, y, claimedIds) {
    let bestUnclaimed = null;
    let bestUnclaimedDist = Infinity;
    let bestAny = null;
    let bestAnyDist = Infinity;
    for (const f of fishList) {
      const d = Math.hypot(f.x - x, f.y - y);
      if (d < bestAnyDist) {
        bestAnyDist = d;
        bestAny = f;
      }
      if ((!claimedIds || !claimedIds.has(f.id)) && d < bestUnclaimedDist) {
        bestUnclaimedDist = d;
        bestUnclaimed = f;
      }
    }
    return bestUnclaimed || bestAny;
  }
  const DEFAULT_COAST_RING = [
    { x: 616, y: 48 },   // 0 North Cove
    { x: 830, y: 66 },   // 1 NNE
    { x: 1035, y: 165 }, // 2 NE
    { x: 1158, y: 265 }, // 3 East-North shoulder
    { x: 1168, y: 375 }, // 4 East Cape outer
    { x: 1110, y: 480 }, // 5 SE
    { x: 960, y: 545 },  // 6 SSE
    { x: 780, y: 550 },  // 7 South-East Cove
    { x: 565, y: 530 },  // 8 South-Center
    { x: 328, y: 525 },  // 9 South-West Cove
    { x: 135, y: 490 },  // 10 SW
    { x: 34, y: 375 },   // 11 West Cape outer
    { x: 65, y: 265 },   // 12 West-North shoulder
    { x: 205, y: 155 }   // 13 NW
  ];
  function getCoastRing() {
    if (typeof window !== 'undefined' && window.UtopiaIslandMap && Array.isArray(window.UtopiaIslandMap.COAST_RING) && window.UtopiaIslandMap.COAST_RING.length) {
      return window.UtopiaIslandMap.COAST_RING;
    }
    return DEFAULT_COAST_RING;
  }
  function getSafeBaysList(safeBaysArg) {
    if (Array.isArray(safeBaysArg) && safeBaysArg.length) return safeBaysArg;
    if (typeof window !== 'undefined' && window.UtopiaIslandMap && Array.isArray(window.UtopiaIslandMap.SAFE_BAYS)) {
      return window.UtopiaIslandMap.SAFE_BAYS;
    }
    return [];
  }
  const COAST_RING = getCoastRing();
  function nearestRingIndex(x, y) {
    const ring = getCoastRing();
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < ring.length; i++) {
      const d = Math.hypot(ring[i].x - x, ring[i].y - y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }
  function nearestVisibleRingIndex(x, y, pad) {
    const ring = getCoastRing();
    const checkPad = (typeof pad === 'number') ? pad : 20;
    let bestVisIdx = -1;
    let bestVisDist = Infinity;
    for (let i = 0; i < ring.length; i++) {
      const d = Math.hypot(ring[i].x - x, ring[i].y - y);
      if (d < bestVisDist && !segmentCrossesLand(x, y, ring[i].x, ring[i].y, checkPad)) {
        bestVisDist = d;
        bestVisIdx = i;
      }
    }
    return bestVisIdx !== -1 ? bestVisIdx : nearestRingIndex(x, y);
  }
  function segmentCrossesLand(x1, y1, x2, y2, pad) {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(8, Math.ceil(dist / 18));
    const checkPad = (typeof pad === 'number' && pad > 0) ? pad : 0;
    const useStrict = checkPad > 0 && typeof isStrictlyWater === 'function';
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      if (useStrict) {
        if (!isStrictlyWater(sx, sy, checkPad)) return true;
      } else {
        if (isLandAtWorld(sx, sy)) return true;
        if (typeof window !== 'undefined' && typeof window.__UTOPIA_IS_SEA_PIXEL__ === 'function' && !window.__UTOPIA_IS_SEA_PIXEL__(sx, sy)) {
          return true;
        }
      }
    }
    return false;
  }
  function resolveNavWaypoint(boat, tx, ty, safeBaysArg, padArg) {
    const ring = getCoastRing();
    const bays = getSafeBaysList(safeBaysArg);
    const checkPad = (typeof padArg === 'number') ? padArg : 22;
    const directDist = Math.hypot(tx - boat.x, ty - boat.y);
    const blocked = segmentCrossesLand(boat.x, boat.y, tx, ty, checkPad);

    // If tucked inside any safe cove and heading outside (or path blocked), exit cleanly through the cove channel
    for (let i = 0; i < bays.length; i++) {
      const bay = bays[i];
      if (!bay || typeof bay.x !== 'number' || typeof bay.y !== 'number') continue;
      const pocketR = (bay.r || 46) + 22;
      const boatInBay = Math.hypot(boat.x - bay.x, boat.y - bay.y) <= pocketR;
      const targetInBay = Math.hypot(tx - bay.x, ty - bay.y) <= pocketR;
      if (boatInBay && !targetInBay && (blocked || directDist > 90)) {
        if (typeof bay.exitX === 'number' && typeof bay.exitY === 'number') {
          return { x: bay.exitX, y: bay.exitY };
        }
        return ring[nearestVisibleRingIndex(boat.x, boat.y, Math.min(20, checkPad))];
      }
    }

    // Route around COAST_RING whenever the direct path crosses land or is long
    if (blocked || directDist > 320) {
      const visPad = Math.min(20, checkPad);
      const bIdx = nearestVisibleRingIndex(boat.x, boat.y, visPad);
      const tIdx = nearestVisibleRingIndex(tx, ty, visPad);
      const bDist = Math.hypot(ring[bIdx].x - boat.x, ring[bIdx].y - boat.y);
      if (bIdx !== tIdx) {
        const diff = (tIdx - bIdx + ring.length) % ring.length;
        const step = diff <= ring.length / 2 ? 1 : -1;
        const nextIdx = (bIdx + step + ring.length) % ring.length;
        // Pull out to ring[bIdx] first whenever cutting straight to ring[nextIdx] would clip a cape/headland
        if (bDist > 36 && segmentCrossesLand(boat.x, boat.y, ring[nextIdx].x, ring[nextIdx].y, checkPad)) {
          return ring[bIdx];
        }
        return ring[nextIdx];
      }
      // Same ring sector but still blocked: pull out to that ring waypoint first
      if (blocked) {
        return ring[bIdx];
      }
    }
    return { x: tx, y: ty };
  }
  function isLandAtWorld(wx, wy) {
  if (typeof window !== 'undefined' && typeof window.__UTOPIA_IS_LAND__ === 'function') {
    return Boolean(window.__UTOPIA_IS_LAND__(wx, wy));
  }
  if (typeof isLand === 'function') {
    return Boolean(isLand(wx, wy));
  }
  return false;
}
function isSeaAtWorld(wx, wy) {
  if (isLandAtWorld(wx, wy)) return false;
  if (typeof window !== 'undefined' && typeof window.__UTOPIA_IS_SEA_PIXEL__ === 'function') {
    return Boolean(window.__UTOPIA_IS_SEA_PIXEL__(wx, wy));
  }
  return true;
}
function isBoatWaterSafe(wx, wy, rad, isClearWater) {
  if (isLandAtWorld(wx, wy)) return false;
  if (typeof isClearWater === 'function' && !isClearWater(wx, wy, rad)) return false;
  if (typeof isStrictlyWater === 'function' && !isStrictlyWater(wx, wy, Math.min(rad, 18))) return false;
  return true;
}

function findOpenWaterAngle(x, y, isClearWater) {
    const worldW = (typeof getFleetWorldW === 'function') ? getFleetWorldW() : 1200;
    const worldH = (typeof getFleetWorldH === 'function') ? getFleetWorldH() : 700;
    let bestAng = null;
    let bestScore = -1;
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      let score = 0;
      for (const d of [14, 28, 46, 68, 95]) {
        const px = x + Math.cos(ang) * d;
        const py = y + Math.sin(ang) * d;
        if (px < 18 || px > worldW - 18 || py < 18 || py > worldH - 18) break;
        if (isLandAtWorld(px, py)) break;
        score += d;
        if (typeof isClearWater === 'function' && isClearWater(px, py, 18)) {
          score += d;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestAng = ang;
      }
    }
    return bestScore > 0 ? bestAng : null;
  }
  function steerWaterStep(boat, rawTx, rawTy, speed, dt, isClearWater, safeBaysArg, minPadArg) {
    const basePad = (typeof minPadArg === 'number') ? minPadArg : 22;
    const midPad = Math.max(14, basePad - 2);
    const endPad = Math.max(16, basePad + 2);
    const waterOk = (wx, wy, rad) => isBoatWaterSafe(wx, wy, rad, isClearWater);
    const stepDist = Math.min(Math.hypot(rawTx - boat.x, rawTy - boat.y), speed * dt);
    if (stepDist <= 0.05) return;

    // Stuck-progress watchdog: escape cape oscillations by pulling out to the nearest visible COAST_RING node
    if (Math.hypot(rawTx - boat.x, rawTy - boat.y) > 24) {
      if (typeof boat._stuckX !== 'number' || typeof boat._stuckY !== 'number') {
        boat._stuckX = boat.x;
        boat._stuckY = boat.y;
        boat._stuckTimer = 0;
      } else if (Math.hypot(boat.x - boat._stuckX, boat.y - boat._stuckY) >= 8) {
        boat._stuckX = boat.x;
        boat._stuckY = boat.y;
        boat._stuckTimer = 0;
      } else {
        boat._stuckTimer = (boat._stuckTimer || 0) + dt;
        if (boat._stuckTimer >= 0.75) {
          const ring = getCoastRing();
          boat.navWp = ring[nearestVisibleRingIndex(boat.x, boat.y, 16)];
          boat.steerSign = -(boat.steerSign || 1);
          boat.deflectTimer = 0;
          boat._stuckX = boat.x;
          boat._stuckY = boat.y;
          boat._stuckTimer = 0;
          const escAng = findOpenWaterAngle(boat.x, boat.y, isClearWater);
          if (escAng !== null) {
            const ex = boat.x + Math.cos(escAng) * Math.max(stepDist, 12 * dt);
            const ey = boat.y + Math.sin(escAng) * Math.max(stepDist, 12 * dt);
            if (!isLandAtWorld(ex, ey)) {
              boat.heading = escAng;
              boat.x = ex;
              boat.y = ey;
            }
          }
          return;
        }
      }
    } else {
      boat._stuckTimer = 0;
      boat._stuckX = boat.x;
      boat._stuckY = boat.y;
    }

    // If boat is currently hugging the shore/bay edge, smoothly glide straight out to open water first
    if (!waterOk(boat.x, boat.y, basePad)) {
      const openAng = findOpenWaterAngle(boat.x, boat.y, isClearWater);
      if (openAng !== null) {
        if (typeof boat.heading !== 'number') boat.heading = openAng;
        let dAng = openAng - boat.heading;
        while (dAng > Math.PI) dAng -= Math.PI * 2;
        while (dAng < -Math.PI) dAng += Math.PI * 2;
        boat.heading += dAng * Math.min(1, 7.0 * dt);
        const nx = boat.x + Math.cos(openAng) * Math.max(stepDist, 22 * dt);
        const ny = boat.y + Math.sin(openAng) * Math.max(stepDist, 22 * dt);
        if (!isLandAtWorld(nx, ny)) {
          boat.x = nx;
          boat.y = ny;
          boat.navWp = null;
          return;
        }
      }
    }

    // Keep committed COAST_RING waypoint until cleared, reached, or invalidated by land
    if (boat.navWp) {
      const wpDist = Math.hypot(boat.navWp.x - boat.x, boat.navWp.y - boat.y);
      const directClear = !segmentCrossesLand(boat.x, boat.y, rawTx, rawTy, endPad);
      const wpBlocked = segmentCrossesLand(boat.x, boat.y, boat.navWp.x, boat.navWp.y, midPad);
      if (wpDist < 42 || directClear || wpBlocked) {
        boat.navWp = null;
      }
    }
    const resolved = boat.navWp || resolveNavWaypoint(boat, rawTx, rawTy, safeBaysArg, basePad);
    if (!boat.navWp && (resolved.x !== rawTx || resolved.y !== rawTy)) {
      boat.navWp = resolved;
    }

    const dx = resolved.x - boat.x;
    const dy = resolved.y - boat.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 3) return;

    const desiredAngle = Math.atan2(dy, dx);
    if (typeof boat.heading !== 'number') boat.heading = desiredAngle;
    if (!boat.steerSign) boat.steerSign = 1;

    let diff = desiredAngle - boat.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const targetHeading = boat.heading + diff * Math.min(1, 5.5 * dt);

    const midX = boat.x + Math.cos(targetHeading) * (stepDist * 0.5);
    const midY = boat.y + Math.sin(targetHeading) * (stepDist * 0.5);
    const testX = boat.x + Math.cos(targetHeading) * stepDist;
    const testY = boat.y + Math.sin(targetHeading) * stepDist;

    // Direct path clear: glide smoothly
    if (waterOk(midX, midY, midPad) && waterOk(testX, testY, endPad)) {
      boat.heading = targetHeading;
      boat.x = testX;
      boat.y = testY;
      if (boat.deflectTimer > 0) {
        boat.deflectTimer = Math.max(0, boat.deflectTimer - dt);
      }
      return;
    }

    // Near coast: pick a consistent tangent side and glide smoothly along the shoreline
    if (!boat.deflectTimer || boat.deflectTimer <= 0) {
      const cross = Math.cos(boat.heading) * dy - Math.sin(boat.heading) * dx;
      boat.steerSign = cross >= 0 ? 1 : -1;
      boat.deflectTimer = 1.2;
    } else {
      boat.deflectTimer = Math.max(0, boat.deflectTimer - dt);
    }

    const glideAngles = [0.3, 0.6, 0.95, 1.3, 1.65, -0.55, -0.95, -1.4];
    for (let i = 0; i < glideAngles.length; i++) {
      const ang = boat.heading + boat.steerSign * glideAngles[i];
      const mx = boat.x + Math.cos(ang) * (stepDist * 0.5);
      const my = boat.y + Math.sin(ang) * (stepDist * 0.5);
      const nx = boat.x + Math.cos(ang) * stepDist;
      const ny = boat.y + Math.sin(ang) * stepDist;
      if (waterOk(mx, my, midPad) && waterOk(nx, ny, Math.max(16, basePad))) {
        let turnDiff = ang - boat.heading;
        while (turnDiff > Math.PI) turnDiff -= Math.PI * 2;
        while (turnDiff < -Math.PI) turnDiff += Math.PI * 2;
        boat.heading += turnDiff * Math.min(1, 6.5 * dt);
        boat.x = nx;
        boat.y = ny;
        return;
      }
    }

    // Fallback: steer toward open water probe direction
    const openAng = findOpenWaterAngle(boat.x, boat.y, isClearWater);
    if (openAng !== null) {
      const ox = boat.x + Math.cos(openAng) * stepDist;
      const oy = boat.y + Math.sin(openAng) * stepDist;
      if (!isLandAtWorld(ox, oy)) {
        boat.heading = openAng;
        boat.x = ox;
        boat.y = oy;
      }
    }
  }
  function separateBoats(boats, dt, isClearWater) {
    const minDist = 26;
    for (let i = 0; i < boats.length; i++) {
      for (let j = i + 1; j < boats.length; j++) {
        const a = boats[i];
        const b = boats[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.5 && d < minDist) {
          const push = Math.min(1.5, ((minDist - d) * 0.15) + 10 * dt);
          const ux = dx / d;
          const uy = dy / d;
          const ax = a.x - ux * push;
          const ay = a.y - uy * push;
          const bx = b.x + ux * push;
          const by = b.y + uy * push;
          if (isClearWater(ax, ay, 20)) { a.x = ax; a.y = ay; }
          if (isClearWater(bx, by, 20)) { b.x = bx; b.y = by; }
        }
      }
    }
  }
  function spawnFishInOpenWater(state, isClearWater, worldW, worldH) {
    const w = (typeof worldW === 'number' && worldW > 0) ? worldW : ((typeof getFleetWorldW === 'function') ? getFleetWorldW(state) : 1200);
    const h = (typeof worldH === 'number' && worldH > 0) ? worldH : ((typeof getFleetWorldH === 'function') ? getFleetWorldH(state) : 700);
    const edges = ['bottom', 'left', 'right', 'top'];
    const rEdge = Math.random();
    const preferredEdge = rEdge < 0.55 ? 'bottom' : (rEdge < 0.72 ? 'left' : (rEdge < 0.89 ? 'right' : 'top'));

    const tryEdge = (edge, samples) => {
      for (let i = 0; i < samples; i++) {
        let fx = 0, fy = 0;
        if (edge === 'top') {
          fx = 60 + Math.random() * Math.max(80, w - 120);
          fy = 36 + Math.random() * 14;
        } else if (edge === 'bottom') {
          fx = 60 + Math.random() * Math.max(80, w - 120);
          fy = h - 36 - Math.random() * 14;
        } else if (edge === 'left') {
          fx = 36 + Math.random() * 14;
          fy = 60 + Math.random() * Math.max(80, h - 120);
        } else {
          fx = w - 36 - Math.random() * 14;
          fy = 60 + Math.random() * Math.max(80, h - 120);
        }
        const waterOk = (typeof isClearWater === 'function' && isClearWater(fx, fy, 14))
          || (typeof isLandAtWorld === 'function' && !isLandAtWorld(fx, fy) && fx >= 28 && fx <= w - 28 && fy >= 28 && fy <= h - 28);
        if (waterOk) {
          const aimX = w * (0.25 + Math.random() * 0.5);
          const aimY = h * (0.25 + Math.random() * 0.5);
          const inwardAngle = Math.atan2(aimY - fy, aimX - fx);
          const spd = 12 + Math.random() * 4;
          state.fish.push({
            id: 'f-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            x: fx,
            y: fy,
            vx: Math.cos(inwardAngle) * spd,
            vy: Math.sin(inwardAngle) * spd,
            _swimAngle: inwardAngle,
            _borderInitialized: true
          });
          return true;
        }
      }
      return false;
    };

    if (tryEdge(preferredEdge, 25)) return true;
    for (const e of edges) {
      if (e !== preferredEdge && tryEdge(e, 20)) return true;
    }
    return false;
  }
  
function getFleetWorldW(stateObj) {
  const st = stateObj || (typeof globalThis !== 'undefined' ? (globalThis.__UTOPIA_STATE__ || globalThis.state) : null);
  if (typeof globalThis !== 'undefined' && typeof globalThis.WORLD_W === 'number' && globalThis.WORLD_W > 0) return globalThis.WORLD_W;
  if (st && typeof st.worldW === 'number' && st.worldW > 0) return st.worldW;
  const c = (typeof document !== 'undefined') ? (document.getElementById('gameCanvas') || document.querySelector('canvas')) : null;
  if (c && c.width > 0) return c.width;
  return 1200;
}
function getFleetWorldH(stateObj) {
  const st = stateObj || (typeof globalThis !== 'undefined' ? (globalThis.__UTOPIA_STATE__ || globalThis.state) : null);
  if (typeof globalThis !== 'undefined' && typeof globalThis.WORLD_H === 'number' && globalThis.WORLD_H > 0) return globalThis.WORLD_H;
  if (st && typeof st.worldH === 'number' && st.worldH > 0) return st.worldH;
  const c = (typeof document !== 'undefined') ? (document.getElementById('gameCanvas') || document.querySelector('canvas')) : null;
  if (c && c.height > 0) return c.height;
  return 800;
}
function updateFleetAndFish({ state, dt, safeBays, selectedBoat, isClearWater, addPopup, worldW, worldH, settings }) {
  // stepTrawlerCargoAndPort disabled: trawlers now use the same smooth steerWaterStep as PT boats
    let hudDirty = false;
    const returns = (settings && settings.returns) || {};
    const inflMult = (typeof window !== 'undefined' && typeof window.__UTOPIA_GET_INFLATION__ === 'function')
      ? window.__UTOPIA_GET_INFLATION__()
      : Math.max(1, Number(state.inflationIndex) || 1);
    const trawlerGold = Math.round(Number(returns.trawler ?? 25) * inflMult);
    const ptBoatGold = Number(returns.ptboat ?? 100);
    const desiredFish = Math.max(3, state.boats.filter(b => b.type === 'trawler').length + 2);
    const pirateSpeed = Math.max(5, Number((settings && settings.pirateSpeed) ?? 28) || 28);
    const ptBoatSpeed = Math.max(5, Number((settings && settings.ptBoatSpeed) ?? 34) || 34);
    const trawlerSpeed = Math.max(5, Number((settings && settings.trawlerSpeed) ?? 42) || 42);
    while (state.fish.length < desiredFish) {
      if (!spawnFishInOpenWater(state, isClearWater, worldW, worldH)) break;
    }
    state.fish.forEach(f => {
      const stepDt = Math.min(dt, 0.05);
      const margin = 60;
      // Keep a calm cruise speed
      const spd = Math.hypot(f.vx || 0, f.vy || 0);
      if (spd < 8 || spd > 20) {
        const ang = spd > 0.1 ? Math.atan2(f.vy, f.vx) : Math.random() * Math.PI * 2;
        f.vx = Math.cos(ang) * 14;
        f.vy = Math.sin(ang) * 14;
      }
      // If stuck on land, relocate to an interior open-water point (never a border point)
      if (!isClearWater(f.x, f.y, 34)) {
        for (let tries = 0; tries < 40; tries++) {
          const rx = 90 + Math.random() * Math.max(100, worldW - 180);
          const ry = 90 + Math.random() * Math.max(100, worldH - 180);
          if (isClearWater(rx, ry, 34)) {
            f.x = rx;
            f.y = ry;
            break;
          }
        }
      }
      // Bounce cleanly inward off map edges
      let nx = f.x + f.vx * stepDt;
      let ny = f.y + f.vy * stepDt;
      if (nx < margin) { f.x = margin; f.vx = Math.abs(f.vx); nx = f.x; }
      else if (nx > worldW - margin) { f.x = worldW - margin; f.vx = -Math.abs(f.vx); nx = f.x; }
      if (ny < margin) { f.y = margin; f.vy = Math.abs(f.vy); ny = f.y; }
      else if (ny > worldH - margin) { f.y = worldH - margin; f.vy = -Math.abs(f.vy); ny = f.y; }

      // Bounce off island coastline
      let movedFish = false;
      if (!isClearWater(nx, f.y, 38)) {
        f.vx = -f.vx;
      } else {
        f.x = nx;
        movedFish = true;
      }
      if (!isClearWater(f.x, ny, 38)) {
        f.vy = -f.vy;
      } else {
        f.y = ny;
        movedFish = true;
      }
      if (!movedFish) {
        const outAng = Math.atan2(f.y - 350, f.x - 600);
        f.vx = Math.cos(outAng) * 14;
        f.vy = Math.sin(outAng) * 14;
        const ox = f.x + f.vx * stepDt;
        const oy = f.y + f.vy * stepDt;
        if (!isLandAtWorld(ox, oy)) {
          f.x = ox;
          f.y = oy;
        }
      }
    });
    function isShelteredInBay(boat) {
      return safeBays.some(bay => Math.hypot(boat.x - bay.x, boat.y - bay.y) < (bay.r || 48));
    }
    state.pirates.forEach(p => {
      let nearestExposedTrawler = null;
      let nearestDist = Infinity;
      for (const b of state.boats) {
        if (b.type === 'trawler' && !isShelteredInBay(b)) {
          const d = Math.hypot(b.x - p.x, b.y - p.y);
          if (d < nearestDist) {
            nearestDist = d;
            nearestExposedTrawler = b;
          }
        }
      }
      if (nearestExposedTrawler) {
        steerWaterStep(p, nearestExposedTrawler.x, nearestExposedTrawler.y, pirateSpeed, dt, isClearWater, safeBays);
      } else {
        const pCurSpd = Math.hypot(p.vx || 0, p.vy || 0);
        if (pCurSpd > 0.01) { const pRatio = (pirateSpeed * 0.75) / pCurSpd; p.vx *= pRatio; p.vy *= pRatio; }
        const nx = p.x + p.vx * dt;
        const ny = p.y + p.vy * dt;
        if (!isClearWater(nx, p.y, 24) || safeBays.some(bay => Math.hypot(nx - bay.x, p.y - bay.y) < ((bay.r || 48) + 14))) {
          p.vx *= -1;
        } else {
          p.x = nx;
        }
        if (!isClearWater(p.x, ny, 24) || safeBays.some(bay => Math.hypot(p.x - bay.x, ny - bay.y) < ((bay.r || 48) + 14))) {
          p.vy *= -1;
        } else {
          p.y = ny;
        }
      }
    });
    // Pirate vs Trawler collision check (trawlers sheltered in safe bays are protected)
    for (let i = state.boats.length - 1; i >= 0; i--) {
      const b = state.boats[i];
      if (b.type !== 'trawler' || isShelteredInBay(b)) continue;
      const attacker = state.pirates.find(p => Math.hypot(p.x - b.x, p.y - b.y) < 30);
      if (attacker) {
        state.boats.splice(i, 1);
        addPopup(b.x, b.y - 16, '🏴‍☠️ Pirate sank Trawler!');
        if (typeof global.__UTOPIA_RECORD_LOSS__ === 'function') {
          global.__UTOPIA_RECORD_LOSS__('pirate', 'Trawler', 0, 0);
        }
        if (typeof global.__UTOPIA_QUEUE_INSURANCE__ === 'function') {
          global.__UTOPIA_QUEUE_INSURANCE__('boat', b, 'Trawler');
        }
        hudDirty = true;
      }
    }
    const claimedFishIds = new Set();
    state.boats.forEach((v, idx) => {
      if ((v.type === 'trawler' || v.type === 'ptboat') && isLandAtWorld(v.x, v.y)) {
        const bay = (typeof nearestSafeBay === 'function')
          ? nearestSafeBay(safeBays, v.x, v.y, idx)
          : (safeBays && safeBays[0]) || { x: 350, y: 368 };
        const angToBay = Math.atan2(bay.y - v.y, bay.x - v.x);
        const stepRescue = Math.max(10, 55 * Math.min(dt, 0.05));
        v.x += Math.cos(angToBay) * stepRescue;
        v.y += Math.sin(angToBay) * stepRescue;
      }
      if (v.catchCooldown > 0) v.catchCooldown = Math.max(0, v.catchCooldown - dt);
      const isManual = Boolean(v.manualOrder) && (Math.hypot((v.tx ?? v.x) - v.x, (v.ty ?? v.y) - v.y) > 10);
      if (!isManual) v.manualOrder = false;
      if (v.type === 'trawler') {
        if (!isManual) {
          let nearestPirateDist = Infinity;
          for (const p of state.pirates) {
            const pd = Math.hypot(p.x - v.x, p.y - v.y);
            if (pd < nearestPirateDist) nearestPirateDist = pd;
          }
          const rawPrey = findNearbyFish(state.fish, v.x, v.y, claimedFishIds);
          const prey = (rawPrey && !isLandAtWorld(rawPrey.x, rawPrey.y)) ? rawPrey : null;
          const preyDist = prey ? Math.hypot(prey.x - v.x, prey.y - v.y) : Infinity;
          // Immediately head to the nearest safe bay whenever any pirate is active
          if (state.pirates.length > 0) {
            if (!v._fleeingPirate) {
              v._fleeingPirate = true;
              v._haulTimer = 0;
              v._haulingFishId = null;
              v.navWp = null;
            }
            const bay = nearestSafeBay(safeBays, v.x, v.y, idx);
            if (bay) {
              v.tx = bay.x;
              v.ty = bay.y;
            }
          } else if (prey) {
            v._fleeingPirate = false;
            claimedFishIds.add(prey.id);
            v.tx = prey.x;
            v.ty = prey.y;
          } else {
            // No pirate threat: if idling inside a bay, exit to nearest open-water COAST_RING point
            if (isShelteredInBay(v)) {
              const ring = getCoastRing();
              const outPt = ring[nearestRingIndex(v.x, v.y)];
              v.tx = outPt.x;
              v.ty = outPt.y;
            } else {
              v.tx = v.x;
              v.ty = v.y;
            }
          }
        }
        if (typeof v.tx === 'number' && typeof v.ty === 'number' && isLandAtWorld(v.tx, v.ty)) {
          v.tx = v.x;
          v.ty = v.y;
        }
        if (v._haulTimer > 0) {
          v._haulTimer = Math.max(0, v._haulTimer - dt);
          const haulingSchool = state.fish.find(f => f && f.id === v._haulingFishId);
          // Rest right over the school while consuming/hauling without pulling the fish
          if (haulingSchool) {
            steerWaterStep(v, haulingSchool.x, haulingSchool.y, Math.min(trawlerSpeed * 0.45, 18), dt, isClearWater, safeBays);
          }
          if (v._haulTimer <= 0) {
            const doneIdx = state.fish.findIndex(f => f && f.id === v._haulingFishId);
            if (doneIdx !== -1) {
              const caught = state.fish[doneIdx];
              state.fish.splice(doneIdx, 1);
              const fishFoodAmt = Number.isFinite(Number(settings && settings.foods && settings.foods.trawler)) && Number(settings.foods.trawler) > 0 ? Number(settings.foods.trawler) : 40;
              state.food += fishFoodAmt;
              state.gold += trawlerGold;
              state._fishFoodMo = (state._fishFoodMo || 0) + fishFoodAmt;
              state._fishGoldMo = (state._fishGoldMo || 0) + trawlerGold;
              addPopup(caught.x, caught.y - 14, `🕸️🐟 +${fishFoodAmt} Food, +$${trawlerGold.toLocaleString()}`);
              hudDirty = true;
            }
            v._haulingFishId = null;
            v.catchCooldown = 0.8;
            v.manualOrder = false;
            v.deflectTimer = 0;
          }
        } else {
          if (Math.hypot((v.tx ?? v.x) - v.x, (v.ty ?? v.y) - v.y) > 4) {
            const enteringBay = v._fleeingPirate || safeBays.some(bay => Math.hypot((v.tx ?? v.x) - bay.x, (v.ty ?? v.y) - bay.y) < 16 && Math.hypot(v.x - bay.x, v.y - bay.y) < 105);
            steerWaterStep(v, v.tx, v.ty, trawlerSpeed, dt, isClearWater, safeBays, enteringBay ? 16 : 22);
          }
          if (v.catchCooldown === 0) {
            const fIdx = state.fish.findIndex(f => Math.hypot(f.x - v.x, f.y - v.y) < 14);
            if (fIdx !== -1) {
              v._haulingFishId = state.fish[fIdx].id;
              v._haulTimer = 0.75;
            }
          }
        }
      } else {
        if (!isManual) {
          const ptBoats = state.boats.filter(b => b.type !== 'trawler');
          const ptSlot = Math.max(0, ptBoats.indexOf(v));
          const trawlers = state.boats.filter(b => b.type === 'trawler');
          const escort = trawlers.length > 0 ? trawlers[ptSlot % trawlers.length] : null;
          let interceptTarget = null;
          if (state.pirates.length > 0) {
            let bestPirateD = Infinity;
            for (const p of state.pirates) {
              const d = Math.hypot(p.x - v.x, p.y - v.y);
              if (d < bestPirateD) {
                bestPirateD = d;
                interceptTarget = p;
              }
            }
          }

          if (interceptTarget) {
            if (!v._huntingPirate) {
              v._huntingPirate = true;
              v.navWp = null;
            }
            v.tx = interceptTarget.x;
            v.ty = interceptTarget.y;
            v._ptMoveSpeed = Math.max(ptBoatSpeed * 1.55, pirateSpeed * 1.6);
          } else if (escort) {
            v._huntingPirate = false;
            const distToEscort = Math.hypot(escort.x - v.x, escort.y - v.y);
            if (distToEscort > 110) {
              // Catch up directly to assigned trawler so PT boat never lags far away
              v.tx = escort.x;
              v.ty = escort.y;
              v._ptMoveSpeed = Math.max(ptBoatSpeed * 1.35, trawlerSpeed * 1.30);
            } else {
              v._orbitAngle = (v._orbitAngle ?? (ptSlot * 2.1)) + dt * 0.75;
              const orbitR = 54 + (Math.floor(ptSlot / Math.max(1, trawlers.length)) * 26);
              const candX = escort.x + Math.cos(v._orbitAngle) * orbitR;
              const candY = escort.y + Math.sin(v._orbitAngle) * orbitR;
              if (!isLandAtWorld(candX, candY)) {
                v.tx = candX;
                v.ty = candY;
              } else {
                v.tx = escort.x;
                v.ty = escort.y;
              }
              v._ptMoveSpeed = Math.max(ptBoatSpeed, trawlerSpeed * 1.12);
            }
          } else {
            const worldW = getFleetWorldW(state);
            const worldH = getFleetWorldH(state);
            const sectors = [[0.28,0.80],[0.52,0.82],[0.76,0.80],[0.20,0.24],[0.80,0.18],[0.52,0.09]];
            const sec = sectors[ptSlot % sectors.length];
            v._orbitAngle = (v._orbitAngle ?? (ptSlot * 1.5)) + dt * 0.45;
            v.tx = worldW * sec[0] + Math.cos(v._orbitAngle) * 70;
            v.ty = worldH * sec[1] + Math.sin(v._orbitAngle) * 70;
            v._ptMoveSpeed = ptBoatSpeed;
          }
          for (const other of ptBoats) {
            if (other === v) continue;
            const dx = v.x - other.x;
            const dy = v.y - other.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.1 && dist < 85) {
              const push = ((85 - dist) / 85) * 32 * Math.min(dt, 0.05);
              v.tx += (dx / dist) * push;
              v.ty += (dy / dist) * push;
            }
          }
          if (typeof v.tx === 'number' && typeof v.ty === 'number' && (isLandAtWorld(v.tx, v.ty) || (typeof isClearWater === 'function' && !isClearWater(v.tx, v.ty, 22)))) {
            const ring = getCoastRing();
            const safePt = ring[nearestVisibleRingIndex(v.tx, v.ty, 16)];
            v.tx = safePt.x;
            v.ty = safePt.y;
          }
        }
        if (Math.hypot((v.tx ?? v.x) - v.x, (v.ty ?? v.y) - v.y) > 4) {
          const activePtSpeed = isManual ? ptBoatSpeed : (v._ptMoveSpeed || ptBoatSpeed);
          steerWaterStep(v, v.tx, v.ty, activePtSpeed, dt, isClearWater, safeBays, 22);
        }
        const pIdx = state.pirates.findIndex(p => Math.hypot(p.x - v.x, p.y - v.y) < 34);
        if (pIdx !== -1) {
          const sunk = state.pirates[pIdx];
          state.pirates.splice(pIdx, 1);
          state.gold += ptBoatGold;
          v.manualOrder = false;
          v.deflectTimer = 0;
          addPopup(sunk.x, sunk.y - 12, `💥 Pirate Sunk! +$${ptBoatGold}`);
          hudDirty = true;
        }
      }
    });
    separateBoats(state.boats, dt, isClearWater);
    // Coastal Port Export Ship & PT Boat Escort simulation
    const ports = state.buildings.filter(b => b.type === 'port');
    const curFoodNum = Number.isFinite(Number(state.food)) ? Number(state.food) : 0;
    if (false && !state._exportShip && ports.length > 0 && curFoodNum >= 500) {
      if (typeof state._exportCooldown !== 'number' || !Number.isFinite(state._exportCooldown)) {
        state._exportCooldown = 1.5;
      }
      state._exportCooldown -= dt;
      if (state._exportCooldown <= 0) {
        const targetPort = ports[Math.floor(Math.random() * ports.length)];
        const startLeft = targetPort.x > getFleetWorldW(state) * 0.5;
        const startX = startLeft ? 36 : getFleetWorldW(state) - 36;
        const startY = Math.max(80, Math.min(getFleetWorldH(state) - 80, targetPort.y + (Math.random() - 0.5) * 180));
        state._exportShip = {
          x: startX,
          y: startY,
          portX: targetPort.x,
          portY: targetPort.y,
          phase: 'inbound',
          loadTimer: 1.8
        };
        state._exportCooldown = 10;
        addPopup(startX, startY - 18, '🚢 Export ship heading to Port!');
      }
    }
    if (state._exportShip) {
      const es = state._exportShip;
      const ptBoats = state.boats.filter(b => b.type === 'ptboat');
      const primaryEscort = ptBoats.length > 0 ? ptBoats[0] : null;
      if (es.phase === 'inbound') {
        const dx = es.portX - es.x;
        const dy = es.portY - es.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 44) {
          es.phase = 'loading';
          es.loadTimer = 1.8;
        } else {
          const step = Math.min(dist, 37.4 * dt);
          const nx = es.x + (dx / dist) * step;
          const ny = es.y + (dy / dist) * step;
          const canWater = (typeof isClearWater === 'function') ? isClearWater : ((typeof isLand === 'function') ? ((wx, wy) => !isLand(wx, wy)) : null);
          if (!canWater || canWater(nx, ny, 12)) {
            es.x = nx;
            es.y = ny;
          } else {
            const baseAng = Math.atan2(dy, dx);
            let moved = false;
            for (const offset of [0.5, -0.5, 1.0, -1.0, 1.5, -1.5, 2.2, -2.2]) {
              const candX = es.x + Math.cos(baseAng + offset) * step;
              const candY = es.y + Math.sin(baseAng + offset) * step;
              if (candX > 16 && candX < getFleetWorldW(state) - 16 && candY > 16 && candY < getFleetWorldH(state) - 16 && canWater(candX, candY, 10)) {
                es.x = candX;
                es.y = candY;
                moved = true;
                break;
              }
            }
            if (!moved) {
              es.x = nx;
              es.y = ny;
            }
          }
        }
      } else if (es.phase === 'loading') {
        es.loadTimer -= dt;
        if (es.loadTimer <= 0) {
          const fNow = Number.isFinite(Number(state.food)) ? Number(state.food) : 0;
          const gNow = Number.isFinite(Number(state.gold)) ? Number(state.gold) : 0;
          const factoryCount = state.buildings.filter(b => b.type === 'factory').length;
          const cowCount = state.buildings.filter(b => b.type === 'cow').length;
          const foodExported = Math.min(fNow, Math.max(300, Math.round(fNow * 0.10)));
          state.food = Math.max(0, fNow - foodExported);
          const payout = 150 + Math.round(foodExported * 0.12) + factoryCount * 45 + cowCount * 25;
          state.gold = gNow + payout;
          hudDirty = true;
          addPopup(es.x, es.y - 24, `📦 Exported ${foodExported.toLocaleString()} Food (+$${payout.toLocaleString()})`);
          const goLeft = es.x < getFleetWorldW(state) * 0.5;
          es.exitX = goLeft ? 16 : getFleetWorldW(state) - 16;
          es.exitY = Math.max(70, Math.min(getFleetWorldH(state) - 70, es.y + (Math.random() - 0.5) * 200));
          es.phase = 'outbound';
        }
      } else if (es.phase === 'outbound') {
        const dx = es.exitX - es.x;
        const dy = es.exitY - es.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 18 || es.x <= 18 || es.x >= getFleetWorldW(state) - 18) {
          state._exportShip = null;
        } else {
          const step = Math.min(dist, 39.6 * dt);
          es.x += (dx / dist) * step;
          es.y += (dy / dist) * step;
        }
      }
      if (state._exportShip && primaryEscort) {
        const escortX = es.x + (es.phase === 'outbound' ? 30 : -30);
        const escortY = es.y + 26;
        steerWaterStep(primaryEscort, escortX, escortY, ptBoatSpeed * 1.1, dt, isClearWater, safeBays, 22);
      }
    }
    return hudDirty;
  }
  global.UtopiaFleetAI = Object.freeze({
    nearestSafeBay,
    findNearbyFish,
    resolveNavWaypoint,
    steerWaterStep,
    separateBoats,
    updateFleetAndFish
  });
})(window);
