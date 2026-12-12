(function (global) {
  'use strict';

  function injectHelpStyles() {
    if (document.getElementById('utopia-help-v2-css')) return;
    const st = document.createElement('style');
    st.id = 'utopia-help-v2-css';
    st.textContent = `
      #utopia-help-overlay {
        padding: 0 !important;
        background: #071625 !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      #utopia-help-modal {
        width: 100vw !important;
        height: 100vh !important;
        max-height: 100vh !important;
        border-radius: 0 !important;
        border: none !important;
        background: #071625 !important;
        box-shadow: none !important;
        text-shadow: none !important;
      }
      #utopia-help-header {
        background: #0f243a !important;
        border-bottom: 2px solid #1e3f66 !important;
        padding: 12px 20px !important;
      }
      #utopia-help-header h2 {
        color: #7dd3fc !important;
        font-size: 17px !important;
      }
      #utopia-help-body {
        padding: 18px 22px 32px !important;
        background: #071625 !important;
      }
      .hv2-card {
        background: #0d2136;
        border: 1px solid #1e3f66;
        border-radius: 10px;
        padding: 14px 16px;
        margin-bottom: 16px;
      }
      .hv2-card-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 10px;
        padding-bottom: 8px;
        border-bottom: 1px solid #1e3f66;
      }
      .hv2-card-head h3 {
        margin: 0 !important;
        border: none !important;
        padding: 0 !important;
        font-size: 13px !important;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #fde047 !important;
      }
      .hv2-ins-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
      }
      .hv2-ins-off {
        background: rgba(127, 29, 29, 0.45);
        border: 1px solid #ef4444;
        color: #fca5a5;
      }
      .hv2-ins-wait {
        background: rgba(120, 53, 15, 0.45);
        border: 1px solid #f59e0b;
        color: #fde047;
      }
      .hv2-ins-on {
        background: rgba(20, 83, 45, 0.45);
        border: 1px solid #22c55e;
        color: #86efac;
      }
      .hv2-table-wrap { overflow-x: auto; }
      .hv2-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12.5px;
      }
      .hv2-table th {
        text-align: left;
        font-size: 10.5px;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #93c5fd;
        padding: 7px 8px;
        border-bottom: 1px solid #1e3f66;
        background: rgba(15, 36, 58, 0.65);
        white-space: nowrap;
      }
      .hv2-table td {
        padding: 6px 8px;
        border-bottom: 1px solid rgba(30, 63, 102, 0.45);
        vertical-align: middle;
      }
      .hv2-table tbody tr:hover {
        background: rgba(56, 189, 248, 0.08);
      }
      .hv2-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
        gap: 14px;
      }
      .hv2-info-card {
        background: #0d2136;
        border: 1px solid #1e3f66;
        border-left: 3px solid #38bdf8;
        border-radius: 10px;
        padding: 13px 15px;
        font-size: 12.5px;
        line-height: 1.5;
        color: #e2e8f0;
      }
      .hv2-info-card strong { color: #ffffff; }
      .hv2-info-card .hv2-title {
        display: block;
        font-size: 13px;
        font-weight: 800;
        color: #7dd3fc;
        margin-bottom: 6px;
      }
    `;
    document.head.appendChild(st);
  }

  function buildHtml(ctx) {
    injectHelpStyles();

    const state = global.__UTOPIA_STATE__ || {};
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
    const insRateHelp = (global.__UTOPIA_API__ && global.__UTOPIA_API__.getEffectiveInsuranceRatePct) ? global.__UTOPIA_API__.getEffectiveInsuranceRatePct() : Math.max(0.1, Number(settings.insuranceRatePct ?? 0.5));
    const insIntHelp = Math.max(0, Number(settings.insuranceLoanInterestPct ?? 1));
    const toolTimeoutHelp = Math.max(1, Number(settings.toolTimeoutSec ?? 5));

    const insOn = Boolean(state.insuranceEnabled);
    const waitM = Math.max(0, Number(state.insuranceWaitMonths) || 0);

    let insBadgeClass = 'hv2-ins-off';
    let insBadgeText = `🛡️ NOT INSURED — Rate: ${insRateHelp}%/mo (Enable via top bar or Settings)`;
    let insCellColor = '#fca5a5';
    let insCellTag = 'Not Insured';
    if (insOn && waitM > 0) {
      insBadgeClass = 'hv2-ins-wait';
      insBadgeText = `🛡️ INSURED (Waiting Period: ${waitM}m left) — Paying ${insRateHelp}%/mo`;
      insCellColor = '#fde047';
      insCellTag = `Wait ${waitM}m`;
    } else if (insOn) {
      insBadgeClass = 'hv2-ins-on';
      insBadgeText = `🛡️ INSURED & ACTIVE — Auto-replacement covered (${insRateHelp}%/mo)`;
      insCellColor = '#86efac';
      insCellTag = 'Insured';
    }

    const rows = [
      { key: 'house',       name: '🏘️ House',          effect: `+${popUnitHelp.toLocaleString()} Housing • Uses 25 MW Power & 25 Water` },
      { key: 'subdivision', name: '🏙️ Town',           effect: `+${popUnitHelp.toLocaleString()} Housing • House+School+Hosp+Police • Uses 120 MW & 120 Water • +3% Smog` },
      { key: 'crop',        name: '🌾 Crops',          effect: 'Flat Food qty (×2 fertile) • Inflated Rain Gold • -2% Smog • Storm vulnerable' },
      { key: 'cow',         name: '🐄 Cows',           effect: 'Livestock Food/mo (×2 in fertile patch)' },
      { key: 'factory',     name: '🏭 Factory',        effect: '+60 Products/mo & Gold • Needs 100 MW Power & 80 Water to run • +12% Smog' },
      { key: 'park',        name: '🌳 Park',           effect: 'Boosts Mood • Clears -8% Smog • Tornado resilient (5 free natural parks on reset)' },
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
      const hasCost = SPECS[r.key] && typeof SPECS[r.key].cost === 'number';
      const liveCost = hasCost ? getInflatedCost(r.key) : 0;
      const costVal = hasCost ? `$${liveCost.toLocaleString()}` : '—';
      const insCost = hasCost ? Math.round(liveCost * (insRateHelp / 100)) : null;
      const insCell = hasCost
        ? `<span style="color:${insCellColor};font-weight:700;">$${insCost.toLocaleString()}/mo</span> <span style="font-size:10px;color:${insCellColor};opacity:0.9;">(${insCellTag})</span>`
        : '—';
      const retVal = (typeof ret[r.key] === 'number' && ret[r.key] > 0) ? `+$${ret[r.key].toLocaleString()}` : '—';
      const jobsVal = JOB_COUNTS[r.key] ? JOB_COUNTS[r.key].toLocaleString() : '—';
      return `<tr>
        <td style="white-space:nowrap;"><strong>${r.name}</strong></td>
        <td style="color:#fde68a;font-weight:700;white-space:nowrap;">${costVal}</td>
        <td style="white-space:nowrap;">${insCell}</td>
        <td style="color:#86efac;font-weight:700;white-space:nowrap;">${retVal}</td>
        <td style="color:#7dd3fc;font-weight:700;white-space:nowrap;">${jobsVal}</td>
        <td style="color:#cbd5e1;">${r.effect}</td>
      </tr>`;
    }).join('');

    return `
      <div class="hv2-card">
        <div class="hv2-card-head">
          <h3>🏗️ Buildings, Fleet, Live Costs &amp; Insurance (Inflation: ${inflMult.toFixed(2)}×)</h3>
          <span class="hv2-ins-badge ${insBadgeClass}">${insBadgeText}</span>
        </div>
        <div class="hv2-table-wrap">
          <table class="hv2-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Live Cost</th>
                <th>Ins / Mo (${insRateHelp}%)</th>
                <th>Base Return / Mo</th>
                <th>Jobs</th>
                <th>Contribution &amp; Utility Needs</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
      </div>

      <div class="hv2-grid">
        <div class="hv2-info-card" style="border-left-color:#4ade80;">
          <span class="hv2-title">🛡️ Island Insurance Fund (${insRateHelp}%/mo • 2-Mo Wait)</span>
          • Toggle via the top-center pill or <strong>Settings</strong>; once changed, it <strong>locks until next month</strong>.<br>
          • Monthly premiums scale with <strong>Inflation</strong> and a <strong>dynamic risk rate</strong> (base rate + claims surcharge + disaster risk − Defense/PT Boat safety discounts), paid into the separate <strong>Insurance Fund</strong>.<br>
          • Fund balances earn monthly interest at your <strong>Annual Inflation (${annInfl}%)</strong> rate so reserves track rising rebuild costs.<br>
          • After a <strong>2-month waiting period</strong>, destroyed items auto-replace on month rollover—borrowing shortfalls from Gold at <strong>${insIntHelp}%/mo</strong> interest repaid from future premiums.
        </div>

        <div class="hv2-info-card" style="border-left-color:#fbbf24;">
          <span class="hv2-title">📈 Inflation Index (${inflMult.toFixed(2)}× • ${annInfl}%/yr)</span>
          • Starts at <strong>1.00×</strong> on Island Reset and compounds monthly based on <strong>Annual Inflation (%)</strong>.<br>
          • Scales all <strong>build costs</strong>, <strong>missile ammo</strong>, <strong>cleanup fees</strong>, <strong>wages &amp; benefits</strong>, and <strong>crop/fishing gold</strong>.<br>
          • Physical quantities (<strong>Food</strong> &amp; <strong>Products</strong>) stay flat and are never inflated.
        </div>

        <div class="hv2-info-card" style="border-left-color:#fb7185;">
          <span class="hv2-title">✈️ Air Raids, Disasters &amp; Defense</span>
          • Air raids roll monthly once island wealth reaches <strong>$3,000+</strong>; Tornadoes spawn only from active on-screen dark storms.<br>
          • <strong>Defense</strong> turrets need <strong>60 MW</strong> power (green light = online). Missiles cost <strong>$${shotCostHelp.toLocaleString()}/shot</strong> (${interceptHelp}% hit, +$75 bounty).<br>
          • Destroyed items deduct a <strong>25% cleanup fee</strong> and hit Mood (-5% air raid / -4% tornado / -2% storm).
        </div>

        <div class="hv2-info-card" style="border-left-color:#38bdf8;">
          <span class="hv2-title">⚡ Power Grid &amp; 💧 Water Supply</span>
          • Starts with <strong>${basePwrHelp.toLocaleString()} MW</strong> Power &amp; <strong>${baseWtrHelp.toLocaleString()}</strong> Water. Reactors add <strong>+${pwrReactorHelp.toLocaleString()} MW</strong>; Water Plants add <strong>+${wtrPlantHelp.toLocaleString()}</strong> (40 MW).<br>
          • <strong>Priority:</strong> Civic &amp; Water Plants draw power first, then Defense (60 MW), then Factories (100 MW).<br>
          • Deficits halt unpowered Factories/Defenses, pause population growth, and drop Mood <strong>-8% to -20%/mo</strong>.
        </div>

        <div class="hv2-info-card" style="border-left-color:#a78bfa;">
          <span class="hv2-title">🏭 Factories, Products, Smog &amp; Payroll</span>
          • Factories need <strong>Power + Water</strong> to make <strong>60 Products/mo</strong> (+12% Smog). Surplus exports at <strong>$2/unit</strong>.<br>
          • Offset Smog with Parks (<strong>-8%</strong>), Crops (<strong>-2%</strong>), and Rain (<strong>-10%</strong>).<br>
          • 60% of pop is working-age. Base wages (<strong>$${wageRateHelp}/100</strong>) &amp; unemployment benefits (<strong>$${unempRateHelp}/100</strong>) scale with Inflation.
        </div>

        <div class="hv2-info-card" style="border-left-color:#f472b6;">
          <span class="hv2-title">📰 Ticker, SQLite Saves &amp; Controls</span>
          • <strong>Bottom Ticker:</strong> Shows disaster summaries plus live Power, Water, Housing, Unemployment, and Smog alerts.<br>
          • <strong>SQLite Saves:</strong> Save named versions with live map screenshots and load them from any PC or phone.<br>
          • <strong>Controls:</strong> Top-left <strong>Briefing</strong> &amp; top-right <strong>Report</strong> pills; tools auto-reset in <strong>${toolTimeoutHelp}s</strong>; press <strong>P</strong> to Pause, <strong>H</strong> for Help, <strong>Esc</strong> to cancel.
        </div>
      </div>
    `;
  }

  global.UtopiaHelp = Object.freeze({
    buildHtml
  });
})(window);
