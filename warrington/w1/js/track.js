// Track geometry: where am I along the lap, and what am I driving on.
export class Track{
  constructor(D){this.D=D;this.n=D.n;this.len=D.len;const n=D.n;this.nx=[];this.ny=[];this.ds=D.len/n;
    for(let i=0;i<n;i++){const a=(i+n-2)%n,b=(i+2)%n,tx=D.x[b]-D.x[a],ty=D.y[b]-D.y[a],h=Math.hypot(tx,ty);this.nx.push(-ty/h);this.ny.push(tx/h)}}
  // nearest centre-line position; hint keeps it on the right piece of track
  find(x,y,hint){const D=this.D,n=this.n;let bi=0,bd=1e9;const scan=(i)=>{const j=((i%n)+n)%n,d=(D.x[j]-x)**2+(D.y[j]-y)**2;if(d<bd){bd=d;bi=j}};
    if(hint==null)for(let i=0;i<n;i++)scan(i);else for(let k=-14;k<=14;k++)scan(Math.floor(hint)+k);
    const nx=this.nx[bi],ny=this.ny[bi],dx=x-D.x[bi],dy=y-D.y[bi];return{i:bi+(dx*ny-dy*nx)/this.ds,off:dx*nx+dy*ny}}
  at(A,s){const n=this.n,i=Math.floor(s),f=s-i,a=((i%n)+n)%n;return A[a]*(1-f)+A[(a+1)%n]*f}
  pos(s,o=0){return{x:this.at(this.D.x,s)+this.at(this.nx,s)*o,y:this.at(this.D.y,s)+this.at(this.ny,s)*o}}
  heading(s){return Math.atan2(-this.at(this.nx,s),this.at(this.ny,s))}
}
