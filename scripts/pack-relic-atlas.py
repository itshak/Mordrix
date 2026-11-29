#!/usr/bin/env python3
"""Convert an explicitly mapped, original 3x3 relic atlas into a verified import pack."""
import argparse, hashlib, json, re, zipfile
from collections import deque
from io import BytesIO
from pathlib import Path
from PIL import Image
def digest(data):return hashlib.sha256(data).hexdigest()
def pack(source,output,batch,ids,x_edges=None,y_edges=None):
    selected=[i for i in ids if i!='-']
    if not re.fullmatch(r'[a-z0-9-]+',batch) or len(ids)!=9 or not selected or len(set(selected))!=len(selected) or any(not re.fullmatch(r'[a-z0-9-]+',i) for i in selected):raise ValueError('Require nine explicitly mapped cells; use - for rejected cells, and unique registry IDs')
    raw=source.read_bytes()
    with Image.open(BytesIO(raw)) as im:
        if im.format!='PNG' or not 900<=im.width<=4096 or not 900<=im.height<=4096 or abs(im.width-im.height)>im.width*.08:raise ValueError('Expected square PNG atlas')
        im.load()
        w,h=im.size
        def edges(values,size):
            result=values if values is not None else [round(i*size/3) for i in range(4)]
            if len(result)!=4 or result[0]!=0 or result[-1]!=size or any(b-a<128 for a,b in zip(result,result[1:])):raise ValueError('Grid edges must cover the source with three nonempty cells')
            return result
        xs,ys=edges(x_edges,w),edges(y_edges,h)
        source_path='assets/painted-source/'+batch+'.png'
        manifest={'version':2,'batches':{batch:{'provenance':'Original AI-generated Mordrix equipment illustration atlas, 2026-11-29. Explicit row-major mapping; no copied game assets.','source':{'path':source_path,'sha256':digest(raw),'width':w,'height':h}}},'entries':{}}
        with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED) as z:
            z.writestr(source_path,raw)
            for i,ident in enumerate(ids):
                if ident=='-':continue
                row,col=divmod(i,3)
                bounds=(xs[col]+2,ys[row]+2,xs[col+1]-2,ys[row+1]-2)
                crop=im.crop(bounds).convert('RGB')
                if x_edges is None and y_edges is None:
                    image=crop.resize((384,384),Image.Resampling.LANCZOS)
                else:
                    # Fit, rather than stretch, nonsquare explicitly mapped cells.
                    crop.thumbnail((384,384),Image.Resampling.LANCZOS)
                    image=Image.new('RGB',(384,384),(14,13,16))
                    image.paste(crop,((384-crop.width)//2,(384-crop.height)//2))
                # Remove only border-connected near-neutral charcoal pixels. Keep dark detail
                # inside the object, and avoid removing saturated dark-red/purple fabric.
                px=list(image.getdata());n=384;seen=bytearray(n*n);q=deque()
                def background(p):
                    r,g,b=px[p]
                    return max(r,g,b)<=43 and max(r,g,b)-min(r,g,b)<=15
                def push(p):
                    if not seen[p] and background(p):seen[p]=1;q.append(p)
                for k in range(n):
                    push(k);push((n-1)*n+k);push(k*n);push(k*n+n-1)
                while q:
                    p=q.popleft();x,y=p%n,p//n
                    if x:push(p-1)
                    if x<n-1:push(p+1)
                    if y:push(p-n)
                    if y<n-1:push(p+n)
                rgba=Image.new('RGBA',(n,n));rgba.putdata([(*p,0 if seen[j] else 255) for j,p in enumerate(px)])
                # Feather alpha one pixel at the silhouette only.
                from PIL import ImageFilter
                alpha=rgba.getchannel('A').filter(ImageFilter.GaussianBlur(.55));rgba.putalpha(alpha)
                buf=BytesIO();rgba.save(buf,'WEBP',quality=86,method=3)
                data=buf.getvalue();path='art/painted/relics/'+ident+'.webp'
                z.writestr('public/'+path,data)
                manifest['entries']['relic:'+ident]={'batch':batch,'path':path,'sha256':digest(data),'bytes':len(data),'width':384,'height':384,'sourceCrop':list(bounds)}
            z.writestr('public/art/painted/manifest.json',json.dumps(manifest,indent=2,sort_keys=True))
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('source',type=Path);p.add_argument('output',type=Path);p.add_argument('batch');p.add_argument('ids',nargs=9);p.add_argument('--x-edges',type=int,nargs=4);p.add_argument('--y-edges',type=int,nargs=4);a=p.parse_args();pack(a.source,a.output,a.batch,a.ids,a.x_edges,a.y_edges)
