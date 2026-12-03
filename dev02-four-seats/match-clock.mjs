// Wall time is sampled separately from visual dt. Debt is in simulation ticks.
export function createMatchClock({hz, maxSteps = 12, budgetMs = 10}) {
  let previous = null, debt = 0;
  return {
    sample(now, rate) {
      if (previous !== null && now >= previous) debt += (now - previous) * hz * rate / 1000;
      previous = now;
    },
    rebase(now = null) { previous = now; },
    reset(now = null) { previous = now; debt = 0; },
    get debtTicks() { return debt; },
    drain({step, playing, now = () => performance.now()}) {
      const deadline = now() + budgetMs;
      let count = 0;
      while (debt >= 1 - 1e-8 && playing() && count < maxSteps && (count === 0 || now() < deadline)) {
        debt = Math.max(0, debt - 1);
        step();
        count++;
      }
      return count;
    },
  };
}
