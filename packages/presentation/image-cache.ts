/** Bounded LRU of completed images, with a separate deduplicated load queue.
 * Estimated retained RGBA bytes, not browser/GPU memory accounting. */
export class ImageCache<T>{
 private ready=new Map<string,{value:T;bytes:number}>();
 private pending=new Map<string,Promise<T>>();
 private queue:(()=>void)[]=[];
 private active=0;private bytes=0;private peak=0;
 private loader:(key:string)=>Promise<T>;private size:(value:T)=>number;private maxBytes:number;private maxEntries:number;private concurrency:number;
 constructor(loader:(key:string)=>Promise<T>,size:(value:T)=>number,maxBytes=16*1024*1024,maxEntries=40,concurrency=6){
  this.loader=loader;this.size=size;this.maxBytes=maxBytes;this.maxEntries=maxEntries;this.concurrency=concurrency;
 }
 get(key:string):Promise<T>{
  const cached=this.ready.get(key);
  if(cached){this.ready.delete(key);this.ready.set(key,cached);return Promise.resolve(cached.value)}
  const existing=this.pending.get(key);if(existing)return existing;
  const promise=new Promise<T>((resolve,reject)=>{
   this.queue.push(async()=>{
    this.active++;this.peak=Math.max(this.peak,this.active);
    try{const value=await Promise.resolve().then(()=>this.loader(key));
     const bytes=this.size(value);
     if(bytes<=this.maxBytes){
      this.ready.set(key,{value,bytes});this.bytes+=bytes;
      while(this.ready.size>this.maxEntries||this.bytes>this.maxBytes){
       const first=this.ready.keys().next().value!;this.bytes-=this.ready.get(first)!.bytes;this.ready.delete(first);
      }
     }
     resolve(value);
    }catch(error){reject(error)}finally{this.pending.delete(key);this.active--;this.drain()}
   })
  });
  this.pending.set(key,promise);this.drain();return promise;
 }
 private drain(){while(this.active<this.concurrency&&this.queue.length)this.queue.shift()!()}
 diagnostics(){return {entries:this.ready.size,bytes:this.bytes,pending:this.pending.size,active:this.active,peak:this.peak}}
}
