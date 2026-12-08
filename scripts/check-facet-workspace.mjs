import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const receipt=JSON.parse(readFileSync('src/design/facet/manifest.json','utf8'));
for(const [path,entry] of Object.entries(receipt.files)) {
  const hash=createHash('sha256').update(readFileSync(path)).digest('hex');
  if(hash!==entry.sha256) throw Error('Facet asset drift: '+path);
}
console.log('Facet workspace integrity passed: '+Object.keys(receipt.files).length+' assets.');
