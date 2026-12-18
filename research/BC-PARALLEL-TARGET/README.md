# Reproduce the parallel targeting experiment

Node.js 20.18.0. No audio, rendering or online peers in the Node test. Start from pinned sources, not the moving tip of main. Do not apply these patches to the official checkout.

```sh
# Start in the BattleCraft repository root.
mkdir -p /tmp/target-patches
git worktree add --detach /tmp/target-base61 ff3510ecf39b7193339ff33a14c003e69cce34c1
git worktree add --detach /tmp/target-base64 8b370380cf5c717a9432372b63cb298ee0227f3c
git worktree add --detach /tmp/target-patches/cand61 ff3510ecf39b7193339ff33a14c003e69cce34c1
git worktree add --detach /tmp/target-patches/cand64 8b370380cf5c717a9432372b63cb298ee0227f3c

data="$(pwd)/research/BC-PARALLEL-TARGET"
(cd "$data" && sha256sum -c patch-checksums.sha256)
git -C /tmp/target-patches/cand61 apply "$data/v6-61-target-workers.patch"
git -C /tmp/target-patches/cand64 apply "$data/v6-64-target-workers.patch"
export BC_BASE61=/tmp/target-base61 BC_BASE64=/tmp/target-base64
work=$(mktemp -d)
cp "$data"/{compare.mjs,pool-adapter.mjs,plot.py,summarize.py,qa-worker-failures.mjs} "$work"
gzip -dc "$data/fixtures.json.gz" >"$work/fixtures.json"
cd "$work"
for v in 64 61; do
 node compare.mjs parity "$v" /tmp/target-patches | tee "parity$v.log"
 node compare.mjs timing "$v" /tmp/target-patches | tee "timing$v.log"
done
VARIANTS=base,packed,worker4 SCENES=stress600,stress900 node compare.mjs paced 64 /tmp/target-patches | tee paced64.log
VARIANTS=base,packed,worker4 SCENES=stress600 node compare.mjs paced 61 /tmp/target-patches | tee paced61.log
node qa-worker-failures.mjs "$BC_BASE64" /tmp/target-patches/cand64
python summarize.py
python plot.py
```

Raw logs and exact wall-clock callback rows are also preserved in `raw-results.zip`. Timings are environment-specific; exact state and ordered event comparisons are asserted, not inferred from matching performance numbers. Rates and frame schedules are synthetic, not device refresh measurements.
