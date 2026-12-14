(() => {
  const canvas = document.querySelector('#about-ragdoll');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const portrait = new Image();
  portrait.src = 'assets/Retrato%20de%20hombre%20en%20collage%20de%20papel.png';
  portrait.onload = () => { if (points) draw(); };
  let width, height, scale, points, links, held = null, pointer, frame, last = 0, visible = false;
  const sourceJoints = [[426,300],[426,620],[263,695],[602,695],[207,850],[637,850],[201,1080],[655,1080],[426,990],[337,1030],[522,1030],[304,1370],[543,1405],[286,1680],[554,1680]];
  const pose = sourceJoints.map(([x,y])=>[(x-426)*.2,(y-980)*.2]);
  const bones = [[0,1],[1,2],[1,3],[2,3],[2,4],[4,6],[3,5],[5,7],[1,8],[2,8],[3,8],[8,9],[8,10],[9,10],[9,11],[11,13],[10,12],[12,14]];
  // Internal braces keep the neck upright and give the torso more rigidity.
  const braces = [[0,2],[0,3],[2,9],[3,10]];
  function reset() {
    held = null;
    points = pose.map(([x,y]) => ({x:width/2+x*scale,y:height*.43+y*scale,px:width/2+x*scale,py:height*.43+y*scale}));
    links = [...bones, ...braces].map(([a,b],i) => ({a,b,hidden:i>=bones.length,length:Math.hypot(points[a].x-points[b].x,points[a].y-points[b].y)}));
    draw();
  }
  function resize() {
    const box = canvas.getBoundingClientRect();
    width = box.width; height = box.height; scale = Math.min(width/310,height/510);
    const dpr = Math.min(devicePixelRatio || 1,2);
    canvas.width = width*dpr; canvas.height = height*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0); reset();
  }
  function draw() {
    ctx.clearRect(0,0,width,height);
    if(portrait.complete && portrait.naturalWidth) {
      const piece=(a,b,polygon)=>{
        const [sx,sy]=sourceJoints[a], [ex,ey]=sourceJoints[b];
        const p=points[a],q=points[b];
        const sourceAngle=Math.atan2(ey-sy,ex-sx);
        const targetAngle=Math.atan2(q.y-p.y,q.x-p.x);
        const stretch=Math.hypot(q.x-p.x,q.y-p.y)/(Math.hypot(ex-sx,ey-sy)*.2*scale);
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(targetAngle);ctx.scale(stretch,1);ctx.rotate(-sourceAngle);ctx.scale(.2*scale,.2*scale);ctx.translate(-sx,-sy);
        ctx.beginPath();polygon.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
        ctx.drawImage(portrait,0,0,853,1774);ctx.restore();
      };
      // Separate overlapping paper silhouettes; joints have no visible hardware.
      piece(11,13,[[185,1320],[430,1320],[430,1774],[150,1774]]);
      piece(12,14,[[415,1330],[660,1330],[710,1774],[415,1774]]);
      piece(9,11,[[250,960],[440,960],[435,1420],[185,1420]]);
      piece(10,12,[[415,960],[610,960],[660,1460],[415,1460]]);
      piece(4,6,[[147,810],[281,835],[252,1205],[144,1205]]);
      piece(5,7,[[577,830],[702,825],[713,1205],[600,1205]]);
      piece(2,4,[[208,610],[332,650],[277,865],[161,838]]);
      piece(3,5,[[535,630],[645,620],[699,839],[590,872]]);
      piece(1,8,[[333,570],[536,570],[591,975],[517,1018],[263,993],[275,749]]);
      piece(1,0,[[100,0],[750,0],[750,515],[565,640],[300,640],[100,498]]);
      return;
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // Flat paper pieces with slightly irregular cut edges and photo textures.
    for (const {a,b,hidden} of links) {
      if (hidden) continue;
      if ([2,3].includes(a) && b===8 || a===2 && b===3 || a===9 && b===10) continue;
      const p=points[a], q=points[b];
      const leg = a>=8;
      const torso=a===1&&b===8;
      if(a===0 || a===1&&!torso || a===8) continue;
      const length=Math.hypot(q.x-p.x,q.y-p.y);
      const w=(torso?76:leg?31:26)*scale;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(q.y-p.y,q.x-p.x)-Math.PI/2);
      ctx.beginPath();ctx.moveTo(-w*.48,-5*scale);ctx.lineTo(w*.44,-3*scale);
      ctx.lineTo(w*.51,length*.33);ctx.lineTo(w*.39,length+7*scale);
      ctx.lineTo(-w*.43,length+4*scale);ctx.lineTo(-w*.53,length*.57);ctx.closePath();
      ctx.fillStyle='#ded7c9';ctx.shadowColor='#0009';ctx.shadowBlur=5*scale;ctx.shadowOffsetX=2*scale;ctx.shadowOffsetY=3*scale;ctx.fill();
      ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;
      ctx.strokeStyle='#e5ded0';ctx.lineWidth=2*scale;ctx.stroke();ctx.clip();
      if(portrait.complete&&portrait.naturalWidth){
        const crop=leg?[286,455,110,115]:[160,275,115,130];
        ctx.drawImage(portrait,...crop,-w*.53,-5*scale,w*1.06,length+13*scale);
      }
      ctx.fillStyle=leg?'#cbc2b42b':'#eee5d023';
      for(let j=0;j<20;j++)ctx.fillRect(-w*.5+(j*17%29)/29*w,j/20*length,w,.45*scale);
      ctx.strokeStyle='#c2f442';ctx.lineWidth=.8*scale;
      if(torso){ctx.beginPath();ctx.moveTo(-w*.25,length*.34);ctx.lineTo(w*.26,length*.3);ctx.stroke();}
      ctx.restore();
    }
    points.forEach((p,i) => {
      if (i===0 && portrait.complete && portrait.naturalWidth) {
        // Render the original photograph directly; no generated facial features.
        const neck=points[1];
        const angle=Math.max(-.35,Math.min(.35,Math.atan2(p.x-neck.x,neck.y-p.y)));
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
        ctx.scale(scale,scale);
        // Layered photographic cutouts, keeping the original face pixels.
        const cutout=(sx,sy,sw,sh,x,y,w,h,rotation=0)=>{
          ctx.save();ctx.translate(x,y);ctx.rotate(rotation);
          ctx.beginPath();ctx.moveTo(-w*.48,-h*.5);ctx.lineTo(w*.44,-h*.47);
          ctx.lineTo(w*.51,h*.38);ctx.lineTo(w*.12,h*.52);ctx.lineTo(-w*.5,h*.43);ctx.closePath();ctx.clip();
          ctx.drawImage(portrait,sx,sy,sw,sh,-w/2,-h/2,w,h);ctx.restore();
        };
        cutout(201,105,137,150,0,-1,65,75,-.06);
        cutout(233,155,81,39,-6,4,58,27,-.11);
        cutout(273,159,44,35,20,1,39,31,.13);
        cutout(258,198,62,43,5,28,47,28,-.05);
        ctx.strokeStyle='#c2f442';ctx.lineWidth=1.15;
        ctx.beginPath();ctx.ellipse(20,1,23,19,.17,0,Math.PI*2);ctx.stroke();
        ctx.beginPath();ctx.ellipse(21,2,24,18,-.08,.3,Math.PI*1.95);ctx.stroke();
        ctx.beginPath();ctx.moveTo(-22,-29);ctx.lineTo(-24,-40);ctx.lineTo(-15,-34);ctx.lineTo(-10,-44);ctx.lineTo(-6,-32);ctx.lineTo(1,-39);ctx.lineTo(3,-27);ctx.stroke();
        ctx.strokeStyle='#fff';ctx.lineWidth=1.5;
        for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-26+i*6,18);ctx.lineTo(-24+i*6,22);ctx.stroke();}
        ctx.restore();return;
      }
      const radius=(i===0?25:i===8?5:4)*scale;
      const hand=i===6||i===7;
      ctx.fillStyle=hand?'#cfb4a1':'#c6bda9';ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#514c43';ctx.beginPath();ctx.arc(p.x,p.y,1.3*scale,0,Math.PI*2);ctx.fill();
    });
  }
  function tick(now) {
    frame=null;
    if (!visible || document.hidden) return;
    if (now-last>16) {
      last=now;
      points.forEach((p,i) => {
        const maxSpeed=7*scale;
        const vx=Math.max(-maxSpeed,Math.min(maxSpeed,(p.x-p.px)*.86)),vy=Math.max(-maxSpeed,Math.min(maxSpeed,(p.y-p.py)*.86));p.px=p.x;p.py=p.y;
        p.x+=vx;p.y+=vy;
        const returnStrength = held === null ? .0035 : .0005;
        p.x+=(width/2+pose[i][0]*scale-p.x)*returnStrength;
        p.y+=(height*.43+pose[i][1]*scale-p.y)*returnStrength;
        if (!reduced && held === null) p.y+=Math.sin(now*.001+i*.3)*.008;
      });
      for(let n=0;n<10;n++) {
        if(held!==null) { points[held].x=pointer.x;points[held].y=pointer.y; }
        links.forEach(({a,b,length}) => {
          const p=points[a],q=points[b],dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy)||1,f=(d-length)/d*.5;
          if(a!==held){p.x+=dx*f;p.y+=dy*f;} if(b!==held){q.x-=dx*f;q.y-=dy*f;}
        });
        // Keep the head above the torso instead of allowing complete flips.
        const head=points[0], neck=points[1], pelvis=points[8];
        if(held!==0){
          head.x+=(neck.x-head.x)*.045;
          head.y+=(neck.y-64*scale-head.y)*.06;
        }
        if(held!==8){
          pelvis.x+=(neck.x-pelvis.x)*.015;
          pelvis.y+=(neck.y+74*scale-pelvis.y)*.02;
        }
        points.forEach((p,i)=>{const margin=(i===0?78:28)*scale;p.x=Math.max(margin,Math.min(width-margin,p.x));p.y=Math.max(margin,Math.min(height-60*scale,p.y));});
      }
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function start(){if(frame==null&&visible&&!document.hidden)frame=requestAnimationFrame(tick);}
  function locate(e){const b=canvas.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top};}
  canvas.addEventListener('pointerdown',e=>{
    pointer=locate(e);let distance=70*scale;
    points.forEach((p,i)=>{const d=Math.hypot(p.x-pointer.x,p.y-pointer.y);if(d<distance){distance=d;held=i;}});
    if(held!==null){canvas.setPointerCapture(e.pointerId);document.querySelector('.ragdoll-hint').hidden=true;}
  });
  canvas.addEventListener('pointermove',e=>{if(held!==null)pointer=locate(e);});
  canvas.addEventListener('pointerup',()=>{held=null;points.forEach(p=>{p.px=p.x;p.py=p.y;});});
  canvas.addEventListener('pointercancel',()=>{held=null;});
  canvas.addEventListener('lostpointercapture',()=>{held=null;});
  canvas.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='r')reset();});
  document.querySelector('.ragdoll-reset').addEventListener('click',reset);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start();}).observe(canvas);
  document.addEventListener('visibilitychange',start);
  resize();
})();
