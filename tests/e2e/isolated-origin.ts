import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,relative,extname} from 'node:path';
import type {AddressInfo} from 'node:net';

// Dedicated static production origin: each offline test owns its lifecycle.
// A real connection refusal exercises the worker without browser-specific emulation.
export async function isolatedOrigin(options:{failOnce?:string}={}){
 let failures=0;
 const root=resolve('dist');
 const mime:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.json':'application/json','.wav':'audio/wav','.webp':'image/webp'};
 const server=createServer(async(req,res)=>{
  try{
   const path=new URL(req.url??'/','http://127.0.0.1').pathname;
   if(options.failOnce===path&&failures===0){failures++;res.writeHead(503,{'Cache-Control':'no-store','Connection':'close'}).end();return}
   const file=resolve(root,'.'+(path==='/'?'/index.html':decodeURIComponent(path)));
   if(relative(root,file).startsWith('..')){res.writeHead(403).end();return}
   const bytes=await readFile(file);
   res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream','Cache-Control':'no-store','Connection':'close'});
   res.end(bytes);
  }catch{res.writeHead(404,{'Cache-Control':'no-store','Connection':'close'}).end()}
 });
 await new Promise<void>((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',()=>ok())});
 const origin='http://127.0.0.1:'+(server.address() as AddressInfo).port+'/';
 let stopped:Promise<void>|undefined;
 const stop=()=>stopped??=new Promise<void>((ok,fail)=>{server.close(err=>err?fail(err):ok());server.closeAllConnections()});
 return {origin,stop,failures:()=>failures};
}
