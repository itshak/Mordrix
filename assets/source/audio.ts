// Node-side convenience wrapper for checking the browser's exact PCM output.
import {synthesizeWav} from '../../packages/presentation/sound-synthesis.ts';
export {audioKeys} from '../../packages/presentation/sound-synthesis.ts';
export const synthesize=(name:string):Buffer=>Buffer.from(synthesizeWav(name));
