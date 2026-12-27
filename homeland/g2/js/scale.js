// On a big window the menu and head-up display are drawn larger (see [data-big] in index.html). Phones are never touched.
const st=document.getElementById('stage');
new ResizeObserver(()=>{const w=st.clientWidth,h=st.clientHeight,big=w>1100&&h>600;
  st.toggleAttribute('data-big',big);st.style.setProperty('--k',big?Math.max(1,Math.min(1.8,1+1.6*(Math.min(w/1100,h/620)-1))).toFixed(3):'1')}).observe(st);
