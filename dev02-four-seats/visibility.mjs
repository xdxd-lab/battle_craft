import { isHostileShop } from './shop-fog.mjs';

const shopTypes = new Set(['enter', 'leave', 'wait', 'buy']);
const publicBuyFields = ['tick', 'type', 'seat', 'team', 'label', 'kind', 'count', 'units'];

// Pass step()'s events separately from the simulation so replay state stays untouched.
export function visibleShopEvents({ seats, events }, viewerSeat) {
  if (typeof viewerSeat !== 'string' || !Object.hasOwn(seats, viewerSeat)) return [];
  const team = seats[viewerSeat]?.team;
  if (team == null) return [];

  const visible = [];
  for (const event of events) {
    if (!shopTypes.has(event.type)) continue;
    const owner = seats[event.seat];
    if (owner?.team == null) continue;
    if (!isHostileShop(owner, team)) {
      visible.push(event);
    } else if (event.type === 'buy') {
      // Older purchases can lack kind. Never pass through new private fields.
      const buy = {};
      for (const key of publicBuyFields) {
        if (Object.hasOwn(event, key)) buy[key] = event[key];
      }
      visible.push(buy);
    }
  }
  return visible;
}
