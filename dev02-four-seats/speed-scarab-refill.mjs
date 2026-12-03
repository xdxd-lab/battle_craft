// 2009 SPEED CHK TRIG #4 (All Players, Always, Preserved) adds up to 10
// Scarabs to each of the current player's Warbringers anywhere on the map.
// TRIG #35 buys the ordinary Create Unit wave later in the same pass (empty).
export const SPEED_SCARAB_REFILL_FROM = 33;

export function speedScarabRefillFrame(frame) {
  if (frame < 2) return false;
  // Four active seats, Fastest, in the original map instrumented in OpenBW.
  // The recurring 1,500 ms owner Waits give two passes per 36 source frames.
  // The 10 ms Wait and shared scheduler shift the phase; from frame 255
  // the observed pattern repeats every 536 source frames. We reproduce this
  // normal-match clock, not the general SCX Wait scheduler or its post-fall timing.
  if (frame < 255) return (frame - 2) % 36 === 0 || (frame - 33) % 36 === 0;
  const phase = (frame - 255) % 536;
  return (phase < 288 && (phase % 36 === 0 || phase % 36 === 31)) ||
    (phase >= 314 && ((phase - 314) % 36 === 0 || (phase - 314) % 36 === 5));
}

export function refillSpeedScarabs(state, existingSerial, capacity) {
  for (const u of state.units) {
    if (u.id <= existingSerial && u.kind === 'warbringer' && u.hp > 0 && state.seats[u.seat]?.alive && u.scarabs < capacity)
      u.scarabs = capacity;
  }
}
