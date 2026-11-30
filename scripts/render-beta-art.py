#!/usr/bin/env python3
"""Create original mixed-media object illustrations and textured floors from authored SVGs.
Environment backdrops use only clean landscape crops from the original concept source.
Requires FFmpeg/librsvg and Pillow. No downloaded textures, UI crops or type overlays.
"""
import hashlib, io, json, math, random, re, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

ROOT=Path(__file__).resolve().parents[1]
PUBLIC=ROOT/'public'
ART=PUBLIC/'art'
OUT=ART/'rendered'
SHA=lambda b:hashlib.sha256(b).hexdigest()
N=384
# Art-directed material families; each object keeps authored slot anatomy.
PALETTES={
 'knife':'#9fa4aa','axe':'#ad7654','rapier':'#9aa78c','hide':'#ad8254','plate':'#a7aab4','mail':'#dd8b4e',
 'eye':'#88cab1','bone':'#d1bc9a','fang':'#bfa08a','treads':'#887467','spurs':'#b9c7d6','greaves':'#929b9d',
 'emberlight':'#e5a452','hood':'#97887f','gauntlets':'#a3a9b4','leggings':'#7d9d89','buckler':'#b6a78c',
 'veil':'#bdc0da','pendant':'#9e8898','tome':'#df8e54','sigil':'#d9c492','bloodsteel':'#d66a70','moonward':'#9caecc',
 'quickstep':'#9dc6c6','starless':'#b79dd6','emberguard':'#db8b50','hollowheart':'#aa7d9a','silverthread':'#c4ccd7',
 'nightglove':'#8a83aa','duskbrand':'#b88ed0','glass-needle':'#a4d7da','last-oath':'#e7ba68','wax-coat':'#c9ae7f',
 'iron-vow':'#b1b9b9','sundown-mail':'#e8aa64','moth-lantern':'#b9bb93','pale-beacon':'#c4dbc0','eclipse-lamp':'#cfabd8',
 'bramble-cowl':'#9cad77','oracle-crown':'#bfa5e4','moth-wraps':'#d0ba94','basalt-fists':'#ad9596','cinder-greaves':'#d68e59',
 'mist-cloth':'#99bec2','frost-soles':'#b4dcf2','pilgrim-shoes':'#b29a79','mirror-buckler':'#c2dce1','moth-mask':'#b5a68e',
 'ivory-visage':'#e0c9a6','mire-chain':'#8eac90','oath-thread':'#d5ae6e','quiet-idol':'#b6c8a1',
 'salt-jar':'#d0c7ae','ash-jar':'#a9978b','deep-vessel':'#88bfad','sealed-night':'#a295d0',
 'smoke-quartz':'#a6a7b9','blood-prism':'#dc7287','lunar-splinter':'#a9cfe6','starless-diamond':'#bc9cda',
 'sunken-standard':'#b96e6b','regent-ashes':'#e7be76','veil-stitch':'#bba5d2','oracle-shard':'#bda0ed',
 'hourglass-bone':'#d9b988','daybreak-thread':'#edc779'
}
def color(hex):return tuple(int(hex[i:i+2],16) for i in (1,3,5))
def noise(seed):
    rng=random.Random(seed)
    # A blend of fine patina and larger mottled stone pores.
    small=Image.frombytes('L',(48,48),bytes(rng.randrange(40,217) for _ in range(48*48))).resize((N,N),Image.Resampling.BICUBIC)
    grain=Image.frombytes('L',(N,N),bytes(rng.randrange(40,217) for _ in range(N*N)))
    return Image.blend(small,grain,.32)
def raster(svg):
    with tempfile.NamedTemporaryFile(suffix='.svg') as f:
        f.write(svg.encode());f.flush()
        proc=subprocess.run(['ffmpeg','-v','error','-threads','1','-i',f.name,'-frames:v','1','-threads','1','-f','image2pipe','-c:v','png','pipe:1'],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    if proc.returncode:raise RuntimeError(proc.stderr.decode())
    return Image.open(io.BytesIO(proc.stdout)).convert('RGBA')
def radial():
    return Image.frombytes('L',(N,N),bytes(round(max(0,1-math.hypot((x-184)/236,(y-167)/236))**1.3*255) for y in range(N) for x in range(N)))
GLOW=radial()
def object_art(path,ident,kind):
    src=path.read_text();seed=int(SHA(src.encode())[:16],16);rng=random.Random(seed)
    accent=PALETTES.get(ident,re.search(r'<stop stop-color="(#[0-9a-f]{6})"',src,re.I).group(1))
    tint=color(accent)
    # Remove decorative background halo; make the artifact a separately lit object.
    src=re.sub(r'<circle cx="192" cy="192" r="191" fill="url\(#halo\)"/>','',src)
    src=re.sub(r'<stop stop-color="#[0-9a-f]{6}"/>',f'<stop stop-color="{accent}"/>',src,count=1,flags=re.I)
    # Semantic tint affects metallic and glass materials, not game rarity logic.
    src=re.sub(r'<stop offset=".28" stop-color="#[0-9a-f]{6}"/>',f'<stop offset=".28" stop-color="{accent}"/>',src,flags=re.I)
    src=re.sub(r'<stop offset=".42" stop-color="#[0-9a-f]{6}"/>',f'<stop offset=".42" stop-color="{accent}"/>',src,flags=re.I)
    obj=raster(src)
    alpha=obj.getchannel('A')
    patina=noise(seed)
    bg=Image.composite(Image.new('RGB',(N,N),tuple(12+int(c*.24) for c in tint)),Image.new('RGB',(N,N),(7,7,13)),GLOW)
    bg=ImageChops.add(bg,ImageOps.colorize(patina,(0,0,0),(10,9,11)))
    # Backlit etched particles; restrained so foreground silhouette remains clear.
    sparks=Image.new('RGBA',(N,N));d=ImageDraw.Draw(sparks)
    for _ in range(120):
        x,y=rng.randrange(N),rng.randrange(N);r=rng.choice([1,1,1,2])
        d.ellipse((x-r,y-r,x+r,y+r),fill=(*tint,rng.randrange(12,52)))
    bg=Image.alpha_composite(bg.convert('RGBA'),sparks)
    shadow=Image.new('RGBA',(N,N),(0,0,0,0));shadow.putalpha(alpha.filter(ImageFilter.GaussianBlur(10)).point(lambda a:int(a*.72)))
    bg=Image.alpha_composite(bg,ImageChops.offset(shadow,4,8))
    # Slight rim illumination from the original contour; no loss of artwork opacity.
    halo=Image.new('RGBA',(N,N),(*tint,0));halo.putalpha(alpha.filter(ImageFilter.GaussianBlur(6)).point(lambda a:int(a*.20)))
    bg=Image.alpha_composite(bg,halo)
    material=ImageChops.multiply(obj.convert('RGB'),ImageOps.colorize(patina,(155,150,154),(255,255,255)))
    material=ImageEnhance.Contrast(material).enhance(1.13)
    bevel=ImageChops.subtract(alpha,ImageChops.offset(alpha,2,2)).point(lambda a:int(a*.38))
    material=Image.composite(Image.new('RGB',(N,N),tuple(min(255,int(c*1.18+30)) for c in tint)),material,bevel)
    material.putalpha(alpha);bg=Image.alpha_composite(bg,material)
    return bg.convert('RGB')
def floor_art(path,ident):
    src=path.read_text();seed=int(SHA(src.encode())[:16],16);rng=random.Random(seed)
    engraving=raster(src);alpha=engraving.getchannel('A')
    stone=color({'ashen':'#70503c','silted':'#365a51','veiled':'#554365','silence':'#414b67'}[ident])
    dither=noise(seed)
    tile=ImageOps.colorize(dither,tuple(int(c*.25) for c in stone),tuple(min(255,int(c*1.38)) for c in stone))
    d=ImageDraw.Draw(tile)
    # Ring-shaped stonework, split into irregular blocks with engraved joints.
    for radius in (48,89,130,171,189):
        d.ellipse((192-radius,192-radius,192+radius,192+radius),outline=(12,11,18),width=3)
        if radius!=189:
            for i in range(12):
                a=(i*math.pi/6)+(radius%5)*.13
                p1=(192+math.cos(a)*radius,192+math.sin(a)*radius)
                p2=(192+math.cos(a)*(radius-39),192+math.sin(a)*(radius-39))
                d.line((p1,p2),fill=(16,14,22),width=2)
    base=Image.blend(tile,engraving.convert('RGB'),.58).convert('RGBA');base.putalpha(alpha)
    return base
def write_image(path,im):
    path.parent.mkdir(parents=True,exist_ok=True);im.save(path,'WEBP',quality=85,method=5)
    data=path.read_bytes();assert Image.open(path).size==im.size
    return {'path':path.relative_to(PUBLIC).as_posix(),'sha256':SHA(data),'bytes':len(data),'width':im.width,'height':im.height}
def main():
    entries={}
    painted=json.loads((ART/'painted/manifest.json').read_text())['entries'] if (ART/'painted/manifest.json').exists() else {}
    prior=json.loads((OUT/'manifest.json').read_text())['entries'] if (OUT/'manifest.json').exists() else {}
    for kind,folder in [('relic','relics'),('encounter','encounters'),('floor','floors')]:
        for path in sorted((ART/folder).glob('*.svg')):
            ident=path.stem
            if kind in ('relic','encounter') and f'{kind}:{ident}' in painted:
                (OUT/folder/(ident+'.webp')).unlink(missing_ok=True)
                continue
            old=prior.get(f'{kind}:{ident}')
            if old and old['sourceSha256']==SHA(path.read_bytes()) and (PUBLIC/old['path']).exists() and SHA((PUBLIC/old['path']).read_bytes())==old['sha256']:
                entries[f'{kind}:{ident}']=old
                continue
            im=floor_art(path,ident) if kind=='floor' else object_art(path,ident,kind)
            entries[f'{kind}:{ident}']={**write_image(OUT/folder/(ident+'.webp'),im),'source':path.relative_to(ROOT).as_posix(),'sourceSha256':SHA(path.read_bytes()),'method':'original textured engraved-object raster' if kind!='floor' else 'original textured stone engraving'}
    # These source panels are unlettered landscapes, not gameplay mockups.
    original=ROOT/'assets/painted-source/environment-concepts.png'
    scene=Image.open(original).convert('RGB');assert scene.size==(1536,1024)
    crops={'ashen':(27,818,254,939),'silted':(266,818,493,939),'veiled':(505,818,730,939),'silence':(744,818,969,939)}
    for name,box in crops.items():
        im=ImageOps.fit(scene.crop(box),(768,432),Image.Resampling.LANCZOS)
        im=ImageEnhance.Brightness(im.filter(ImageFilter.GaussianBlur(.65))).enhance(.50)
        entries['scene:'+name]={**write_image(OUT/'scenes'/(name+'.webp'),im),'source':original.relative_to(ROOT).as_posix(),'sourceSha256':SHA(original.read_bytes()),'crop':list(box),'method':'original AI-generated environment concept crop, subdued background'}
    (OUT/'manifest.json').write_text(json.dumps({'version':1,'provenance':'Original Mordrix mixed-media art: textured engraved objects, stone floors and environment concept crops','entries':entries},indent=2,sort_keys=True)+'\n',encoding='utf-8')
    print('Rendered',len(entries),'new images;',sum(x['bytes'] for x in entries.values()),'runtime bytes')
if __name__=='__main__':main()
