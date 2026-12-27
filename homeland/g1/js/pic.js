// The kart, the suit and the helmet all take their paint from one big picture. If it fails to arrive (a dropped signal, or a phone that is short of memory just
// after changing track) everything on the kart goes blank, so: keep asking until it comes, check it really opened, and settle for a smaller copy if the full one won't
import * as THREE from 'three';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const open=async u=>{const im=new Image();im.src=u;await im.decode();if(!im.naturalWidth)throw Error('empty');return im};
export function picture(url,aniso){const t=new THREE.Texture();t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=aniso;
  t.ready=(async()=>{for(let n=0;;n++){try{const im=await open(url+(n?(url.includes('?')?'&':'?')+'r='+n:''));
      if(n<3)t.image=im;else{const c=document.createElement('canvas');c.width=im.naturalWidth>>1;c.height=im.naturalHeight>>1;c.getContext('2d').drawImage(im,0,0,c.width,c.height);t.image=c}t.needsUpdate=true;return true}
    catch(e){console.warn('picture',url,n);await wait(Math.min(8000,400*2**n))}}})();return t}
// give the graphics memory back before the page is swapped for the other track: phones keep the old page's for a while, and the new one then runs short
export function release(R){try{R.setAnimationLoop(null);R.dispose();R.forceContextLoss()}catch(e){}}
