// In-memory instrumentation only. Fail closed when a source anchor drifts.
export async function load(url, context, next) {
  const mod = await next(url, context);
  if (!url.endsWith('/dev02-four-seats/combat.mjs')) return mod;
  let source = mod.source.toString();
  function patch(anchor, replacement) {
    if (source.split(anchor).length !== 2) throw Error(anchor);
    source = source.replace(anchor, () => replacement);
  }
  patch('      const g=u.residualGoal;', `
      if (u.kind==='zergling')
        globalThis.clockLab.intent(u,frames,u.foe,false,false,{residual:true,mx:0,mz:0},null);
      const g=u.residualGoal;`);
  const scan = '    if (unified) {\n      ({foe, inReach:inReachByBox} =';
  patch(scan, `
    const probe = globalThis.clockLab;
    const ling = u.kind === 'zergling';
    const old = u.foe, gone = !!old && !alive.has(old);
    // At one decision only, invert the cooldown gate for the first displaced unit.
    const focus = state.seed===1009 && state.tick===275 && u.id===21;
    const skip = ling && (probe.arm==='inject' ? focus :
      !(probe.arm==='rescue' && focus) && !(probe.arm === 'repair' && gone && u.cd > 0) && (
      (probe.arm !== 'stock' && probe.arm !== 'cool' && !frames) ||
      (probe.arm !== 'stock' && probe.arm !== 'frame' && u.cd > 0)
    ));
    if (skip) {
      const prev = locked ?? alive.get(old);
      if (prev?.hp > 0 && prev.team !== u.team && canTarget(spec,KINDS[prev.kind].air)) {
        const gap = weaponGapPx(boxes.get(u.id),boxes.get(prev.id));
        if (gap <= 96) {
          foe = prev;
          inReachByBox = gap <= rangeInPixels(groundRange,reachVersion);
        }
      }
    } else ` + scan);
  patch('    return p;\n  });\n  // 第二階段', `
    if (ling) {
      const alt = skip ? scanSourceTargets(u,units,boxes,locked,alive.get(old),stepRows) : null;
      probe.intent(u,frames,old,gone,skip,p,alt,u.target ? L.corePos(u.target,dim) : null);
    }
    return p;
  });
  // 第二階段`);
  patch('    if (h.id) emit(dealt', `    if (h.kind==='zergling' && dealt)
      globalThis.clockLab.rows.get(h.from).damage += dealt.body + dealt.shield;
    if (h.id) emit(dealt`);
  patch('    const q = ground?.get(u.id);', `    const q = ground?.get(u.id);
    const row = globalThis.clockLab.rows.get(u.id);
    if (row) row.motion = q?.mode ?? 'none';`);
  return {...mod, source};
}
