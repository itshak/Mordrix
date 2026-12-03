import {defineConfig,type Plugin} from "vite";
import {threeCatalogue} from "./scripts/three-catalogue.ts";
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
function offlineBuild():Plugin{
 return {name:'mordrix-offline-build',apply:'build',closeBundle(){
  const dir=resolve('dist'),files=readdirSync(resolve(dir,'assets')).sort().map(x=>'./assets/'+x);
  const hash=createHash('sha256');
  for(const file of [...files,'./index.html','./art/manifest.json','./sw.js'])hash.update(readFileSync(resolve(dir,file)));
  const path=resolve(dir,'sw.js'),source=readFileSync(path,'utf8');
  writeFileSync(path,source.replace('__BUILD_ID__',hash.digest('hex').slice(0,16)).replace('/*__BUILD_ASSETS__*/[]',JSON.stringify(files)));
 }};
}
export default defineConfig({base:"./",plugins:[threeCatalogue(),offlineBuild()],build:{minify:"terser",terserOptions:{compress:{passes:2},format:{comments:false}}}});
