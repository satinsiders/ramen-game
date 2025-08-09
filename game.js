import { sfx } from './sfx.js';

export function initGame(){
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const menu = document.getElementById('menu');
  const startBtn = document.getElementById('startBtn');
  const howBtn = document.getElementById('howBtn');
  const retryTop = document.getElementById('retryTop');
  const goodEl = document.getElementById('goodCount');
  const badEl = document.getElementById('badCount');

  let W = 0, H = 0, DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const GROUND_H = 60; // ground thickness

  const state = {
    running: false,
    good: 0,
    bad: 0,
    t: 0,
    spawnTimer: 0,
    objects: [],
    pot: { x: 200, y: 0, w: 120, h: 42, vx: 0 },
    keys: { left:false, right:false },
  };

  // --- EASING & HELPERS (NEW) ---
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a,b,t)=>a+(b-a)*t;
  const easeOutCubic = t => 1 - Math.pow(1-t, 3);
  const easeInOutQuad = t => (t<.5)? 2*t*t : 1 - Math.pow(-2*t+2,2)/2;
  const TAU = Math.PI*2;

  // tiny frame ticker for one-shot tweens
  const Tweens = [];
  function tween({from=0,to=1,dur=400,ease=easeOutCubic,onUpdate=()=>{},onDone=()=>{}}){
  const t0 = performance.now();
  Tweens.push(function step(now){
      const t = clamp((now - t0)/dur, 0, 1);
      onUpdate( lerp(from, to, ease(t)) );
      if(t>=1) { onDone(); return false; }
      return true;
  });
  }
  // call every frame
  function runTweens(now){
  for(let i=Tweens.length-1;i>=0;i--){
      if(!Tweens[i](now)) Tweens.splice(i,1);
  }
  }


  function resize(){
    const rect = canvas.getBoundingClientRect();
    W = Math.max(480, rect.width|0);
    H = Math.max(420, rect.height|0);
    canvas.width = (W * DPR)|0;
    canvas.height = (H * DPR)|0;
    ctx.setTransform(DPR,0,0,DPR,0,0);
    state.pot.y = H - GROUND_H - state.pot.h + 8;
  }
  window.addEventListener('resize', resize, {passive:true});
  resize();

  // Ingredient definitions
  const GOODS = ['egg','onion','cheese','mushroom','fishcake','spam'];
  const BADS = ['poop','wood','sock','battery'];

  const EMOJI = {
  egg:'🥚', onion:'🧅', cheese:'🧀', mushroom:'🍄', fishcake:'🍢', spam:'🍖',
  poop:'💩', wood:'🪵', sock:'🧦', battery:'🔋'
};

  function rand(min,max){ return Math.random()*(max-min)+min; }
  function choice(arr){ return arr[(Math.random()*arr.length)|0]; }

  function spawn(){
    const isGood = Math.random() < 0.65; // 65% good
    const kind = isGood ? choice(GOODS) : choice(BADS);
    const size = rand(48, 84);
    const obj = {
      kind, isGood, x: rand(30, W-30), y: -size, vy: rand(90, 150), rot: rand(-0.02,0.02), r:0, size
    };
    state.objects.push(obj);
  }

  function drawBackground(){
    // ground
    const gTop = H - GROUND_H;
    const grd = ctx.createLinearGradient(0, gTop, 0, H);
    grd.addColorStop(0, '#fcd566');
    grd.addColorStop(1, '#f6b83f');
    ctx.fillStyle = grd; ctx.fillRect(0,gTop,W,H);

    // ramen pattern (noodly waves)
    ctx.save();
    ctx.strokeStyle = '#d79b00';
    ctx.lineWidth = 3;
    ctx.globalAlpha = .25;
    for(let y=gTop+10; y<H; y+=12){
      ctx.beginPath();
      for(let x=0; x<=W; x+=20){
        const ny = y + Math.sin((x + state.t*0.3)/20)*2;
        ctx.lineTo(x, ny);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPot(p){
    const {x,y,w,h} = p;
    ctx.save();
    ctx.translate(x,y);
    // body
    ctx.fillStyle = 'rgba(255,208,0,1)';
    ctx.strokeStyle = '#a67500';
    ctx.lineWidth = 3;
    roundRect(ctx, -w/2, 0, w, h, 14, true, true);
    // rim
    ctx.fillStyle = '#ffe780';
    roundRect(ctx, -w/2, -8, w, 16, 10, true, true);
    // handles
    ctx.fillStyle = '#ffcf33';
    roundRect(ctx, -w/2-18, 8, 22, 10, 5, true, true);
    roundRect(ctx,  w/2-4,  8, 22, 10, 5, true, true);
    // cute face
    ctx.fillStyle = '#2b2d42';
    ctx.beginPath(); ctx.arc(-18, 18, 4, 0, Math.PI*2); ctx.arc(18, 18, 4, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#2b2d42';
    ctx.beginPath(); ctx.arc(0, 24, 10, 0, Math.PI); ctx.stroke();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r, fill, stroke){
    if (w < 2*r) r = w/2; if (h < 2*r) r = h/2;
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.arcTo(x+w, y, x+w, y+h, r);
    ctx.arcTo(x+w, y+h, x, y+h, r);
    ctx.arcTo(x, y+h, x, y, r);
    ctx.arcTo(x, y, x+w, y, r);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

 function drawIngredient(o){
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.rotate(o.r);

  const emoji = EMOJI[o.kind] || '🍜';
  // Make the font a bit larger than 'size' so it feels chunky
  const fontPx = Math.round(o.size * 1.2);
  ctx.font = `${fontPx}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji"`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // A slight shadow so emojis pop on bright backgrounds
  ctx.shadowColor = 'rgba(0,0,0,0.12)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;

  ctx.fillText(emoji, 0, 0);
  ctx.restore();
}


  function update(dt){
    const pot = state.pot;
    // Move pot
    const speed = 500; // px/s
    pot.x += pot.vx * dt * speed;
    pot.x = Math.max(pot.w/2 + 6, Math.min(W - pot.w/2 - 6, pot.x));

    // spawn
    state.spawnTimer -= dt;
    if(state.spawnTimer <= 0){
      spawn();
      state.spawnTimer = rand(0.35, 0.85);
    }

    // update objects
    for(let i=state.objects.length-1;i>=0;i--){
      const o = state.objects[i];
      o.vy += 220*dt; // gravity
      o.y += o.vy*dt;
      o.r += o.rot;

      // ground touch
      if(o.y > H - GROUND_H - 2){
        state.objects.splice(i,1);
        sfx.miss();
        continue;
      }
      // collision with pot
      const px = pot.x, py = pot.y, pw=pot.w, ph=pot.h;
      if (o.y+o.size*0.3 >= py && o.y - o.size*0.3 <= py+ph && Math.abs(o.x - px) <= (pw*0.45)){
        state.objects.splice(i,1);
        if(o.isGood){
          state.good++; sfx.catchGood();
        }else{
          state.bad++; sfx.catchBad();
        }
      }
    }
  }

  function draw(){
    ctx.clearRect(0,0,W,H);
    // sky decorations
    ctx.save();
    for(let i=0;i<6;i++){
      const x = (i*180 + (state.t*10)%180) % (W+220) - 110;
      const y = 80 + (i%2)*30;
      const r1 = 30 + (i%3)*10;
      const grd = ctx.createRadialGradient(x,y,10,x,y,r1);
      grd.addColorStop(0, 'rgba(255,255,255,0.9)'); grd.addColorStop(1,'rgba(255,255,255,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(x,y,r1,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();

    drawBackground();
    // objects
    state.objects.forEach(drawIngredient);
    // pot
    drawPot(state.pot);

    // UI update
    goodEl.textContent = state.good;
    badEl.textContent = state.bad;
  }

  let last=0;
  function loop(ts){
    if(!state.running){ requestAnimationFrame(loop); return; }
    if(!last) last = ts; const dt = Math.min(0.032, (ts-last)/1000); last = ts;
    state.t += dt*60;
    update(dt);
    draw();

    if(state.good >= 5){ endGame(true); }
    else if(state.bad >= 3){ endGame(false); }

    requestAnimationFrame(loop);
  }

  function startGame(){
    state.running = true; state.good=0; state.bad=0; state.objects.length=0; state.spawnTimer=0.2; last=0;
    overlay.style.display='none'; sfx.start();
  }
  function endGame(win){
    state.running=false; draw();
    overlay.style.display='flex';
    menu.innerHTML = `
      <h2 class="title">${win? "Yay! Ramen's ready 🍜✨" : "Oh no… the broth’s ruined 😭"}</h2>
      <p class="subtitle">${win? 'You caught enough good ingredients. Time to slurp!' : 'Too many unfit ingredients fell into the pot. Try again!'}<br>
      <b>${state.good}</b> good • <b>${state.bad}</b> yuck</p>
      <div class="cta"><button class="btn" id="again">↻ Play Again</button> <button class="btn" id="howBtn2">How to play</button></div>
    `;
    (win? sfx.win : sfx.lose)();
    document.getElementById('again').onclick = () => { startGame(); };
    document.getElementById('howBtn2').onclick = showHow;
  }

  function showHow(){
    menu.innerHTML = `
      <h2 class="title">How to play</h2>
      <ol style="text-align:left; line-height:1.5;">
        <li>Use <b>← →</b> or <b>A/D</b> keys. On mobile, <b>drag</b> the bottom area.</li>
        <li>Catch tasty ingredients with the <b>yellow ramen pot</b>.</li>
        <li>Avoid unfit items like <b>poop(💩)</b> and <b>wood chips(🪵)</b>.</li>
        <li>Get <b>5 good</b> before <b>3 yuck</b> to win.</li>
      </ol>
      <div class="cta"><button class="btn" id="startBtn2">Start ▶</button></div>
      <div class="legend">
        <div class="chip">✅ Good: egg 🥚, green onion 🧅, cheese 🧀, mushroom 🍄, fish cake 🍢, spam 🍖</div>
        <div class="chip">❌ Bad: poop 💩, wood chips 🪵, dirty sock 🧦, battery 🔋</div>
      </div>
    `;
    document.getElementById('startBtn2').onclick = startGame;
  }

  // Inputs
  window.addEventListener('keydown', (e)=>{
    if(e.key === 'ArrowLeft' || e.key.toLowerCase()==='a'){ state.keys.left=true; state.pot.vx = -1; }
    if(e.key === 'ArrowRight'|| e.key.toLowerCase()==='d'){ state.keys.right=true; state.pot.vx =  1; }
    if(e.key.toLowerCase()==='r'){ resetToMenu(); }
  });
  window.addEventListener('keyup', (e)=>{
    if(e.key === 'ArrowLeft' || e.key.toLowerCase()==='a'){ state.keys.left=false; if(!state.keys.right) state.pot.vx=0; else state.pot.vx=1; }
    if(e.key === 'ArrowRight'|| e.key.toLowerCase()==='d'){ state.keys.right=false; if(!state.keys.left) state.pot.vx=0; else state.pot.vx=-1; }
  });

  // Mouse / touch drag near ground controls
  function pointerToCanvasX(clientX){
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left; return Math.max(0, Math.min(W, x));
  }
  let dragging=false;
  canvas.addEventListener('pointerdown', (e)=>{
    if(e.pointerType==='mouse' && e.button!==0) return;
    const y = e.clientY - canvas.getBoundingClientRect().top;
    if(y > H - 140){ dragging=true; state.pot.x = pointerToCanvasX(e.clientX); }
  });
  window.addEventListener('pointermove', (e)=>{
    if(!dragging) return; state.pot.x = pointerToCanvasX(e.clientX);
  });
  window.addEventListener('pointerup', ()=> dragging=false);

  // Buttons
  startBtn.onclick = startGame;
  howBtn.onclick = showHow;
  retryTop.onclick = resetToMenu;
  function resetToMenu(){ state.running=false; overlay.style.display='flex'; showHow(); }

  // Initial pot position
  state.pot.x = W/2;

  // Start loop
  requestAnimationFrame(loop);
}