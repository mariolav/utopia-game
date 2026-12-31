(function (global) {
  'use strict';

  const WORLD_W = 1200;
  const WORLD_H = 700;
  const ISLAND_IMAGE_URL = 'assets/utopia_island.webp';

  const OCEAN_COLORS = Object.freeze({"top": "rgb(22, 67, 90)", "mid": "rgb(20, 61, 86)", "bot": "rgb(20, 56, 82)"});

  const ISLAND_PTS = Object.freeze([
    [554.0,114.8], [572.4,124.6], [582.4,143.0], [568.3,150.5], [564.8,162.4], [547.2,168.0], [538.2,187.0], [553.3,193.4],
    [562.6,188.8], [569.9,184.8], [582.7,201.6], [602.8,207.6], [623.1,213.4], [644.1,208.8], [662.8,198.3], [678.7,184.1],
    [689.1,166.6], [686.5,147.2], [669.7,140.1], [688.3,129.4], [708.9,130.0], [729.3,124.0], [748.6,121.3], [762.3,134.6],
    [782.0,142.8], [803.2,146.0], [822.5,139.8], [834.0,154.4], [852.3,165.7], [873.0,171.4], [893.3,172.0], [910.4,184.0],
    [916.5,200.1], [932.5,214.4], [951.1,225.1], [971.4,232.0], [990.2,230.2], [1009.4,236.1], [1018.5,254.6], [1034.0,269.2],
    [1054.1,275.6], [1065.0,288.9], [1075.2,307.0], [1092.6,317.5], [1099.2,329.2], [1103.0,347.8], [1115.1,364.5], [1097.7,375.5],
    [1077.5,378.9], [1063.9,395.5], [1047.2,406.0], [1027.0,404.6], [1005.8,406.1], [985.7,412.8], [971.5,427.0], [951.0,424.2],
    [931.1,421.9], [911.0,429.0], [896.5,444.0], [877.7,452.5], [866.7,437.8], [854.8,422.0], [869.9,408.7], [864.5,388.2],
    [852.4,370.5], [835.1,358.4], [814.7,357.1], [799.5,343.5], [778.2,342.4], [757.4,347.8], [739.2,359.2], [738.1,379.1],
    [718.8,384.2], [699.4,393.1], [684.5,406.4], [675.6,410.7], [658.5,419.5], [642.9,405.3], [624.2,394.9], [603.1,391.0],
    [582.0,388.0], [560.6,389.4], [541.4,398.0], [529.5,383.9], [509.3,378.0], [488.0,380.0], [467.9,387.2], [451.9,391.9],
    [432.4,384.8], [423.8,370.0], [431.8,353.0], [424.1,333.3], [406.3,321.8], [386.5,314.0], [368.9,315.7], [348.8,310.0],
    [327.9,314.4], [308.6,323.5], [290.9,335.3], [278.7,352.7], [287.5,367.3], [280.0,386.0], [260.7,387.5], [239.7,386.5],
    [223.0,399.4], [204.9,397.4], [186.7,387.7], [166.5,390.8], [147.5,381.8], [129.2,377.7], [111.0,387.8], [99.6,378.1],
    [89.1,362.0], [89.9,348.9], [109.2,340.8], [121.6,323.5], [133.0,307.4], [152.3,309.4], [170.8,298.6], [187.3,284.7],
    [193.6,265.9], [208.6,254.0], [225.8,241.3], [246.4,244.0], [267.4,240.6], [286.5,230.9], [304.6,219.2], [320.5,204.8],
    [334.9,189.5], [348.3,173.8], [367.0,164.9], [386.2,172.0], [407.5,169.3], [427.7,162.1], [446.9,152.5], [461.8,137.5],
    [478.8,126.5], [497.0,130.6], [518.2,130.4], [539.2,129.4]
  ]);

  const SAFE_BAYS = Object.freeze([
    {
      "id": "west_cove",
      "name": "West Cove",
      "x": 350,
      "y": 368,
      "r": 46,
      "exitX": 328,
      "exitY": 495
    },
    {
      "id": "east_cove",
      "name": "East Cove",
      "x": 788,
      "y": 398,
      "r": 46,
      "exitX": 780,
      "exitY": 525
    },
    {
      "id": "north_cove",
      "name": "North Cove",
      "x": 616,
      "y": 158,
      "r": 42,
      "exitX": 616,
      "exitY": 62
    }
  ].map(b => Object.freeze(b)));

  const COAST_RING = Object.freeze([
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
  ].map(p => Object.freeze(p)));

  const FERTILE_PATCH = Object.freeze({"cx": 452, "cy": 252, "rx": 68, "ry": 46});

  const MOUNTAINS = Object.freeze([
    {
      "x": 982,
      "y": 348,
      "w": 68,
      "h": 45
    },
    {
      "x": 602,
      "y": 298,
      "w": 58,
      "h": 38
    },
    {
      "x": 208,
      "y": 322,
      "w": 54,
      "h": 36
    }
  ].map(m => Object.freeze(m)));

  const STARTING_BUILDINGS = Object.freeze([
    {
      "id": "b1",
      "type": "house",
      "x": 706,
      "y": 244,
      "tornadoCooldown": 0
    },
    {
      "id": "b2",
      "type": "crop",
      "x": 452,
      "y": 252,
      "rainCooldown": 0,
      "stormCooldown": 0,
      "tornadoCooldown": 0
    },
    {
      "id": "b3",
      "type": "school",
      "x": 768,
      "y": 246,
      "tornadoCooldown": 0
    }
  ].map(b => Object.freeze(b)));

  const STARTING_BOATS = Object.freeze([
    {
      "id": "v1",
      "type": "trawler",
      "x": 350,
      "y": 368,
      "tx": 350,
      "ty": 368,
      "catchCooldown": 0
    }
  ].map(b => Object.freeze(b)));

  const STARTING_FISH = Object.freeze([
    {
      "id": "f1",
      "x": 250,
      "y": 575,
      "vx": 7.0,
      "vy": 1.8
    },
    {
      "id": "f2",
      "x": 585,
      "y": 612,
      "vx": -6.2,
      "vy": 2.2
    },
    {
      "id": "f3",
      "x": 910,
      "y": 585,
      "vx": 5.8,
      "vy": -2.4
    }
  ].map(f => Object.freeze(f)));

  function buildSmoothContour(pts, samplesPerSeg = 6) {
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const p0x = (prev[0] + curr[0]) * 0.5;
      const p0y = (prev[1] + curr[1]) * 0.5;
      const p1x = curr[0];
      const p1y = curr[1];
      const p2x = (curr[0] + next[0]) * 0.5;
      const p2y = (curr[1] + next[1]) * 0.5;
      for (let s = 0; s < samplesPerSeg; s++) {
        const t = s / samplesPerSeg;
        const inv = 1 - t;
        out.push([
          inv * inv * p0x + 2 * inv * t * p1x + t * t * p2x,
          inv * inv * p0y + 2 * inv * t * p1y + t * t * p2y
        ]);
      }
    }
    return out;
  }

  const SMOOTH_ISLAND = Object.freeze(buildSmoothContour(ISLAND_PTS, 6));

  // Precomputed 2px-resolution land mask + exact Euclidean distance field (O(1) lookups!)
  const GRID_STEP = 2;
  const GW = WORLD_W / GRID_STEP; // 600
  const GH = WORLD_H / GRID_STEP; // 350
  const landGrid = new Uint8Array(GW * GH);
  const distGrid = new Float32Array(GW * GH);

  (function buildSpatialField() {
    // 1. Scanline rasterize SMOOTH_ISLAND into landGrid (one-time ~1ms)
    const poly = SMOOTH_ISLAND;
    const n = poly.length;
    const xs = [];
    for (let gy = 0; gy < GH; gy++) {
      const y = gy * GRID_STEP + 1;
      xs.length = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const yi = poly[i][1], yj = poly[j][1];
        if ((yi > y) !== (yj > y)) {
          const xi = poly[i][0], xj = poly[j][0];
          xs.push(((xj - xi) * (y - yi)) / (yj - yi) + xi);
        }
      }
      xs.sort((a, b) => a - b);
      const rowOff = gy * GW;
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.max(0, Math.ceil((xs[k] - 1) / GRID_STEP));
        const x1 = Math.min(GW - 1, Math.floor((xs[k + 1] - 1) / GRID_STEP));
        for (let gx = x0; gx <= x1; gx++) landGrid[rowOff + gx] = 1;
      }
    }

    // 2. Exact 2-pass 1D squared-Euclidean distance transform (Felzenszwalb-Huttenlocher)
    const INF = 1e9;
    const f = new Float32Array(GW * GH);
    for (let gy = 0; gy < GH; gy++) {
      const rowOff = gy * GW;
      for (let gx = 0; gx < GW; gx++) {
        const idx = rowOff + gx;
        const v = landGrid[idx];
        const isEdge =
          (gx > 0 && landGrid[idx - 1] !== v) ||
          (gx + 1 < GW && landGrid[idx + 1] !== v) ||
          (gy > 0 && landGrid[idx - GW] !== v) ||
          (gy + 1 < GH && landGrid[idx + GW] !== v);
        f[idx] = isEdge ? 0 : INF;
      }
    }

    const maxDim = Math.max(GW, GH);
    const vArr = new Int32Array(maxDim);
    const zArr = new Float32Array(maxDim + 1);
    const tmpIn = new Float32Array(maxDim);
    const tmpOut = new Float32Array(maxDim);

    function edt1d(len) {
      let k = 0;
      vArr[0] = 0;
      zArr[0] = -INF;
      zArr[1] = INF;
      for (let q = 1; q < len; q++) {
        const fq = tmpIn[q];
        let s;
        while (true) {
          const vk = vArr[k];
          s = ((fq + q * q) - (tmpIn[vk] + vk * vk)) / (2 * q - 2 * vk);
          if (s <= zArr[k]) {
            k--;
            if (k < 0) { k = 0; break; }
          } else {
            break;
          }
        }
        k++;
        vArr[k] = q;
        zArr[k] = s;
        zArr[k + 1] = INF;
      }
      k = 0;
      for (let q = 0; q < len; q++) {
        while (zArr[k + 1] < q) k++;
        const d = q - vArr[k];
        tmpOut[q] = d * d + tmpIn[vArr[k]];
      }
    }

    // Pass 1: columns
    for (let gx = 0; gx < GW; gx++) {
      for (let gy = 0; gy < GH; gy++) tmpIn[gy] = f[gy * GW + gx];
      edt1d(GH);
      for (let gy = 0; gy < GH; gy++) f[gy * GW + gx] = tmpOut[gy];
    }
    // Pass 2: rows -> store Euclidean distance in world pixels
    for (let gy = 0; gy < GH; gy++) {
      const rowOff = gy * GW;
      for (let gx = 0; gx < GW; gx++) tmpIn[gx] = f[rowOff + gx];
      edt1d(GW);
      for (let gx = 0; gx < GW; gx++) distGrid[rowOff + gx] = Math.sqrt(tmpOut[gx]) * GRID_STEP;
    }
  })();

  function isLand(x, y) {
    if (x < 0 || x >= WORLD_W || y < 0 || y >= WORLD_H) return false;
    const gx = (x * 0.5) | 0;
    const gy = (y * 0.5) | 0;
    return landGrid[gy * GW + gx] === 1;
  }

  function distToIslandEdge(x, y) {
    const cx = x < 0 ? 0 : (x >= WORLD_W ? WORLD_W - 1 : x);
    const cy = y < 0 ? 0 : (y >= WORLD_H ? WORLD_H - 1 : y);
    const gx = (cx * 0.5) | 0;
    const gy = (cy * 0.5) | 0;
    const base = distGrid[gy * GW + gx];
    if (cx === x && cy === y) return base;
    return base + Math.hypot(x - cx, y - cy);
  }

  function isInFertilePatch(x, y) {
    const dx = (x - FERTILE_PATCH.cx) / FERTILE_PATCH.rx;
    const dy = (y - FERTILE_PATCH.cy) / FERTILE_PATCH.ry;
    return (dx * dx + dy * dy) <= 1;
  }

  function isClearWater(x, y, pad = 28) {
    if (x < 16 || x > WORLD_W - 16 || y < 16 || y > WORLD_H - 16) return false;
    const gx = (x * 0.5) | 0;
    const gy = (y * 0.5) | 0;
    const idx = gy * GW + gx;
    return landGrid[idx] === 0 && distGrid[idx] >= pad;
  }

  // Preload realistic alpha-feathered island artwork & bake 1:1 1200x700 bitmap once on load
  const islandImg = new Image();
  let islandImgLoaded = false;
  let islandImgFailed = false;
  let bakedIslandCanvas = null;
  islandImg.decoding = 'async';
  islandImg.onload = function () {
    if (islandImg.naturalWidth > 0) {
      islandImgLoaded = true;
      try {
        if (typeof document !== 'undefined') {
          const oc = document.createElement('canvas');
          oc.width = WORLD_W;
          oc.height = WORLD_H;
          const octx = oc.getContext('2d');
          octx.drawImage(islandImg, 0, 0, WORLD_W, WORLD_H);
          bakedIslandCanvas = oc;
        }
      } catch (_) {}
    }
  };
  islandImg.onerror = function () {
    islandImgFailed = true;
  };
  islandImg.src = ISLAND_IMAGE_URL;

  function isImageReady() {
    return islandImgLoaded && !islandImgFailed && islandImg.naturalWidth > 0;
  }

  // Pre-build reusable Path2D coastline shimmer (140 pts instead of 840 per frame!)
  let cachedCoastPath = null;
  function getCoastPath() {
    if (cachedCoastPath) return cachedCoastPath;
    if (typeof Path2D !== 'undefined') {
      const p = new Path2D();
      for (let i = 0; i < ISLAND_PTS.length; i++) {
        const pt = ISLAND_PTS[i];
        if (i === 0) p.moveTo(pt[0], pt[1]);
        else p.lineTo(pt[0], pt[1]);
      }
      p.closePath();
      cachedCoastPath = p;
      return p;
    }
    return null;
  }

  // Deterministic lightweight sparkles/wave glints across wide ocean space
  const WAVE_SEEDS = [];
  for (let i = 0; i < 64; i++) {
    WAVE_SEEDS.push({
      wx: ((i * 197 + 43) % 1800) - 300,
      wy: ((i * 131 + 29) % 1200) - 250,
      len: 20 + (i % 4) * 10,
      phase: (i * 0.73) % (Math.PI * 2),
      spd: 0.0008 + (i % 5) * 0.00018
    });
  }

  let _cachedOceanGradCtx = null;
  let _cachedOceanGradH = -1;
  let _cachedOceanGrad = null;
  let _cachedShelfCtx = null;
  let _cachedShelfGrad = null;

  function drawViewportOcean(ctx, cssW, cssH, now, camX, camY, effScale) {
    // Seamless deep-water vertical gradient matched to utopia_island.webp edges
    if (_cachedOceanGradCtx !== ctx || _cachedOceanGradH !== cssH || !_cachedOceanGrad) {
      const grad = ctx.createLinearGradient(0, 0, 0, cssH);
      grad.addColorStop(0, OCEAN_COLORS.top);
      grad.addColorStop(0.52, OCEAN_COLORS.mid);
      grad.addColorStop(1, OCEAN_COLORS.bot);
      _cachedOceanGradCtx = ctx;
      _cachedOceanGradH = cssH;
      _cachedOceanGrad = grad;
    }
    ctx.fillStyle = _cachedOceanGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle sunlit southern shelf tint in world coordinates (behind island image)
    ctx.save();
    ctx.translate(cssW * 0.5, cssH * 0.5);
    ctx.scale(effScale, effScale);
    ctx.translate(-camX, -camY);

    if (_cachedShelfCtx !== ctx || !_cachedShelfGrad) {
      const shelfGlow = ctx.createRadialGradient(590, 485, 60, 590, 515, 560);
      shelfGlow.addColorStop(0, 'rgba(34, 178, 200, 0.14)');
      shelfGlow.addColorStop(0.55, 'rgba(22, 132, 168, 0.06)');
      shelfGlow.addColorStop(1, 'rgba(20, 56, 82, 0)');
      _cachedShelfCtx = ctx;
      _cachedShelfGrad = shelfGlow;
    }
    ctx.fillStyle = _cachedShelfGrad;
    ctx.fillRect(-600, -400, WORLD_W + 1200, WORLD_H + 800);

    // Subtle animated ocean ripples & glints visible across the entire screen
    const t = now || 0;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < WAVE_SEEDS.length; i++) {
      const s = WAVE_SEEDS[i];
      const drift = Math.sin(t * s.spd + s.phase) * 20;
      const wx = s.wx + drift;
      const wy = s.wy + Math.cos(t * s.spd * 0.65 + s.phase) * 4;
      if (wx >= 40 && wx <= WORLD_W - 40 && wy >= 80 && wy <= WORLD_H - 180 && isLand(wx, wy)) continue;
      const alpha = 0.055 + 0.045 * Math.sin(t * 0.0014 + s.phase);
      ctx.strokeStyle = `rgba(186, 230, 253, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + s.len * 0.5, wy - 3.2, wx + s.len, wy);
      ctx.stroke();
    }
    ctx.restore();
  }

  function traceSmoothIsland(ctx) {
    ctx.beginPath();
    for (let i = 0; i < ISLAND_PTS.length; i++) {
      const p = ISLAND_PTS[i];
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
  }

  function drawProceduralFallback(ctx) {
    ctx.save();
    traceSmoothIsland(ctx);
    ctx.lineWidth = 26;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ebd49b';
    ctx.stroke();

    const landGrad = ctx.createLinearGradient(100, 120, 1100, 440);
    landGrad.addColorStop(0, '#2d8a4e');
    landGrad.addColorStop(0.5, '#3b9b53');
    landGrad.addColorStop(1, '#1f6b3a');
    ctx.fillStyle = landGrad;
    ctx.fill();
    ctx.restore();
  }

  function drawIslandLayer(ctx, now, state) {
    const t = now || 0;
    if (bakedIslandCanvas) {
      ctx.drawImage(bakedIslandCanvas, 0, 0);
    } else if (isImageReady()) {
      ctx.drawImage(islandImg, 0, 0, WORLD_W, WORLD_H);
    } else {
      drawProceduralFallback(ctx);
    }

    // Delicate animated surf-foam shimmer hugging the coastline (cached Path2D)
    const foamPulse = 0.16 + 0.08 * Math.sin(t * 0.0022);
    ctx.save();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = `rgba(224, 242, 254, ${foamPulse.toFixed(3)})`;
    ctx.lineJoin = 'round';
    const cPath = getCoastPath();
    if (cPath) {
      ctx.stroke(cPath);
    } else {
      traceSmoothIsland(ctx);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle translucent Fertile Valley highlight so realistic fields show through
    const fp = FERTILE_PATCH;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(fp.cx, fp.cy, fp.rx, fp.ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(132, 204, 22, 0.13)';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(217, 249, 157, 0.65)';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 'bold 10.5px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeText('🌱 ×2 Fertile', fp.cx, fp.cy - fp.ry + 11);
    ctx.fillStyle = 'rgba(247, 254, 231, 0.92)';
    ctx.fillText('🌱 ×2 Fertile', fp.cx, fp.cy - fp.ry + 11);
    ctx.restore();

    // Clean Safe Cove harbor markers (dashed circle + centered anchor only, no city names!)
    const pirateAlert = Boolean(state && Array.isArray(state.pirates) && state.pirates.length > 0);
    const pulse = pirateAlert ? (0.55 + 0.35 * Math.sin(t * 0.008)) : 0.32;

    SAFE_BAYS.forEach(bay => {
      ctx.save();
      const rad = (bay.r || 46) - 6;
      ctx.beginPath();
      ctx.arc(bay.x, bay.y, rad, 0, Math.PI * 2);
      ctx.fillStyle = pirateAlert
        ? `rgba(16, 185, 129, ${(pulse * 0.22).toFixed(3)})`
        : 'rgba(56, 189, 248, 0.07)';
      ctx.fill();

      ctx.setLineDash([4, 5]);
      ctx.lineWidth = pirateAlert ? 2.0 : 1.3;
      ctx.strokeStyle = pirateAlert
        ? `rgba(110, 231, 183, ${Math.min(0.95, pulse + 0.2).toFixed(3)})`
        : 'rgba(186, 230, 253, 0.42)';
      ctx.stroke();
      ctx.setLineDash([]);

      // Centered safe-harbor anchor icon (crisp outline, zero shadowBlur overhead)
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = 'rgba(6, 24, 42, 0.88)';
      ctx.strokeText('⚓', bay.x, bay.y);
      ctx.fillStyle = pirateAlert ? '#a7f3d0' : 'rgba(224, 242, 254, 0.92)';
      ctx.fillText('⚓', bay.x, bay.y);
      ctx.restore();
    });
  }

  global.UtopiaIslandMap = Object.freeze({
    WORLD_W,
    WORLD_H,
    ISLAND_IMAGE_URL,
    OCEAN_COLORS,
    ISLAND_PTS,
    SMOOTH_ISLAND,
    SAFE_BAYS,
    COAST_RING,
    FERTILE_PATCH,
    MOUNTAINS,
    STARTING_BUILDINGS,
    STARTING_BOATS,
    STARTING_FISH,
    buildSmoothContour,
    isLand,
    distToIslandEdge,
    isInFertilePatch,
    isClearWater,
    isImageReady,
    drawViewportOcean,
    drawIslandLayer
  });
})(window);
