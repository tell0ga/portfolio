(() => {
  const canvas = document.querySelector('#about-ragdoll');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const portrait = new Image();
  portrait.src = 'assets/Marioneta%20digital%20modular%2C%20piezas%20recortadas.png';
  portrait.onload = () => { if (points) draw(); };
  let width, height, scale, points, links, held = null, pointer, frame, last = 0, visible = false;
  const sourceJoints = [[426,300],[426,620],[263,695],[602,695],[207,880],[637,880],[201,1130],[655,1130],[426,1040],[337,1155],[522,1155],[304,1390],[543,1390],[286,1650],[554,1650],[426,1190],[220,1710],[620,1710]];
  const pose = sourceJoints.map(([x,y])=>[(x-426)*.2,(y-980)*.2]);
  const bones = [[0,1],[1,2],[1,3],[2,3],[2,4],[4,6],[3,5],[5,7],[1,8],[2,8],[3,8],[8,9],[8,10],[9,10],[9,11],[11,13],[10,12],[12,14],[8,15],[9,15],[10,15],[13,16],[14,17]];
  // Internal braces keep the neck upright and give the torso more rigidity.
  const braces = [[0,2],[0,3],[2,9],[3,10]];
  const hitAreas = [];
  let activePointer = null;
  let grabOffset;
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
    hitAreas.length = 0;
    if(portrait.complete && portrait.naturalWidth) {
      const piece=(a,b,[x,y,w,h],[sx,sy,ex,ey],crossScale)=>{
        const p=points[a],q=points[b];
        const sourceAngle=Math.atan2(ey-sy,ex-sx);
        const targetAngle=Math.atan2(q.y-p.y,q.x-p.x);
        const stretch=Math.hypot(q.x-p.x,q.y-p.y)/Math.hypot(ex-sx,ey-sy);
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(targetAngle);ctx.scale(stretch,crossScale*scale);ctx.rotate(-sourceAngle);ctx.translate(-sx,-sy);
        const path = new Path2D();
        path.rect(x,y,w,h);
        hitAreas.push({ a, b, path, transform: ctx.getTransform() });
        ctx.clip(path);
        ctx.drawImage(portrait,x,y,w,h,x,y,w,h);ctx.restore();
      };
      // Separate overlapping paper silhouettes; joints have no visible hardware.
      piece(13,16,[975,815,244,184],[1159,867,1030,945],.19);
      piece(14,17,[1263,815,255,194],[1326,867,1440,945],.19);
      piece(11,13,[530,750,182,262],[628,774,628,973],.26);
      piece(12,14,[755,750,184,262],[845,774,845,973],.26);
      piece(9,11,[40,750,203,262],[149,779,132,972],.26);
      piece(10,12,[282,750,200,262],[380,779,385,972],.26);
      piece(8,15,[1050,137,398,288],[1240,177,1245,386],.19);
      piece(4,6,[849,440,133,300],[916,470,908,709],.22);
      piece(5,7,[1195,440,137,300],[1254,470,1266,710],.22);
      piece(2,4,[123,440,175,255],[240,472,182,661],.22);
      piece(3,5,[462,440,184,255],[518,472,584,661],.22);
      piece(1,8,[594,8,352,416],[773,53,773,385],.24);
      piece(1,0,[102,0,357,434],[278,389,278,182],.30);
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
        if (held !== null) {
          const point = points[held];
          const restX = width / 2 + pose[held][0] * scale;
          const restY = height * .43 + pose[held][1] * scale;
          // Soften the drag at the edges instead of pinning a joint to the corner.
          const reachX = width * .23;
          const reachY = height * .10;
          const targetX = restX + reachX * Math.tanh((pointer.x - restX) / reachX);
          const targetY = restY + reachY * Math.tanh((pointer.y - restY) / reachY);
          point.x += (targetX - point.x) * .28;
          point.y += (targetY - point.y) * .28;
        }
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
          pelvis.y+=(neck.y+84*scale-pelvis.y)*.02;
        }
      }
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function start(){if(frame==null&&visible&&!document.hidden)frame=requestAnimationFrame(tick);}
  function locate(e){const b=canvas.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top};}
  canvas.addEventListener('pointerdown',e=>{
    if (activePointer !== null || e.button !== 0) return;
    const position = locate(e);
    const pixelX = position.x * canvas.width / width;
    const pixelY = position.y * canvas.height / height;
    for (let i = hitAreas.length - 1; i >= 0; i--) {
      const { a, b, path, transform } = hitAreas[i];
      ctx.save();
      ctx.setTransform(transform);
      const hit = ctx.isPointInPath(path, pixelX, pixelY);
      ctx.restore();
      if (!hit) continue;
      const distance = index => Math.hypot(points[index].x-position.x, points[index].y-position.y);
      held = b === 0 || distance(b) < distance(a) ? b : a;
      break;
    }
    if (held === null) return;
    activePointer = e.pointerId;
    grabOffset = { x: points[held].x-position.x, y: points[held].y-position.y };
    pointer = { x: points[held].x, y: points[held].y };
    canvas.setPointerCapture(e.pointerId);
    document.querySelector('.ragdoll-hint').hidden = true;
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== activePointer || held === null) return;
    const position = locate(e);
    pointer = { x: position.x + grabOffset.x, y: position.y + grabOffset.y };
  });
  function release(e) {
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    held = null;
    points.forEach(p => { p.px = p.x; p.py = p.y; });
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, release);
  }
  canvas.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='r')reset();});
  document.querySelector('.ragdoll-reset').addEventListener('click',reset);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start();}).observe(canvas);
  document.addEventListener('visibilitychange',start);
  resize();
})();
