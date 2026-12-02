import {defineConfig} from "vite";
import {threeCatalogue} from "./scripts/three-catalogue.ts";
export default defineConfig({base:"./",plugins:[threeCatalogue()],build:{minify:"terser",terserOptions:{compress:{passes:2},format:{comments:false}}}});
