import fs from 'node:fs';import * as A from '../current/dev02-four-seats/sim.mjs';import {createHash}from'node:crypto';
const data=JSON.parse(fs.readFileSync(0,'utf8')),s=JSON.parse(data.raw);
const hex=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const initial=hex(s),events=A.step(s,data.commands);process.stdout.write(JSON.stringify({node:process.version,initial,state:s,events,stateSHA:hex(s),eventsSHA:hex(events)}));
