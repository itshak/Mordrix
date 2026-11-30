#!/usr/bin/env python3
"""Pack selected original creature portraits using explicit source rectangles."""
import argparse,hashlib,json,re,zipfile
from pathlib import Path
from io import BytesIO
from PIL import Image
def sha(data):return hashlib.sha256(data).hexdigest()
def pack(source,output,batch,crops,kind="breed",quality=85):
    if kind not in ('breed','encounter','special') or not 70<=quality<=90:raise ValueError('Invalid kind or encoding quality')
    if not re.fullmatch(r'[a-z0-9-]+',batch) or not crops:raise ValueError('Invalid batch or empty crops')
    raw=source.read_bytes()
    with Image.open(BytesIO(raw)) as im:
        if im.format!='PNG' or not 512<=im.width<=4096 or not 512<=im.height<=4096:raise ValueError('Invalid PNG atlas')
        im.load();w,h=im.size;source_path='assets/painted-source/'+batch+'.png'
        manifest={'version':2,'batches':{batch:{'provenance':'Original AI-generated Mordrix encounter or creature portraits, 2026-11-30. Explicit selected source rectangles.','source':{'path':source_path,'sha256':sha(raw),'width':w,'height':h}}},'entries':{}}
        with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED) as z:
            z.writestr(source_path,raw)
            for ident,bounds in crops.items():
                x,y,r,b=bounds
                if not re.fullmatch(r'[a-z0-9-]+',ident) or not 0<=x<r<=w or not 0<=y<b<=h or min(r-x,b-y)<128:raise ValueError('Invalid crop '+ident)
                crop=im.crop(bounds).convert('RGB')
                scale=384/max(crop.size);crop=crop.resize(tuple(round(d*scale) for d in crop.size),Image.Resampling.LANCZOS)
                tile=Image.new('RGB',(384,384),(8,9,13));tile.paste(crop,((384-crop.width)//2,(384-crop.height)//2))
                buf=BytesIO();tile.save(buf,'WEBP',quality=quality,method=4);data=buf.getvalue()
                path='art/painted/'+({'breed':'breeds','encounter':'encounters','special':'specials'}[kind])+'/'+ident+'.webp'
                z.writestr('public/'+path,data)
                manifest['entries'][kind+':'+ident]={'batch':batch,'path':path,'sha256':sha(data),'bytes':len(data),'width':384,'height':384,'sourceCrop':bounds}
            z.writestr('public/art/painted/manifest.json',json.dumps(manifest,indent=2,sort_keys=True))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('output',type=Path);p.add_argument('batch');p.add_argument('crops',type=Path);p.add_argument('--kind',choices=['breed','encounter','special'],default='breed');p.add_argument('--quality',type=int,default=85);a=p.parse_args();pack(a.source,a.output,a.batch,json.loads(a.crops.read_text()),a.kind,a.quality)
