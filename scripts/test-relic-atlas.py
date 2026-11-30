#!/usr/bin/env python3
import importlib.util
import json
import tempfile
import unittest
import zipfile
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageDraw

spec=importlib.util.spec_from_file_location('packer',Path(__file__).with_name('pack-relic-atlas.py'))
packer=importlib.util.module_from_spec(spec)
spec.loader.exec_module(packer)
class AtlasTest(unittest.TestCase):
    def test_explicit_grid_keeps_dimensions_and_identity(self):
        ids=[f'test-{i}' for i in range(9)]
        with tempfile.TemporaryDirectory() as td:
            path=Path(td);source=path/'atlas.png';out=path/'atlas.zip'
            ys=[0,300,660,900];xs=[0,300,600,900]
            im=Image.new('RGB',(900,900),(14,13,16));d=ImageDraw.Draw(im)
            for i in range(9):
                r,c=divmod(i,3);d.rectangle((xs[c]+50,ys[r]+50,xs[c+1]-50,ys[r+1]-50),fill=(100+i*12,70,50))
            im.save(source)
            packer.pack(source,out,'test',ids,xs,ys)
            with zipfile.ZipFile(out) as z:
                m=json.loads(z.read('public/art/painted/manifest.json'))
                for i,k in enumerate(ids):
                    r,c=divmod(i,3);e=m['entries']['relic:'+k];data=z.read('public/'+e['path'])
                    self.assertEqual(e['sourceCrop'],[xs[c]+2,ys[r]+2,xs[c+1]-2,ys[r+1]-2])
                    self.assertEqual(e['sha256'],packer.digest(data))
                    with Image.open(BytesIO(data)) as tile:
                        self.assertEqual(tile.size,(384,384))
                        self.assertEqual(tile.getpixel((0,0))[3],0)
                        self.assertEqual(tile.getpixel((192,192))[3],255)
                self.assertEqual(z.read('assets/painted-source/test.png'),source.read_bytes())
            with self.assertRaises(ValueError):packer.pack(source,out,'test',ids,xs,[0,300,299,900])
            selected=[ids[0],'-','-',ids[3],'-','-','-',ids[7],'-']
            packer.pack(source,out,'test',selected,xs,ys)
            with zipfile.ZipFile(out) as z:
                m=json.loads(z.read('public/art/painted/manifest.json'))
                self.assertEqual(set(m['entries']),{'relic:'+ids[i] for i in [0,3,7]})
                self.assertEqual(len(z.namelist()),5)
            with self.assertRaises(ValueError):packer.pack(source,out,'test',['-']*9,xs,ys)
            crop=[610,670,890,890];mask=[640,690,870,690,870,870,640,870]
            packer.pack(source,out,'test',['-']*8+[ids[8]],xs,ys,crop,mask)
            with zipfile.ZipFile(out) as z:
                e=json.loads(z.read('public/art/painted/manifest.json'))['entries']['relic:'+ids[8]]
                self.assertEqual(e['sourceCrop'],crop)
                self.assertEqual(e['sourceMask'],mask)
                with Image.open(BytesIO(z.read('public/'+e['path']))) as tile:
                    self.assertEqual(tile.size,(384,384));self.assertEqual(tile.getpixel((0,0))[3],0);self.assertEqual(tile.getpixel((192,192))[3],255)
            with self.assertRaises(ValueError):packer.pack(source,out,'test',ids,xs,ys,crop,mask)
if __name__=='__main__':unittest.main()
