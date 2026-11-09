import {referenceHome} from './reference-home.mjs';
import fs from 'node:fs/promises';
const cases=JSON.parse(await fs.readFile('backend/.tmp/template-cases.json','utf8'));
let homes={};try{homes=JSON.parse(await fs.readFile('backend/.tmp/reference-homes.json','utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
const lightCases={};
for(const [uid,c]of Object.entries(cases)){
 if(c.expectedTemplateId!==c.actualTemplateId||c.errors.length)continue;
 const r=c.responses, home=referenceHome(c);
 // Preserve the previously verified user-20 fixture and its recorded evidence.
 if(c.actualTemplateId!==3||!homes['reference-3'])homes[home.id]=home;
 else homes[home.id].previewWorkLimit=home.previewWorkLimit;
 if(uid!=='20'){
  lightCases[uid]=structuredClone(r);
  lightCases[uid]['/opus/pageList'].items=lightCases[uid]['/opus/pageList'].items.map(w=>Object.fromEntries(Object.entries(w).filter(([k])=>['id','name','coverUrl','cutUrl','coverAspectRatio','picTotal','onlyHaveVideo','opusClassifyInfo','picLayout','haveVideo','haveSphVideo','manner','collectionId'].includes(k))));
 }
}
await fs.writeFile('backend/.tmp/reference-homes.json',JSON.stringify(homes,null,2)+'\n',{mode:0o600});
await fs.writeFile('.reference-weapp/fixtures/template-cases.js','module.exports='+JSON.stringify(lightCases)+';\n');
console.log(JSON.stringify({localHomes:Object.keys(homes).length,baselineCases:Object.keys(lightCases).length+1,fixtureBytes:(await fs.stat('.reference-weapp/fixtures/template-cases.js')).size,productionWrites:false}));
