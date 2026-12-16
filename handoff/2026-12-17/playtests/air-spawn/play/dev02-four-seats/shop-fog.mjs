// A local visual veil, not a simulation or multiplayer visibility rule.
export function shopFogTeam(seats, own, view) {
  if (own) return seats.find(s=>s.id===own)?.team ?? null;
  if (view?.kind==='team') return view.id;
  if (view?.kind==='seat') return seats.find(s=>s.id===view.id)?.team ?? null;
  return null;
}
export const isHostileShop=(seat, team)=>team!=null && seat.team!==team;
