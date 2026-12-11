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

    const housingCap = houses * 500 + subdivs * 1500;
    const items = [];

    if (housingCap < state.pop) {
      const short = state.pop - housingCap;
      items.push({
        icon: '🏘️',
        tone: '#fca5a5',
        title: `Housing Deficit (-${short.toLocaleString()} beds)`,
        detail: `Capacity ${housingCap.toLocaleString()} / ${state.pop.toLocaleString()}. Build a House ($300) or Subdivision ($650).`
      });
    } else if (housingCap - state.pop < 350) {
      items.push({
        icon: '🏘️',
        tone: '#fde047',
        title: `Housing Tight (${housingCap.toLocaleString()} cap)`,
        detail: `Near capacity for ${state.pop.toLocaleString()} citizens; add a House soon.`
      });
    } else {
      items.push({
        icon: '🏘️',
        tone: '#86efac',
        title: `Housing Stable (${housingCap.toLocaleString()} cap)`,
        detail: `Room for ${(housingCap - state.pop).toLocaleString()} more residents.`
      });
    }

    if (hospitals === 0) {
      items.push({
        icon: '🏥',
        tone: '#fca5a5',
        title: 'No Hospital Built',
        detail: 'Citizens lack medical care. Build a Hospital ($700) to protect mood and health.'
      });
    } else {
      items.push({
        icon: '🏥',
        tone: '#86efac',
        title: `Healthcare Active (${hospitals} Hospital${hospitals > 1 ? 's' : ''})`,
        detail: 'Island medical coverage is online and supporting population growth.'
      });
    }

    if (schools === 0) {
      items.push({
        icon: '🏫',
        tone: '#fde047',
        title: 'Education Needed',
        detail: 'Build a School ($500) to raise citizen productivity and mood.'
      });
    }

    const foodBalance = crops * 120 + trawlers * 40 - 120;
    if (state.food < 400 || foodBalance < 0) {
      items.push({
        icon: '🌾',
        tone: '#fca5a5',
        title: `Food Reserves Low (${state.food})`,
        detail: `Net ${foodBalance >= 0 ? '+' : ''}${foodBalance}/turn. Plant Crops ($150) or launch a Trawler ($200).`
      });
    } else {
      items.push({
        icon: '🌾',
        tone: '#86efac',
        title: `Food Supply Healthy (${state.food})`,
        detail: `${crops} Crop${crops !== 1 ? 's' : ''} & ${trawlers} Trawler${trawlers !== 1 ? 's' : ''} actively harvesting.`
      });
    }

    if (state.pirates && state.pirates.length > 0 && ptboats === 0) {
      items.push({
        icon: '🚢',
        tone: '#fca5a5',
        title: 'Pirates in Waters!',
        detail: 'Trawlers sheltered in safe bays. Deploy a PT Boat ($180) to clear the sea.'
      });
    } else if (police === 0 && state.pop >= 1000) {
      items.push({
        icon: '🚓',
        tone: '#fde047',
        title: 'Civil Order Unpatrolled',
        detail: 'Add a Police Station ($450) to keep crime low as the island grows.'
      });
    } else if (parks === 0 && state.mood < 85) {
      items.push({
        icon: '🌳',
        tone: '#fde047',
        title: `Public Mood ${state.mood}%`,
        detail: 'Build a Park ($750) to boost citizen morale.'
      });
    } else if (factories === 0 && state.gold < 700) {
      items.push({
        icon: '🏭',
        tone: '#fde047',
        title: 'Treasury Low',
        detail: 'Build a Factory ($800) for +$120/turn industrial tax revenue.'
      });
    }

    return items.slice(0, 4);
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
      'background:rgba(10, 26, 44, 0.34)',
      'backdrop-filter:blur(3px)',
      '-webkit-backdrop-filter:blur(3px)',
      'border:1px solid rgba(125, 211, 252, 0.22)',
      'box-shadow:0 6px 18px rgba(0, 0, 0, 0.22)',
      'color:#f8fafc',
      'pointer-events:none',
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
      <div style="margin-top:8px;padding-top:7px;border-top:1px solid rgba(148,163,184,0.16);">
        <div style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:${item.tone};text-shadow:0 1px 3px rgba(0,0,0,0.85);">
          <span>${item.icon}</span>
          <span>${item.title}</span>
        </div>
        <div style="margin-top:2px;font-size:11px;line-height:1.35;color:rgba(248,250,252,0.92);text-shadow:0 1px 3px rgba(0,0,0,0.85);">
          ${item.detail}
        </div>
      </div>
    `).join('');

    panel.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="font-size:11px;font-weight:800;letter-spacing:0.06em;color:#7dd3fc;text-shadow:0 1px 3px rgba(0,0,0,0.85);">🧠 ISLAND COUNSEL</span>
        <span style="font-size:10px;color:rgba(224,242,254,0.82);text-shadow:0 1px 2px rgba(0,0,0,0.85);">LIVE BRIEFING</span>
      </div>
      ${rowsHtml}
    `;
  }

  global.UtopiaAdvisorUI = Object.freeze({
    refresh
  });
})(window);