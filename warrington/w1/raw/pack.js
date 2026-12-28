// models come packed on the live site: about a third less to download. Browsers that can't unpack them get the plain file
import {GLTFLoader} from '../lib/loaders/GLTFLoader.js';
const L=new GLTFLoader(),Z=typeof DecompressionStream!=='undefined'&&!!window.RAW_BUILD;
export const bytes=async u=>{if(Z)try{const r=await fetch(u.replace(/\.glb$/,'.glbz'));if(r.ok&&r.body)return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}catch(e){}const r=await fetch(u);if(!r.ok)throw Error(u);return r.arrayBuffer()};
export const model=async u=>L.parseAsync(await bytes(u),'');
