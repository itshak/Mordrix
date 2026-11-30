#!/usr/bin/env python3
"""Import a verified Mordrix art ZIP without executing/extracting arbitrary entries."""
import argparse, hashlib, json, re, struct, zipfile
from io import BytesIO
from pathlib import Path
from PIL import Image

MAX_ARCHIVE = 64 * 1024 * 1024
MAX_IMAGE = 256 * 1024
PACK = "public/art/painted/manifest.json"
KEY = re.compile(r"^(enemy|relic|encounter|floor|breed|special):([a-z0-9-]+)$")
GROUP = {"enemy":"enemies","relic":"relics","encounter":"encounters","floor":"floors","breed":"breeds","special":"specials"}
SOURCE = re.compile(r"^assets/painted-source/[a-z0-9-]+\.png$")
BATCH = re.compile(r"^[a-z0-9-]+$")
def need(condition, message):
    if not condition:
        raise ValueError(message)
def digest(data):
    return hashlib.sha256(data).hexdigest()
def webp_size(data):
    need(len(data)>=30 and data[:4]==b"RIFF" and data[8:12]==b"WEBP", "Invalid WebP")
    need(struct.unpack_from("<I",data,4)[0]+8==len(data),"Invalid RIFF length")
    tag=data[12:16]
    if tag==b"VP8X":
        return 1+int.from_bytes(data[24:27],"little"),1+int.from_bytes(data[27:30],"little")
    if tag==b"VP8 ":
        need(data[23:26]==b"\x9d\x01\x2a","Invalid VP8 frame")
        return struct.unpack_from("<H",data,26)[0]&0x3fff,struct.unpack_from("<H",data,28)[0]&0x3fff
    if tag==b"VP8L":
        need(data[20]==0x2f,"Invalid VP8L frame")
        x=struct.unpack_from("<I",data,21)[0]
        return (x&0x3fff)+1,((x>>14)&0x3fff)+1
    raise ValueError("Unsupported WebP header")
def png_size(data):
    need(data[:8]==b"\x89PNG\r\n\x1a\n" and data[12:16]==b"IHDR","Invalid source PNG")
    return struct.unpack_from(">II",data,16)
def decoded_size(data, expected_format):
    # Check header bounds before decoding to avoid decompressing arbitrary-sized images.
    size=png_size(data) if expected_format=="PNG" else webp_size(data)
    need(0<size[0]<=8192 and 0<size[1]<=8192 and size[0]*size[1]<=16_777_216,"Oversized decoded image")
    with Image.open(BytesIO(data)) as im:
        need(im.format==expected_format and im.size==size,"Unexpected image format or dimensions")
        need(getattr(im,"n_frames",1)==1,"Animated artwork is not allowed")
        im.load()
    return size
def import_pack(archive, root, dry=False):
    root=Path(root).resolve()
    registry=json.loads((root/"public/art/manifest.json").read_text())
    known={**registry["entries"],**{"breed:"+k:v for k,v in registry.get("breedRefs",{}).items()},**{"special:"+k:v for k,v in registry.get("specialRefs",{}).items()}}
    manifest_path=root/PACK
    merged=json.loads(manifest_path.read_text()) if manifest_path.exists() else {"version":2,"batches":{},"entries":{}}
    need(merged["version"]==2,"Invalid installed painted manifest")
    planned={}
    with zipfile.ZipFile(archive) as z:
        infos=z.infolist()
        need(len(infos)<=512 and sum(i.file_size for i in infos)<=MAX_ARCHIVE,"Oversized archive")
        need(len({i.filename for i in infos})==len(infos),"Duplicate ZIP member")
        for i in infos:
            need(not i.filename.startswith("/") and "\\" not in i.filename and ".." not in i.filename.split("/") and ":" not in i.filename,"Unsafe archive path")
            need((i.external_attr >> 16 & 0o170000)!=0o120000,"Symlink archive member")
        raw=json.loads(z.read(PACK))
        if raw["version"]==1:
            batches={raw["batch"]:{"provenance":raw["provenance"],"source":raw["source"]}}
            entries={k:{**v,"batch":raw["batch"]} for k,v in raw["entries"].items()}
        elif raw["version"]==2:
            batches=raw["batches"];entries=raw["entries"]
        else:
            raise ValueError("Unknown pack version")
        for batch,meta in batches.items():
            need(BATCH.fullmatch(batch) and isinstance(meta["provenance"],str) and meta["provenance"].strip(),"Invalid batch metadata")
            source=meta["source"];path=source["path"]
            need(SOURCE.fullmatch(path),"Invalid source path")
            data=z.read(path)
            need(digest(data)==source["sha256"] and decoded_size(data,"PNG")== (source["width"],source["height"]),"Invalid source bytes")
            need(batch not in merged["batches"] or merged["batches"][batch]==meta,"Conflicting source batch")
            planned[path]=data
        for key,e in entries.items():
            match=KEY.fullmatch(key)
            need(match and key in known,"Unknown registry key: "+key)
            kind,ident=match.groups()
            path=f"art/painted/{GROUP[kind]}/{ident}.webp"
            need(e["path"]==path and e["batch"] in batches,"Unexpected asset path or batch")
            data=z.read("public/"+path)
            need(0<len(data)<=MAX_IMAGE and len(data)==e["bytes"] and digest(data)==e["sha256"],"Asset checksum mismatch: "+key)
            need(decoded_size(data,"WEBP")== (384,384)==(e["width"],e["height"]),"Invalid asset dimensions: "+key)
            x,y,r,b=e["sourceCrop"];source=batches[e["batch"]]["source"]
            need(0<=x<r<=source["width"] and 0<=y<b<=source["height"],"Invalid source crop")
            need(key not in merged["entries"] or merged["entries"][key]==e,"Conflicting installed artwork: "+key)
            planned["public/"+path]=data
        need(bool(entries),"Empty artwork pack")
    # Validate entire pack before writing anything, never extract arbitrary ZIP paths.
    merged["batches"].update(batches);merged["entries"].update(entries)
    for name,data in planned.items():
        path=root/name
        need(path.resolve().is_relative_to(root),"Unsafe destination path")
        need(not path.exists() or path.read_bytes()==data,"Would overwrite different file: "+name)
    need(manifest_path.resolve().is_relative_to(root),"Unsafe manifest destination")
    if not dry:
        for name,data in planned.items():
            path=root/name;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
        manifest_path.parent.mkdir(parents=True,exist_ok=True)
        manifest_path.write_text(json.dumps(merged,indent=2,sort_keys=True)+"\n",encoding="utf-8",newline="\n")
    return len(entries),len(merged["entries"])
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("archive",type=Path);p.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1]);p.add_argument("--dry-run",action="store_true")
    a=p.parse_args();n,total=import_pack(a.archive,a.root,a.dry_run)
    print(f"Verified {n} painted images; {total} installed after import"+(" (dry run)" if a.dry_run else ""))
