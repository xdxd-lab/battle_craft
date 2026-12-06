// New matches only. Keep the canonical command indices stable while the
// toolbar and physical court use the same category/cost order. Within a
// category, price ties retain the prior presentation order.
const COURT_ORDER = [
  'zealot','zergling','firebat','ultralisk',
  'marine','hydralisk','dragoon','archon','goliath','warbringer',
  'mutalisk','wraith','scout','battlecruiser','valkyrie','scourge','corsair','guardian',
];

export const TRIO_SHOP_COLS = 5;
export const TRIO_SHOP_ROWS = 4;
export const TRIO_SHOP_COLUMN_PITCH = 3.15;
export const TRIO_SHOP_ROW_PITCH = 3.6;
const EDGE = 1.8;
export const TRIO_SHOP_HOME = Object.freeze({ x: 0, z: TRIO_SHOP_ROW_PITCH });
export const TRIO_SHOP_WIDTH = TRIO_SHOP_COLUMN_PITCH * (TRIO_SHOP_COLS - 1) + EDGE * 2;
export const TRIO_SHOP_DEPTH = TRIO_SHOP_ROW_PITCH * (TRIO_SHOP_ROWS - 1) + EDGE * 2;
export const TRIO_SHOP_PAD_RADIUS = 1.2;

export function trioShopSlots(pads) {
  const indices=new Map(pads.map(({kind},index)=>[kind,index]));
  return COURT_ORDER.map(kind=>({kind,index:indices.get(kind)}));
}

export function trioShopPositions(pads) {
  const result = [];
  trioShopSlots(pads).forEach(({index},slot) => {
    const col = slot % TRIO_SHOP_COLS, row = Math.floor(slot / TRIO_SHOP_COLS);
    result[index] = [
      TRIO_SHOP_COLUMN_PITCH * ((TRIO_SHOP_COLS - 1) / 2 - col),
      TRIO_SHOP_ROW_PITCH * ((TRIO_SHOP_ROWS - 1) / 2 - row),
    ];
  });
  return result;
}

export function trioShopDim(base, positions) {
  // Keep the edge beside the lane, and the edge nearest the cross, fixed.
  // The wider court grows away from the lane; its remote end is shortened.
  return {
    ...base,
    padRadius: TRIO_SHOP_PAD_RADIUS,
    shopWidth: TRIO_SHOP_WIDTH,
    shopDepth: TRIO_SHOP_DEPTH,
    shopTangent: base.shopTangent + (TRIO_SHOP_WIDTH - base.shopWidth) / 2,
    shopRadial: base.shopRadial + (TRIO_SHOP_DEPTH - base.shopDepth) / 2,
    shopPadPositions: positions,
    shopGridColumns: TRIO_SHOP_COLS,
    padCount: positions.length,
  };
}
