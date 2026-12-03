"""Importer tests with temporary generated test fixtures, never committed as game art."""
import copy, hashlib, importlib.util, io, json, tempfile, unittest, zipfile
from pathlib import Path
from PIL import Image
spec=importlib.util.spec_from_file_location("painted",Path(__file__).with_name("import-painted-assets.py"))
painted=importlib.util.module_from_spec(spec);spec.loader.exec_module(painted)
def encode(fmt,size,color):
    b=io.BytesIO();Image.new("RGB",size,color).save(b,fmt);return b.getvalue()
class ImportTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
        p=self.root/"public/art/manifest.json";p.parent.mkdir(parents=True)
        p.write_text(json.dumps({"entries":{"enemy:husk":{},"enemy:wisp":{}}}))
        self.png=encode("PNG",(768,384),"navy");self.webp=encode("WEBP",(384,384),"navy")
        self.source="assets/painted-source/fixture.png"
        self.path="art/painted/enemies/husk.webp"
        self.manifest={"version":2,"batches":{"fixture":{"provenance":"test only","source":{"path":self.source,"width":768,"height":384,"sha256":painted.digest(self.png)}}},"entries":{"enemy:husk":{"batch":"fixture","path":self.path,"width":384,"height":384,"bytes":len(self.webp),"sha256":painted.digest(self.webp),"sourceCrop":[0,0,384,384]}}}
    def tearDown(self):self.tmp.cleanup()
    def archive(self,manifest=None,extra=None,webp=None):
        p=self.root/"pack.zip"
        with zipfile.ZipFile(p,"w") as z:
            z.writestr(painted.PACK,json.dumps(manifest or self.manifest));z.writestr(self.source,self.png);z.writestr("public/"+self.path,webp if webp is not None else self.webp)
            if extra:z.writestr(*extra)
        return p
    def test_dry_run_and_repeat(self):
        p=self.archive();self.assertEqual(painted.import_pack(p,self.root,True),(1,1))
        self.assertFalse((self.root/painted.PACK).exists())
        self.assertEqual(painted.import_pack(p,self.root),(1,1))
        self.assertEqual(painted.import_pack(p,self.root),(1,1))
        self.assertEqual((self.root/"public"/self.path).read_bytes(),self.webp)
    def test_breed_registry(self):
        p=self.root/"public/art/manifest.json";m=json.loads(p.read_text());m["breedRefs"]={"hound":"grave-hound"};p.write_text(json.dumps(m))
        self.path="art/painted/breeds/hound.webp"
        e=self.manifest["entries"].pop("enemy:husk");e["path"]=self.path;self.manifest["entries"]["breed:hound"]=e
        self.assertEqual(painted.import_pack(self.archive(),self.root),(1,1))
        self.manifest["entries"]["breed:unknown"]=self.manifest["entries"].pop("breed:hound")
        with self.assertRaises(ValueError):painted.import_pack(self.archive(),self.root)
    def test_special_registry(self):
        p=self.root/"public/art/manifest.json";m=json.loads(p.read_text());m["specialRefs"]={"bloodwell":"shrine"};p.write_text(json.dumps(m))
        self.path="art/painted/specials/bloodwell.webp"
        e=self.manifest["entries"].pop("enemy:husk");e["path"]=self.path;self.manifest["entries"]["special:bloodwell"]=e
        self.assertEqual(painted.import_pack(self.archive(),self.root),(1,1))
        self.manifest["entries"]["special:unknown"]=self.manifest["entries"].pop("special:bloodwell")
        with self.assertRaises(ValueError):painted.import_pack(self.archive(),self.root)
    def test_invalid_hash(self):
        m=copy.deepcopy(self.manifest);m["entries"]["enemy:husk"]["sha256"]="0"*64
        with self.assertRaises(ValueError):painted.import_pack(self.archive(m),self.root)
        self.assertFalse((self.root/painted.PACK).exists())
    def test_unknown_key(self):
        m=copy.deepcopy(self.manifest);m["entries"]["enemy:invalid"]=m["entries"].pop("enemy:husk")
        with self.assertRaises(ValueError):painted.import_pack(self.archive(m),self.root)
    def test_bad_crop(self):
        m=copy.deepcopy(self.manifest);m["entries"]["enemy:husk"]["sourceCrop"]=[0,0,1000,384]
        with self.assertRaises(ValueError):painted.import_pack(self.archive(m),self.root)
    def test_traversal(self):
        with self.assertRaises(ValueError):painted.import_pack(self.archive(extra=("../escape","x")),self.root)
        self.assertFalse((self.root/painted.PACK).exists())
    def test_wrong_size(self):
        data=encode("WEBP",(128,128),"red");m=copy.deepcopy(self.manifest)
        m["entries"]["enemy:husk"].update(bytes=len(data),sha256=painted.digest(data))
        with self.assertRaises(ValueError):painted.import_pack(self.archive(m,webp=data),self.root)
    def test_conflicting_install(self):
        p=self.archive();painted.import_pack(p,self.root)
        old=(self.root/"public"/self.path).read_bytes()
        data=encode("WEBP",(384,384),"red");m=copy.deepcopy(self.manifest)
        m["entries"]["enemy:husk"].update(bytes=len(data),sha256=painted.digest(data))
        with self.assertRaises(ValueError):painted.import_pack(self.archive(m,webp=data),self.root)
        self.assertEqual((self.root/"public"/self.path).read_bytes(),old)
if __name__=="__main__":unittest.main()
