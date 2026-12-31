(function (global) {
  'use strict';

  const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';
  const spriteCache = Object.create(null);

  function getEmojiStamp(emoji, pxSize = 64) {
    const key = `${emoji}_${pxSize}`;
    if (spriteCache[key]) return spriteCache[key];

    const off = document.createElement('canvas');
    off.width = pxSize;
    off.height = pxSize;
    const octx = off.getContext('2d');
    octx.font = `${Math.round(pxSize * 0.78)}px ${EMOJI_FONT}`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText(emoji, pxSize / 2, pxSize / 2 + 2);
    spriteCache[key] = off;
    return off;
  }

  // Smooth, organic island coastline with a gentle southern bay
  function buildLockedCoastline(centerX = 600, centerY = 350, steps = 240) {
    const pts = [];
    for (let i = 0; i < steps; i++) {
      const theta = (i / steps) * Math.PI * 2;

      const rxBase = 365;
      const ryBase = 215;

      // Gentle low-frequency lobes so the shore stays smooth, never jagged or pinched
      const lobeA = Math.sin(theta * 2 + 0.5) * 18;
      const lobeB = Math.cos(theta * 3 - 0.8) * 11;
      const lobeC = Math.sin(theta * 5 + 1.4) * 5;

      // Soft bay indentation along the bottom edge (theta ~ PI/2)
      const dBay = Math.atan2(Math.sin(theta - Math.PI * 0.5), Math.cos(theta - Math.PI * 0.5));
      const bayIndent = Math.exp(-(dBay * dBay) / (2 * 0.18 * 0.18)) * 42;

      const rx = rxBase + lobeA + lobeB + lobeC;
      const ry = ryBase + lobeA * 0.55 + lobeB * 0.45 + lobeC * 0.35 - bayIndent;

      pts.push({
        x: centerX + Math.cos(theta) * rx,
        y: centerY + Math.sin(theta) * ry
      });
    }
    return Object.freeze(pts);
  }

  const LOCKED_COASTLINE = buildLockedCoastline(600, 350, 240);

  const LOCKED_ZONES = Object.freeze({
    safeBay: Object.freeze({ x: 600, y: 525, rx: 78, ry: 34 }),
    fertileValley: Object.freeze({ x: 710, y: 325, rx: 125, ry: 78 })
  });

  function pointInPoly(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y;
      const xj = poly[j].x, yj = poly[j].y;
      const hit = ((yi > py) !== (yj > py)) &&
        (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 0.0001) + xi);
      if (hit) inside = !inside;
    }
    return inside;
  }

  function isLand(x, y) {
    return pointInPoly(x, y, LOCKED_COASTLINE);
  }

  function isInFertileValley(x, y) {
    const z = LOCKED_ZONES.fertileValley;
    const dx = (x - z.x) / z.rx;
    const dy = (y - z.y) / z.ry;
    return (dx * dx + dy * dy) <= 1;
  }

  function isInSafeBay(x, y) {
    const z = LOCKED_ZONES.safeBay;
    const dx = (x - z.x) / z.rx;
    const dy = (y - z.y) / z.ry;
    return (dx * dx + dy * dy) <= 1;
  }

  function traceSmoothClosedPath(ctx, pts) {
    if (!pts.length) return;
    const len = pts.length;
    ctx.beginPath();
    for (let i = 0; i < len; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % len];
      const midX = (curr.x + next.x) * 0.5;
      const midY = (curr.y + next.y) * 0.5;
      if (i === 0) {
        const prev = pts[len - 1];
        ctx.moveTo((prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
      }
      ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
    }
    ctx.closePath();
  }

  function drawFish(ctx, x, y, size = 32, vx = 1, vy = 0, now = 0) {
    const angle = Math.atan2(vy, vx || 0.001);
    const tailWag = Math.sin(now * 0.012 + x * 0.05) * 0.28;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Tail fin
    ctx.save();
    ctx.translate(-size * 0.26, 0);
    ctx.rotate(tailWag);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size * 0.24, -size * 0.2);
    ctx.lineTo(-size * 0.16, 0);
    ctx.lineTo(-size * 0.24, size * 0.2);
    ctx.closePath();
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    // Fish body
    ctx.beginPath();
    ctx.moveTo(-size * 0.28, 0);
    ctx.quadraticCurveTo(0, -size * 0.24, size * 0.38, 0);
    ctx.quadraticCurveTo(0, size * 0.24, -size * 0.28, 0);
    ctx.closePath();
    ctx.fillStyle = '#60a5fa';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#0f172a';
    ctx.stroke();

    // Eye
    ctx.beginPath();
    ctx.arc(size * 0.21, -size * 0.05, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    ctx.restore();
  }

  function drawSprite(ctx, emoji, x, y, size = 36, opts = {}) {
    if (emoji === '🐟') {
      drawFish(ctx, x, y, size, opts.vx ?? 1, opts.vy ?? 0, opts.now ?? 0);
      return;
    }

    const bob = opts.bob ? Math.sin((opts.now || 0) * 0.004 + x * 0.03) * 2.5 : 0;

    ctx.save();
    ctx.translate(x, y + bob);

    if (opts.selected) {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.62, 0, Math.PI * 2);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const stamp = getEmojiStamp(emoji, 64);
    ctx.drawImage(stamp, -size / 2, -size / 2, size, size);
    ctx.restore();
  }

  function drawIslandAndTerrain(ctx, worldW, worldH, now) {
    // Ocean
    const sea = ctx.createLinearGradient(0, 0, 0, worldH);
    sea.addColorStop(0, '#0c5682');
    sea.addColorStop(1, '#062c47');
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, worldW, worldH);

    // Gentle moving wave lines
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
    ctx.lineWidth = 1.5;
    for (let y = 70; y < worldH - 40; y += 75) {
      const drift = Math.sin(now * 0.0012 + y * 0.02) * 18;
      for (let x = 80; x < worldW - 80; x += 190) {
        const px = x + drift;
        if (!isLand(px, y)) {
          ctx.beginPath();
          ctx.moveTo(px, y);
          ctx.quadraticCurveTo(px + 22, y - 4, px + 44, y);
          ctx.stroke();
        }
      }
    }

    // Sandy beach + lush green island
    ctx.save();
    traceSmoothClosedPath(ctx, LOCKED_COASTLINE);
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#ebd49b';
    ctx.stroke();

    const landGrad = ctx.createRadialGradient(600, 350, 40, 600, 350, 420);
    landGrad.addColorStop(0, '#2f8f4e');
    landGrad.addColorStop(1, '#195c32');
    ctx.fillStyle = landGrad;
    ctx.fill();
    ctx.restore();

    // Subtle Fertile Valley tint
    const fv = LOCKED_ZONES.fertileValley;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(fv.x, fv.y, fv.rx, fv.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(163, 230, 53, 0.14)';
    ctx.fill();
    ctx.fillStyle = 'rgba(240, 253, 244, 0.8)';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌱 Fertile Valley (2× Crops)', fv.x, fv.y - fv.ry + 12);
    ctx.restore();

    // Subtle Safe Bay label
    const sb = LOCKED_ZONES.safeBay;
    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚓ Safe Bay', sb.x, sb.y + 8);
    ctx.restore();
  }

  global.UtopiaTerrainSprites = Object.freeze({
    LOCKED_COASTLINE,
    LOCKED_ZONES,
    isLand,
    isInFertileValley,
    isInSafeBay,
    drawIslandAndTerrain,
    drawSprite
  });
})(window);