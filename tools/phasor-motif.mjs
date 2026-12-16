import {readFileSync} from 'node:fs';
const data=JSON.parse(readFileSync(new URL('./phasor-motif-data.json',import.meta.url),'utf8'));
export function phasorArt(still=false){
 return still?data.wire.replace(/<animate\b[^>]*\/>/g,''):data.wire;
}
