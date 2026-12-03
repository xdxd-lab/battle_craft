import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const source=read('./main.js');
const consts=source.slice(source.indexOf('const absoluteSpeed ='),source.indexOf('const matchClock ='));
const label=source.match(/const label = `\$\{SPEEDS\[speed\].+?\x60;/)[0];
const advance=source.slice(source.indexOf('function advance(dt)'),source.indexOf('function frame(now)'));
for(const [path,shown,rates] of [
  ['./battle_craft-v6-23.html',['1×','2×','0.5×'],[2,4,1]],
  ['./battle_craft-v6-24.html',['1×','2×','4×'],[1,2,4]]
]){
 const dataset={absoluteSpeed:/data-absolute-speed="true"/.test(read(path))?'true':undefined};
 const trial=new Function('document','S',consts+
 '\nlet speed=DEFAULT_SPEED,accumulator=0,mode="play",count=0; function tick(){count++;} function hud(){}\n'+advance+
 '\nreturn Array.from({length:3},()=>{'+label+'count=0;accumulator=0;for(let f=0;f<600;f++)advance(1/60);let n=count;speed=(speed+1)%SPEEDS.length;return [label,n];});');
 assert.deepEqual(trial({documentElement:{dataset}},{HZ:30}),shown.map((s,i)=>[s,300*rates[i]]),path);
}
console.log('New pages: 1×/2×/4×; 1× starts at 30 steps/sec; historical entry unchanged.');
