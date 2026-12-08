// Presentation only. A batch is announced after the simulation emits its
// committed purchase event, never on click, selection, or an attempted buy.
const HOLD_MS = 1600, PULSE_GAP_MS = 650;
const CSS = `
#v18-field-dock > #reinforcement-status {
 position:absolute;bottom:calc(100% + 38px);left:50%;transform:translateX(-50%);z-index:2;
 pointer-events:none;width:max-content;max-width:100%;box-sizing:border-box;padding:4px 10px 4px 9px;
 display:flex;align-items:center;gap:6px;border:1px solid #65a5b5;border-radius:4px;
 background:linear-gradient(110deg,#162d39,#101823 62%);color:#e4f7fa;
 box-shadow:inset 0 1px #9ce6ef66;font:650 12px/1.4 system-ui;
}
#reinforcement-status > strong {color:#ffe3a6;white-space:nowrap}
#reinforcement-status > span:first-child {
 width:8px;height:8px;flex:none;border:1px solid #a6f3fd;transform:rotate(45deg);
 background:#79ced9;box-shadow:0 0 6px #6be9e988;
}
#v18-field-dock > #shop button[data-reinforcement-pulse] {position:relative}
#v18-field-dock > #shop button[data-reinforcement-pulse]::after {
 content:'';position:absolute;inset:1px;pointer-events:none;border-radius:inherit;
 border:1px solid #d5faff;
 background:linear-gradient(112deg,transparent 34%,#64e7fa35 45%,#ffe2a267 50%,#64e7fa35 55%,transparent 66%) 130% center/250% 100%;
 animation:bc-reinforcement-scan 540ms ease-out forwards;
}
@keyframes bc-reinforcement-scan {
 from {opacity:.82;background-position:130% center}
 30% {opacity:.75}
 to {opacity:0;background-position:-30% center}
}
@media(prefers-reduced-motion:reduce) {
 #v18-field-dock > #shop button[data-reinforcement-pulse]::after {
   animation:none;background:none;border-color:#ffe3a6;
 }
}
@media(forced-colors:active) {
 #v18-field-dock > #reinforcement-status {border-color:CanvasText;color:CanvasText;background:Canvas}
 #reinforcement-status > strong {color:CanvasText}
 #v18-field-dock > #shop button[data-reinforcement-pulse]::after {border-color:Highlight}
}
`;

export function createReinforcementUi({
  dock, shop, pads, unitName, deploymentUnit, doc = document,
  now = () => performance.now(), later = setTimeout, cancel = clearTimeout,
}) {
  const style = doc.createElement('style'); style.textContent = CSS; doc.head.append(style);
  const status = doc.createElement('div'), glyph = doc.createElement('span');
  const title = doc.createElement('strong'), detail = doc.createElement('span');
  status.id = 'reinforcement-status'; status.hidden = true;
  // The already-existing match log/status announces this same buy to AT.
  status.setAttribute('aria-hidden', 'true');
  title.textContent = '援軍已部署';
  status.append(glyph, title, detail); dock.append(status);
  const indices = new Map(pads.map((p, i) => [p.kind, i]));
  let hideTimer, pulseTimer, button, lastAt = -Infinity, lastPulse = -Infinity, kind, count = 0;
  const dropPulse = () => { if (button) delete button.dataset.reinforcementPulse; button = null; };
  function reset() {
    cancel(hideTimer); cancel(pulseTimer); dropPulse();
    status.hidden = true; detail.textContent = '';
    lastAt = lastPulse = -Infinity; kind = null; count = 0;
  }
  function event(e, {seat, mode, hidden}) {
    if (hidden || mode !== 'play' || !seat || e.type !== 'buy' || e.seat !== seat ||
        !indices.has(e.kind) || !Number.isInteger(e.count) || e.count < 1 || e.units?.length !== e.count) return false;
    const at = now();
    count = e.kind === kind && at - lastAt < PULSE_GAP_MS ? count + e.count : e.count;
    if (kind !== e.kind) dropPulse();
    kind = e.kind; lastAt = at;
    detail.textContent = `${unitName(kind)} × ${count} ${deploymentUnit(kind)}`;
    status.hidden = false;
    if (at - lastPulse >= PULSE_GAP_MS) {
      cancel(pulseTimer); dropPulse();
      button = shop.querySelector(`button[data-pad="${indices.get(kind)}"]`);
      if (button) { button.dataset.reinforcementPulse = ''; pulseTimer = later(dropPulse, 560); }
      lastPulse = at;
    }
    cancel(hideTimer);
    hideTimer = later(() => { status.hidden = true; kind = null; count = 0; }, HOLD_MS);
    return true;
  }
  return {event, reset};
}
