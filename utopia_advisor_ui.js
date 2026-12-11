(function (global) {
  'use strict';

  function countType(list, type) {
    return (list || []).filter(item => item.type === type).length;
  }

  function buildCounsel(state) {
    const houses = countType(state.buildings, 'house');
    const subdivs = countType(state.buildings, 'subdivision');
    const crops = countType(state.buildings, 'crop');
    const factories = countType(state.buildings, 'factory');
    const parks = countType(state.buildings, 'park');
    const schools = countType(state.buildings, 'school');
    const hospitals = countType(state.buildings, 'hospital');
    const police = countType(state.buildings, 'police');
    const trawlers = countType(state.boats, 'trawler');
    const ptboats = countType(state.boats, 'ptboat');
    const defenses = countType(state.buildings, 'defense');
    const planes = Array.isArray(state.planes) ? state.planes : [];

    // Towns include built-in hospital, school, and police coverage
    const effectiveHospitals = hospitals + subdivs;
    const effectiveSchools = schools + subdivs;
    const effectivePolice = police + subdivs;

    const popUnit = Math.max(50, Number(global.__UTOPIA_SETTINGS__?.popPerTown) || 500);
    const housingCap = 1000 + (houses + subdivs) * popUnit;
    const items = [];

    if (housingCap < state.pop) {
      const short = state.pop - housingCap;
      items.push({
        icon: '🏘️',
        tone: '#fca5a5',
        title: `Housing Deficit (-${short.toLocaleString()} beds)`,
        detail: `Capacity ${housingCap.toLocaleString()} / ${state.pop.toLocaleString()}. Build a House or Town.`
      });
    } else if (housingCap - state.pop < 350) {
      items.push({
        icon: '🏘️',
        tone: '#fde047',
        title: `Housing Tight (${housingCap.toLocaleString()} cap)`,
        detail: `Near capacity for ${state.pop.toLocaleString()} citizens; add housing soon.`
      });
    } else {
      items.push({
        icon: '🏘️',
        tone: '#86efac',
        title: `Housing Stable (${housingCap.toLocaleString()} cap)`,
        detail: `Room for ${(housingCap - state.pop).toLocaleString()} more residents.`
      });
    }

    if (effectiveHospitals === 0) {
      items.push({
        icon: '🏥',
        tone: '#fca5a5',
        title: 'No Hospital Built',
        detail: 'Citizens lack medical care. Build a Hospital or Town to protect mood and growth.'
      });
    } else {
      const subNote = subdivs > 0 ? ` (${subdivs} via Town${subdivs > 1 ? 's' : ''})` : '';
      items.push({
        icon: '🏥',
        tone: '#86efac',
        title: `Healthcare Active (${effectiveHospitals})${subNote}`,
        detail: 'Island medical coverage is online and supporting population growth.'
      });
    }

    if (effectiveSchools === 0) {
      items.push({
        icon: '🏫',
        tone: '#fde047',
        title: 'Education Needed',
        detail: 'Build a School or Town to support citizen productivity and morale.'
      });
    } else {
      const subNote = subdivs > 0 ? ` (${subdivs} via Town${subdivs > 1 ? 's' : ''})` : '';
      items.push({
        icon: '🏫',
        tone: '#86efac',
        title: `Schools Active (${effectiveSchools})${subNote}`,
        detail: 'Local schools are supporting citizen morale and productivity.'
      });
    }

    const foodBalance = crops * 120 + trawlers * 40 - 120;
    if (state.food < 400 || foodBalance < 0) {
      items.push({
        icon: '🌾',
        tone: '#fca5a5',
        title: `Food Reserves Low (${state.food})`,
        detail: `Net ${foodBalance >= 0 ? '+' : ''}${foodBalance}/turn. Plant Crops or launch a Trawler.`
      });
    } else {
      items.push({
        icon: '🌾',
        tone: '#86efac',
        title: `Food Supply Healthy (${state.food})`,
        detail: `${crops} Crop${crops !== 1 ? 's' : ''} & ${trawlers} Trawler${trawlers !== 1 ? 's' : ''} harvesting.`
      });
    }

    if (state.pirates && state.pirates.length > 0 && ptboats === 0) {
      items.push({
        icon: '🚢',
        tone: '#fca5a5',
        title: 'Pirates in Waters!',
        detail: 'Trawlers sheltered in safe bays. Deploy a PT Boat to clear the sea.'
      });
    } else if (planes.length > 0 && defenses === 0) {
      items.push({
        icon: '🛡️',
        tone: '#fca5a5',
        title: 'Hostile Planes Inbound!',
        detail: 'No Defense station built. Deploy Defense to shoot down attacking aircraft.'
      });
    } else if (defenses > 0) {
      items.push({
        icon: '🛡️',
        tone: '#86efac',
        title: `Air Defense Active (${defenses})`,
        detail: 'Anti-air turrets patrolling skies and intercepting incoming planes.'
      });
    } else if (effectivePolice === 0 && state.pop >= 1000) {
      items.push({
        icon: '🚓',
        tone: '#fde047',
        title: 'Civil Order Unpatrolled',
        detail: 'Add a Police Station or Town to keep order as the island grows.'
      });
    } else if (parks === 0 && state.mood < 85) {
      items.push({
        icon: '🌳',
        tone: '#fde047',
        title: `Public Mood ${state.mood}%`,
        detail: 'Build a Park to boost citizen morale.'
      });
    } else if (factories === 0 && state.gold < 700) {
      items.push({
        icon: '🏭',
        tone: '#fde047',
        title: 'Treasury Low',
        detail: 'Build a Factory for industrial gold return per turn.'
      });
    }

    const jobs = typeof state._totalJobs === 'number' ? state._totalJobs : 0;
    const laborForce = typeof state._laborForce === 'number' ? state._laborForce : Math.round(state.pop * 0.60);
    const unemployed = typeof state._unemployed === 'number' ? state._unemployed : Math.max(0, laborForce - jobs);
    const benefitCost = typeof state._benefitCost === 'number' ? state._benefitCost : Math.round((unemployed / 100) * 15);
    const financeCost = typeof state._financeCost === 'number' ? state._financeCost : Math.round((state.pop / 1000) * 60);
    const wageCost = typeof state._wageCost === 'number' ? state._wageCost : 0;
    const empPct = laborForce > 0 ? Math.round((Math.min(jobs, laborForce) / laborForce) * 100) : 100;
    const unempPct = Math.max(0, 100 - empPct);

    let empCard;
    if (unempPct >= 55) {
      empCard = {
        icon: '🚨',
        tone: '#fca5a5',
        title: `Danger: ${unempPct}% Unemployed (${unemployed.toLocaleString()} out of work)`,
        detail: `${jobs.toLocaleString()} jobs for ${laborForce.toLocaleString()} working-age. Wages: -$${wageCost.toLocaleString()} • Ben: -$${benefitCost.toLocaleString()} • Civic: -$${financeCost.toLocaleString()}/mo.`
      };
    } else if (unempPct >= 25) {
      empCard = {
        icon: '⚠️',
        tone: '#fde047',
        title: `Unemployment ${unempPct}% (${unemployed.toLocaleString()} out of work)`,
        detail: `${jobs.toLocaleString()} jobs for ${laborForce.toLocaleString()} working-age. Wages: -$${wageCost.toLocaleString()} • Ben: -$${benefitCost.toLocaleString()} • Civic: -$${financeCost.toLocaleString()}/mo.`
      };
    } else {
      empCard = {
        icon: '💼',
        tone: '#86efac',
        title: `Unemployment ${unempPct}% (${unemployed.toLocaleString()} out of work)`,
        detail: `${jobs.toLocaleString()} jobs for ${laborForce.toLocaleString()} working-age. Wages: -$${wageCost.toLocaleString()} • Ben: -$${benefitCost.toLocaleString()} • Civic: -$${financeCost.toLocaleString()}/mo.`
      };
    }

    // Food for people card
    const popVal = Math.max(1, Number(state.pop) || 1000);
    const foodStock = Math.max(0, Math.round(Number(state.food) || 0));
    const foodNeedMo = Math.max(1, Math.round(popVal * 0.08));
    let foodCard;
    if (foodStock < 180) {
      foodCard = {
        icon: '🌾',
        tone: '#fca5a5',
        title: `Food Low (${foodStock.toLocaleString()} stock)`,
        detail: `People need ~${foodNeedMo.toLocaleString()}/mo for ${popVal.toLocaleString()} citizens. Add Crops, Cows, or Trawlers.`
      };
    } else if (foodStock < 350) {
      foodCard = {
        icon: '🌾',
        tone: '#fde047',
        title: `Food Tight (${foodStock.toLocaleString()} stock)`,
        detail: `People need ~${foodNeedMo.toLocaleString()}/mo for ${popVal.toLocaleString()} citizens.`
      };
    } else {
      foodCard = {
        icon: '🌾',
        tone: '#86efac',
        title: `Food Stable (${foodStock.toLocaleString()} stock)`,
        detail: `Covers ~${foodNeedMo.toLocaleString()}/mo for ${popVal.toLocaleString()} citizens; surplus exports for gold.`
      };
    }

    // Products for people card
    const prodStock = Math.max(0, Math.round(Number(state.products) || 0));
    const factoriesCnt = Array.isArray(state.buildings)
      ? state.buildings.filter(b => b && b.type === 'factory').length
      : 0;
    const prodMadeMo = factoriesCnt * (Number(global.__UTOPIA_SETTINGS__?.products?.factory ?? 60));
    const prodNeedMo = Math.max(1, Math.round((popVal / 100) * 4));
    const expObj = state._lastExports || {};
    const estNeedMo = factoriesCnt > 0 ? Math.max(1, Math.round((popVal / 100) * 4)) : 0;
    const estExpMo = factoriesCnt > 0 ? Math.max(0, prodMadeMo - estNeedMo) : 0;
    const expQtyMo = typeof expObj.prodQtyMo === 'number' ? expObj.prodQtyMo : estExpMo;
    const expGoldMo = typeof expObj.prodGoldMo === 'number' ? expObj.prodGoldMo : (expQtyMo * 2);
    let prodCard;
    if (factoriesCnt === 0) {
      prodCard = {
        icon: '📦',
        tone: '#fca5a5',
        title: 'No Factories (0/mo made)',
        detail: `People need ${prodNeedMo.toLocaleString()}/mo • Stock ${prodStock.toLocaleString()}. Build a Factory to produce & export.`
      };
    } else if (prodMadeMo >= prodNeedMo) {
      prodCard = {
        icon: '📦',
        tone: '#86efac',
        title: `Products Exporting (${prodMadeMo.toLocaleString()}/mo • ${prodStock.toLocaleString()} stock)`,
        detail: `Need ${prodNeedMo.toLocaleString()}/mo • Exporting ~${expQtyMo.toLocaleString()}/mo (+$${expGoldMo.toLocaleString()}/mo).`
      };
    } else if (prodStock >= prodNeedMo) {
      prodCard = {
        icon: '📦',
        tone: '#fde047',
        title: `Products Tight (${prodStock.toLocaleString()} stock)`,
        detail: `People need ${prodNeedMo.toLocaleString()}/mo vs ${prodMadeMo.toLocaleString()}/mo made.`
      };
    } else {
      prodCard = {
        icon: '📦',
        tone: '#fca5a5',
        title: `Products Low (${prodStock.toLocaleString()} stock)`,
        detail: `People need ${prodNeedMo.toLocaleString()}/mo (Factories make ${prodMadeMo.toLocaleString()}/mo).`
      };
    }

    // Smog / Air Quality card (no emoji icon)
    const bldgsAll = Array.isArray(state.buildings) ? state.buildings : [];
    const sCnt = bldgsAll.filter(b => b && b.type === 'subdivision').length;
    const pCnt = bldgsAll.filter(b => b && b.type === 'park').length;
    const cCnt = bldgsAll.filter(b => b && b.type === 'crop').length;
    const smogVal = typeof state.smog === 'number' && Number.isFinite(state.smog)
      ? Math.round(state.smog)
      : Math.max(0, Math.min(100, Math.round(factoriesCnt * 12 + sCnt * 3 - pCnt * 8 - cCnt * 2 - (state.raining ? 10 : 0))));
    let smogCard;
    if (smogVal >= 60) {
      smogCard = {
        icon: '',
        tone: '#fca5a5',
        title: `Smog High (${smogVal}%)`,
        detail: `Heavy pollution is hurting mood. Build Parks or Crops to clear the air.`
      };
    } else if (smogVal >= 30) {
      smogCard = {
        icon: '',
        tone: '#fde047',
        title: `Smog Moderate (${smogVal}%)`,
        detail: `Air quality is slipping (${factoriesCnt} factories vs ${pCnt} parks). Add Parks to offset.`
      };
    } else {
      smogCard = {
        icon: '',
        tone: '#86efac',
        title: `Air Clean (Smog ${smogVal}%)`,
        detail: `Healthy air quality across the island (${pCnt} parks, ${cCnt} crops offsetting smog).`
      };
    }

    // Power Grid card
    const pwr = state._power || { capacity: 150, demand: 0, poweredDefenses: 0, totalDefenses: 0, poweredFactories: 0, totalFactories: 0, deficit: 0 };
    const offlineDef = Math.max(0, (pwr.totalDefenses || 0) - (pwr.poweredDefenses || 0));
    const offlineFac = Math.max(0, (pwr.totalFactories || 0) - (pwr.poweredFactories || 0));
    let powerCard;
    if (pwr.demand > pwr.capacity) {
      const offParts = [];
      if (offlineDef > 0) offParts.push(`${offlineDef} Defense`);
      if (offlineFac > 0) offParts.push(`${offlineFac} Factory`);
      const offText = offParts.length ? ` Offline: ${offParts.join(', ')}.` : '';
      powerCard = {
        icon: '⚡',
        tone: '#fca5a5',
        title: `Power Deficit (${pwr.demand}/${pwr.capacity} MW)`,
        detail: `Short ${pwr.deficit} MW — Mood dropping sharply!${offText} Build a Nuclear Reactor.`
      };
    } else if (pwr.capacity > 0 && pwr.demand / pwr.capacity >= 0.85) {
      powerCard = {
        icon: '⚡',
        tone: '#fde047',
        title: `Power Tight (${pwr.demand}/${pwr.capacity} MW)`,
        detail: `Grid near capacity (${pwr.capacity - pwr.demand} MW spare). Plan a Nuclear Reactor.`
      };
    } else {
      powerCard = {
        icon: '⚡',
        tone: '#86efac',
        title: `Power Grid Stable (${pwr.demand}/${pwr.capacity} MW)`,
        detail: `All ${pwr.totalFactories} Factories & ${pwr.totalDefenses} Defense turrets powered.`
      };
    }

    // Pin Workforce & Power at top, and Food + Products + Smog at the bottom
    const otherItems = items.slice(0, 3);
    const wtr = state._water || { capacity: 150, demand: 0, wateredFactories: 0, totalFactories: 0, deficit: 0 };
    const dryFac = Math.max(0, (wtr.totalFactories || 0) - (wtr.wateredFactories || 0));
    let waterCard;
    if (wtr.demand > wtr.capacity) {
      const dryTxt = dryFac > 0 ? ` ${dryFac} Factory offline.` : '';
      waterCard = {
        icon: '💧',
        tone: '#fca5a5',
        title: `Water Shortage (${wtr.demand}/${wtr.capacity})`,
        detail: `Short ${wtr.deficit} — Mood dropping & growth paused!${dryTxt} Build a Water Plant.`
      };
    } else if (wtr.capacity > 0 && wtr.demand / wtr.capacity >= 0.85) {
      waterCard = {
        icon: '💧',
        tone: '#fde047',
        title: `Water Tight (${wtr.demand}/${wtr.capacity})`,
        detail: `Supply near capacity (${wtr.capacity - wtr.demand} spare). Plan a Water Plant.`
      };
    } else {
      waterCard = {
        icon: '💧',
        tone: '#86efac',
        title: `Water Supply Stable (${wtr.demand}/${wtr.capacity})`,
        detail: `Towns & all ${wtr.totalFactories} Factories supplied.`
      };
    }

    return [empCard, powerCard, waterCard, ...otherItems, foodCard, prodCard, smogCard];
  }

  function ensurePanel(container) {
    let panel = document.getElementById('utopia-counsel-panel');
    if (panel) return panel;

    panel = document.createElement('div');
    panel.id = 'utopia-counsel-panel';
    panel.style.cssText = [
      'position:absolute',
      'top:14px',
      'left:14px',
      'width:295px',
      'max-width:calc(100vw - 28px)',
      'padding:11px 13px',
      'border-radius:10px',
      `background:rgba(10, 26, 44, ${(global.__UTOPIA_GET_PANEL_ALPHA__ ? global.__UTOPIA_GET_PANEL_ALPHA__() : 0.40).toFixed(2)})`,
      'backdrop-filter:blur(3px)',
      '-webkit-backdrop-filter:blur(3px)',
      'border:1px solid rgba(125, 211, 252, 0.22)',
      'box-shadow:0 6px 18px rgba(0, 0, 0, 0.22)',
      'color:#f8fafc',
      'max-height:calc(100% - 28px)',
      'overflow-y:auto',
      'pointer-events:auto',
      'z-index:10',
      'font-family:system-ui,-apple-system,sans-serif'
    ].join(';');

    container.appendChild(panel);
    return panel;
  }

  function refresh(state) {
    const stage = document.getElementById('stage');
    if (!stage || !state) return;
    const panel = ensurePanel(stage);
    const items = buildCounsel(state);

    const rowsHtml = items.map(item => `
      <div style="margin-top:6px;padding-top:5px;border-top:1px solid rgba(148,163,184,0.16);">
        <div style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:${item.tone};text-shadow:0 1px 3px rgba(0,0,0,0.85);">
          <span>${item.icon}</span>
          <span>${item.title}</span>
        </div>
        <div style="margin-top:2px;font-size:11px;line-height:1.35;color:rgba(248,250,252,0.92);text-shadow:0 1px 3px rgba(0,0,0,0.85);">
          ${item.detail}
        </div>
      </div>
    `).join('');

    const stLive = global.__UTOPIA_STATE__ || state || {};
    const cfgLive = global.__UTOPIA_SETTINGS__ || {};
    const defCnt = (stLive.buildings || []).filter(b => b && b.type === 'defense').length;
    const defJobs = defCnt * (Number(cfgLive.jobs?.defense) || 20);
    const defProdUseMo = defCnt * Math.abs(Number(cfgLive.products?.defense ?? -5));
    const defStats = stLive._defenseStats || { shots: 0, ammoSpent: 0, kills: 0, bounty: 0, raidLosses: 0, raidLossCost: 0 };
    const shotCostCfg = global.__UTOPIA_GET_SHOT_COST__
      ? global.__UTOPIA_GET_SHOT_COST__()
      : Math.max(0, Number(cfgLive.ballisticCostPerShot ?? 10));
    const raidLosses = Number(defStats.raidLosses) || 0;
    const raidLossCost = Number(defStats.raidLossCost) || 0;
    const defNet = (Number(defStats.bounty) || 0) - (Number(defStats.ammoSpent) || 0) - raidLossCost;
    const raidHtml = `
      <div style="margin-top:9px;padding-top:8px;border-top:1px solid rgba(125,211,252,0.28);">
        <div style="font-weight:700;font-size:11px;color:#38bdf8;margin-bottom:4px;text-shadow:0 1px 3px rgba(0,0,0,0.85);">🛡️ Defense Department</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;background:rgba(15,23,42,0.4);padding:5px 7px;border-radius:6px;margin-bottom:5px;font-size:10px;color:#cbd5e1;">
          <div>Stations: <strong style="color:#f8fafc;">${defCnt}</strong> (${defJobs} jobs)</div>
          <div>Prod Use: <strong style="color:#fca5a5;">-${defProdUseMo}/mo</strong></div>
          <div>Cost / Shot: <strong style="color:#fde047;">$${shotCostCfg.toLocaleString()}</strong></div>
          <div>Missiles Fired: <strong style="color:#f8fafc;">${(defStats.shots || 0).toLocaleString()}</strong></div>
          <div>Ammo Spent: <strong style="color:#fca5a5;">-$${(defStats.ammoSpent || 0).toLocaleString()}</strong></div>
          <div>Downed / Bounty: <strong style="color:#86efac;">${defStats.kills || 0} (+$${(defStats.bounty || 0).toLocaleString()})</strong></div>
          <div>Raid Losses: <strong style="color:#fca5a5;">${raidLosses.toLocaleString()} item${raidLosses === 1 ? '' : 's'}</strong></div>
          <div>Raid Damage: <strong style="color:#fca5a5;">-$${raidLossCost.toLocaleString()}</strong></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;padding:2px 2px 0;text-shadow:0 1px 3px rgba(0,0,0,0.85);">
          <span style="color:#cbd5e1;">Net Combat Balance</span>
          <span style="color:${defNet >= 0 ? '#86efac' : '#fca5a5'};">${defNet >= 0 ? '+' : '-'}$${Math.abs(defNet).toLocaleString()}</span>
        </div>
      </div>
    `;

    if (!panel.querySelector('#utopia-counsel-header')) {
      panel.innerHTML = `
        <div id="utopia-counsel-header" style="display:flex;align-items:center;justify-content:space-between;">
          <span style="font-size:11px;font-weight:800;letter-spacing:0.06em;color:#7dd3fc;text-shadow:0 1px 3px rgba(0,0,0,0.85);">🧠 ISLAND COUNSEL</span>
          <span style="font-size:10px;color:rgba(224,242,254,0.82);text-shadow:0 1px 2px rgba(0,0,0,0.85);">LIVE BRIEFING</span>
        </div>
        <div id="utopia-counsel-rows"></div>
        <div id="utopia-counsel-raid"></div>
      `;
    }
    const rowsEl = panel.querySelector('#utopia-counsel-rows');
    const raidEl = panel.querySelector('#utopia-counsel-raid');
    if (rowsEl && rowsEl.innerHTML !== rowsHtml) rowsEl.innerHTML = rowsHtml;
    if (raidEl && raidEl.innerHTML !== raidHtml) raidEl.innerHTML = raidHtml;
  }

  global.UtopiaAdvisorUI = Object.freeze({
    refresh
  });
})(window);
