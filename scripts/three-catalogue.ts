import type {Plugin} from "vite";
import {readFileSync} from "node:fs";
import ts from "typescript";

// Canvas and react-spring register the entire Three namespace by default.
// Mordrix has a closed set of declarative scene elements. Keep the upstream
// Canvas lifecycle and spring host, but register only the constructors we use.
// Pinned upstream entrypoints are checked explicitly; upgrades fail closed.
const constructors=[
 "AmbientLight","BoxGeometry","BufferAttribute","BufferGeometry","CircleGeometry",
 "Color","CylinderGeometry","DirectionalLight","DodecahedronGeometry","Fog",
 "Group","InstancedMesh","LatheGeometry","Mesh","MeshBasicMaterial",
 "MeshStandardMaterial","OctahedronGeometry","PlaneGeometry","PointLight",
 "Points","PointsMaterial","RingGeometry"
];
const animatedElements=["group","mesh","meshStandardMaterial"];
// Check actual JSX, not a regex that can confuse generic type parameters.
function verifySceneElements(){
 const source=ts.createSourceFile("Ring.tsx",readFileSync("packages/presentation/Ring.tsx","utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const registered=new Set(constructors.map(k=>k[0].toLowerCase()+k.slice(1)));
 function visit(node:ts.Node){
  if(ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node)){
   const tag=node.tagName.getText(source);
   if(tag.startsWith("animated.")&&!animatedElements.includes(tag.slice(9)))throw Error("Unregistered animated element: "+tag);
   if(/^[a-z][a-zA-Z]*$/.test(tag)&&!registered.has(tag)&&!["p","primitive"].includes(tag))throw Error("Unregistered scene element: "+tag);
  }
  ts.forEachChild(node,visit);
 }
 visit(source);
}
export function threeCatalogue():Plugin{
 const seen=new Set();
 return {
  name:"mordrix-three-catalogue",apply:"build",enforce:"pre",
  buildStart(){seen.clear();verifySceneElements()},
  transform(code,id){
   const path=id.replaceAll("\\","/");
   if(path.endsWith("/@react-three/fiber/dist/react-three-fiber.esm.js")){
    const needle="React.useMemo(() => extend(THREE), []);";
    if(!code.includes(needle))this.error("R3F Canvas registration changed; review the pinned catalogue");
    seen.add("fiber");
    return code.replace(needle,"React.useMemo(() => extend({"+constructors.map(k=>k+":THREE."+k).join(",")+"}), []);");
   }
   if(path.endsWith("/@react-spring/three/dist/react-spring_three.modern.mjs")||path.endsWith("/@react-spring/three/dist/react-spring_three.modern.production.min.mjs")){
    const needle=/const primitives = \["primitive"\]\.concat\(Object\.keys\(THREE\).*?;(?=\s*\n)/;
    if(!needle.test(code))this.error("React Spring host registration changed; review the pinned catalogue");
    seen.add("spring");
    return code.replace(needle,"const primitives = "+JSON.stringify(["primitive",...animatedElements])+";");
   }
  },
  buildEnd(error){
   if(!error&&seen.size!==2)this.error("Expected both pinned Three registration sites; review dependency entrypoints");
  }
 };
}
