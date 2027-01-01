import fs from 'node:fs';import zlib from 'node:zlib';import v8 from 'node:v8';import{KINDS}from'../current/dev02-four-seats/roster.mjs';
const rows=[];for(const f of fs.readdirSync('fixtures').sort()){
 const s=v8.deserialize(zlib.gunzipSync(fs.readFileSync('fixtures/'+f))),byTeam={},bySeat={},byKind={};let air=0;
 for(const u of s.units){byTeam[u.team]=(byTeam[u.team]||0)+1;bySeat[u.seat]=(bySeat[u.seat]||0)+1;byKind[u.kind]=(byKind[u.kind]||0)+1;air+=!!KINDS[u.kind]?.air;}
 rows.push({fixture:f,seed:s.seed,tick:s.tick,units:s.units.length,air,ground:s.units.length-air,teams:byTeam,seats:bySeat,kinds:byKind,possibleDirectedOpposingPairs:2*(byTeam.A||0)*(byTeam.B||0),note:'roster pairs not actual checks; no timings'});
}fs.writeFileSync('phase4/receipts/fixture-composition.json',JSON.stringify(rows)+'\n');
