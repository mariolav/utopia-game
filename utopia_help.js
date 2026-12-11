(function (global) {
  'use strict';

  function buildHtml(ctx) {
    const settings = (ctx && ctx.settings) || global.__UTOPIA_SETTINGS__ || {};
    const SPECS = (ctx && ctx.SPECS) || {};
    const JOB_COUNTS = (ctx && ctx.JOB_COUNTS) || {};
    const getInflatedCost = (ctx && ctx.getInflatedCost) || (k => (SPECS[k] && SPECS[k].cost) || 0);
    const getInflatedShotCost = (ctx && ctx.getInflatedShotCost) || (() => Number(settings.ballisticCostPerShot ?? 10));
    const getInflationMult = (ctx && ctx.getInflationMult) || (() => 1.0);

    const ret = settings.returns || {};
    const inflMult = getInflationMult();
    const annInfl = Math.max(0, Number(settings.annualInflationPct ?? 8));
    const popUnitHelp = Math.max(50, Number(settings.popPerTown) || 500);
    const shotCostHelp = getInflatedShotCost();
    const interceptHelp = Math.min(100, Math.max(5, Number(settings.defenseInterceptPct ?? 75)));
    const wageRateHelp = Math.max(0, Number(settings.wagesPer100Employed ?? 12));
    const unempRateHelp = Math.max(0, Number(settings.unemploymentBenefitPer100 ?? 15));
    const pwrReactorHelp = Math.max(100, Number(settings.powerPerReactor ?? 1000));
    const basePwrHelp = Math.max(0, Number(settings.basePower ?? 150));
    const wtrPlantHelp = Math.max(100, Number(settings.waterPerPlant ?? 1000));
    const baseWtrHelp = Math.max(0, Number(settings.baseWater ?? 150));

    const rows = [
      { key: 'house',       name: '🏘️ House',          effect: `+${popUnitHelp.toLocaleString()} Housing • Uses 25 MW Power & 25 Water` },
      { key: 'subdivision', name: '🏙️ Town',           effect: `+${popUnitHelp.toLocaleString()} Housing • House+School+Hosp+Police • Uses 120 MW & 120 Water • +3% Smog` },
      { key: 'crop',        name: '🌾 Crops',          effect: 'Flat Food qty (×2 fertile) • Inflated Rain Gold • -2% Smog • Storm vulnerable' },
      { key: 'cow',         name: '🐄 Cows',           effect: 'Livestock Food/mo (×2 in fertile patch)' },
      { key: 'factory',     name: '🏭 Factory',        effect: '+60 Products/mo & Gold • Needs 100 MW Power & 80 Water to run • +12% Smog' },
      { key: 'park',        name: '🌳 Park',           effect: 'Boosts Mood • Clears -8% Smog • Tornado resilient' },
      { key: 'school',      name: '🏫 School',         effect: 'Education & Mood • Uses 25 MW Power & 20 Water' },
      { key: 'hospital',    name: '🏥 Hospital',       effect: 'Healthcare & faster growth • Uses 40 MW Power & 40 Water' },
      { key: 'police',      name: '🚓 Police Station', effect: 'Civil order • Uses 30 MW Power & 20 Water' },
      { key: 'resort',      name: '🏖️ Island Resort',  effect: 'Luxury tourism • +10 Mood • High Gold/mo • Uses 60 Water' },
      { key: 'trawler',     name: '<svg width="18" height="14" viewBox="-14 -13 29 23" style="vertical-align:middle;margin-right:4px;" aria-hidden="true"><path d="M-2 -1 V-12 M-2 -10 L-12 -5 L-11 4" stroke="#cbd5e1" stroke-width="1.5" fill="none"/><rect x="-5" y="-6" width="3" height="6" fill="#f59e0b"/><rect x="-5" y="-6" width="3" height="1.8" fill="#1e293b"/><rect x="0" y="-6.5" width="7.5" height="7" fill="#f8fafc" stroke="#334155" stroke-width="1"/><rect x="3.2" y="-5" width="3.2" height="2.5" fill="#0ea5e9"/><polygon points="-12,0.5 13,-0.5 10,7.2 -10.5,7.2" fill="#b91c1c" stroke="#0f172a" stroke-width="1.1"/><polygon points="-12,0.5 13,-0.5 12,2.6 -11.4,2.6" fill="#1e293b"/></svg>Trawler', effect: 'Sea • Hauls flat Food qty + inflated Gold from fish • Hides in bay near pirates' },
      { key: 'ptboat',      name: '<svg width="20" height="14" viewBox="-16 -12 34 21" style="vertical-align:middle;margin-right:4px;" aria-hidden="true"><path d="M-1 -4 L-2.5 -11.5 M-4.5 -9.5 L0 -9.5" stroke="#cbd5e1" stroke-width="1.3" fill="none"/><rect x="-11.5" y="-3.5" width="4" height="3" fill="#334155"/><path d="M-10.5 -2.5 L-15 -4.5 M8 -1.2 L13.5 -3.2" stroke="#cbd5e1" stroke-width="1.2" fill="none"/><polygon points="-6,0 -4.5,-5.5 3.5,-5.5 6.5,0" fill="#64748b" stroke="#1e293b" stroke-width="1"/><rect x="1.5" y="-4.2" width="3.2" height="2" fill="#0f172a"/><polygon points="-14.5,0 16.5,-1 12.5,5.8 -13.5,5.8" fill="#475569" stroke="#0f172a" stroke-width="1.1"/><polygon points="-14,3.2 14.2,2.8 12.5,5.8 -13.5,5.8" fill="#1e293b"/><rect x="-7.5" y="0.2" width="7" height="1.9" fill="#94a3b8" stroke="#0f172a" stroke-width="0.7"/><rect x="1.5" y="0.2" width="6" height="1.9" fill="#94a3b8" stroke="#0f172a" stroke-width="0.7"/></svg>PT Boat', effect: 'Sea • Escorts assigned Trawler & sprints to intercept pirates for bounty' },
      { key: 'waterplant',  name: '💧 Water Plant',    effect: `Land • Supplies +${wtrPlantHelp.toLocaleString()} Water • Uses 40 MW Power` },
      { key: 'reactor',     name: '☢️ Reactor',        effect: `Land • Generates +${pwrReactorHelp.toLocaleString()} MW clean Power (0% Smog)` },
      { key: 'defense',     name: '🛡️ Defense',        effect: `Land • Needs 60 MW Power (green light = online) • $${shotCostHelp.toLocaleString()}/shot, ${interceptHelp}% hit, +$75 bounty` },
      { key: 'demolish',    name: '🧨 Demolish',       effect: 'Removes any building or boat and refunds 50% of its purchase cost' }
    ];

    const tableRows = rows.map(r => {
      const costVal = (SPECS[r.key] && typeof SPECS[r.key].cost === 'number') ? `$${getInflatedCost(r.key).toLocaleString()}` : '—';
      const retVal = (typeof ret[r.key] === 'number' && ret[r.key] > 0) ? `+$${ret[r.key].toLocaleString()}` : '—';
      const jobsVal = JOB_COUNTS[r.key] ? JOB_COUNTS[r.key].toLocaleString() : '—';
      return `<tr>
        <td><strong>${r.name}</strong></td>
        <td>${costVal}</td>
        <td>${retVal}</td>
        <td>${jobsVal}</td>
        <td>${r.effect}</td>
      </tr>`;
    }).join('');

    return `
      <div class="help-section">
        <h3>Buildings, Fleet &amp; Live Costs (Inflation: ${inflMult.toFixed(2)}×)</h3>
        <table class="help-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Live Cost</th>
              <th>Base Return / Mo</th>
              <th>Jobs</th>
              <th>Contribution &amp; Utility Needs</th>
            </tr>
          </thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>

      <div class="help-section">
        <h3>Inflation, Defense, Utilities &amp; Island Systems</h3>
        <div class="help-grid">
          <div class="help-card">
            <strong>📈 Inflation Index (${inflMult.toFixed(2)}× • ${annInfl}%/yr)</strong><br>
            • Starts at <strong>1.00×</strong> on Island Reset and compounds each month based on <strong>Annual Inflation (%)</strong> in Settings.<br>
            • Scales all <strong>building/boat costs</strong>, <strong>missile costs</strong>, <strong>air-raid bombing losses</strong>, <strong>wages &amp; benefits</strong>, and <strong>crop/fishing gold</strong>.<br>
            • Physical quantities (<strong>Food</strong> &amp; <strong>Products</strong>) stay flat and are never inflated.
          </div>
          <div class="help-card">
            <strong>🛡️ Wealth-Scaled Air Raids &amp; Defense</strong><br>
            • Raids roll <strong>once per month</strong> only after your island reaches <strong>$3,000+ total wealth</strong> (Gold + infrastructure) and has destroyable buildings—scaling up as you grow richer.<br>
            • <strong>Defense</strong> turrets need <strong>60 MW</strong> power (glowing green light = online). Missiles cost <strong>$${shotCostHelp.toLocaleString()}/shot</strong> (${interceptHelp}% hit, +$75 bounty).<br>
            • Bombed buildings are destroyed <strong>and</strong> deduct their <strong>current inflated cost</strong> from Gold. Live combat stats appear in both <strong>Island Counsel</strong> and <strong>Report</strong>.
          </div>
          <div class="help-card">
            <strong>☢️ Nuclear Reactor &amp; Power Grid</strong><br>
            • Island starts with <strong>${basePwrHelp.toLocaleString()} MW</strong> base power; each <strong>Reactor</strong> adds <strong>+${pwrReactorHelp.toLocaleString()} MW</strong> clean power.<br>
            • <strong>Priority:</strong> Civic buildings &amp; Water Plants draw power first, then <strong>Defense</strong> (60 MW), then <strong>Factories</strong> (100 MW).<br>
            • <strong>Power Deficit:</strong> Unpowered Factories &amp; Defense turrets shut down, and Mood drops <strong>-8% to -20%/mo</strong>.
          </div>
          <div class="help-card">
            <strong>💧 Water Plant &amp; Water Supply</strong><br>
            • Island starts with <strong>${baseWtrHelp.toLocaleString()}</strong> base water; each <strong>Water Plant</strong> adds <strong>+${wtrPlantHelp.toLocaleString()}</strong> water (uses <strong>40 MW</strong> power).<br>
            • Houses (25), Towns (120), Civic buildings, Resorts (60), and <strong>Factories (80)</strong> all draw water.<br>
            • <strong>Water Shortage:</strong> Factories halt, population growth pauses, and Mood drops <strong>-8% to -20%/mo</strong>.
          </div>
          <div class="help-card">
            <strong>🏭 Factories, Products &amp; Smog</strong><br>
            • Factories require <strong>both Power and Water</strong> to produce <strong>60 Products/mo</strong> and industrial Gold (+12% Smog).<br>
            • Citizens consume <strong>4 Products per 100 pop/mo</strong>; surplus exports automatically at <strong>$2/unit</strong>.<br>
            • Offset Smog with Parks (<strong>-8%</strong>), Crops (<strong>-2%</strong>), and Rain (<strong>-10%</strong>). At 50%+ Smog, Mood drops monthly.
          </div>
          <div class="help-card">
            <strong>💼 Payroll, Food, Fleet &amp; Controls</strong><br>
            • 60% of population is working-age. Base wages (<strong>$${wageRateHelp}/100</strong>) and unemployment benefits (<strong>$${unempRateHelp}/100</strong>) scale with Inflation; civic upkeep is <strong>$60/1,000 pop/mo</strong>.<br>
            • <strong>PT Boats</strong> escort Trawlers &amp; intercept pirates; <strong>Trawlers</strong> shelter in bays near pirates.<br>
            • Drag buildings to move; click a boat for a waypoint; press <strong>P</strong> to Pause or <strong>H</strong> for Help.
          </div>
        </div>
      </div>
    `;
  }

  global.UtopiaHelp = Object.freeze({
    buildHtml
  });
})(window);
