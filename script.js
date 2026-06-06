/**
 * ============================================================
 *  7 MESES DE AMOR — script.js
 *  Romántico · Cinematográfico · Emocional
 * ============================================================
 */

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const clamp = (v, mn, mx) => Math.max(mn, Math.min(mx, v));
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const PI2 = Math.PI * 2;

/* ============================================================
   DOM
============================================================ */
const loadingScreen  = $('#loading-screen');
const mainScene      = $('#main-scene');
const messagePanel   = $('#message-panel');
const msgStarsCanvas = $('#msg-stars-canvas');
const loadingBar     = $('.loading-bar');
const galaxyCanvas   = $('#galaxy-canvas');
const tunnelCanvas   = $('#tunnel-canvas');
const musicBtn       = $('#music-btn');
const bgMusic        = $('#bg-music');
const backBtn        = $('#back-btn');
const worldEls       = $$('.world');

const fadeOverlay = document.createElement('div');
fadeOverlay.id = 'fade-overlay';
document.body.appendChild(fadeOverlay);

/* ============================================================
   AUDIO
============================================================ */
let musicOn = false;
bgMusic.volume = 0;

function attemptAutoplay() {
  bgMusic.play().then(() => { musicOn = true; fadeMusicIn(); updateMusicBtn(); })
    .catch(() => {
      const resume = () => {
        bgMusic.play().then(() => { musicOn = true; fadeMusicIn(); updateMusicBtn();
          document.removeEventListener('click', resume);
          document.removeEventListener('touchstart', resume);
        }).catch(() => {});
      };
      document.addEventListener('click', resume);
      document.addEventListener('touchstart', resume);
    });
}

function fadeMusicIn(duration = 3000) {
  const step = 50, target = 0.42, inc = (target / duration) * step;
  const t = setInterval(() => { bgMusic.volume = Math.min(bgMusic.volume + inc, target); if (bgMusic.volume >= target) clearInterval(t); }, step);
}
function fadeMusicOut(duration = 800) {
  const step = 50, dec = (bgMusic.volume / duration) * step;
  const t = setInterval(() => { bgMusic.volume = Math.max(bgMusic.volume - dec, 0); if (bgMusic.volume <= 0) { bgMusic.pause(); clearInterval(t); } }, step);
}
function updateMusicBtn() {
  musicBtn.querySelector('.music-on').classList.toggle('hidden', !musicOn);
  musicBtn.querySelector('.music-off').classList.toggle('hidden', musicOn);
}
musicBtn.addEventListener('click', () => {
  if (musicOn) { fadeMusicOut(); musicOn = false; }
  else { bgMusic.play().then(() => { musicOn = true; fadeMusicIn(800); }); }
  updateMusicBtn();
});

/* ============================================================
   TUNNEL INTRO
============================================================ */
(function initTunnel() {
  const canvas = tunnelCanvas;
  const ctx = canvas.getContext('2d');
  let W, H, cx, cy, particles = [], speed = 0, progress = 0, introRunning = true, raf;
  const COLORS = ['#ff6b9d','#ffd700','#7ec8e3','#ffffff','#ffaad4','#b8e0ff'];
  const COUNT = 320;

  function resize() { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; cx = W/2; cy = H/2; }
  function makeParticle() { return { angle: rand(0,PI2), r: rand(2, Math.max(W,H)*0.55), color: COLORS[randInt(0,COLORS.length-1)], size: rand(0.8,2.2), speed: rand(0.4,1.2) }; }
  function initParticles() { particles = Array.from({length:COUNT}, makeParticle); }

  function drawTunnel() {
    if (!introRunning) return;
    raf = requestAnimationFrame(drawTunnel);
    speed = Math.min(speed + 0.003, 1.0);
    ctx.fillStyle = `rgba(0,0,0,${0.18 + speed * 0.25})`;
    ctx.fillRect(0, 0, W, H);
    const baseSpd = 2 + speed * 14;
    particles.forEach((p, i) => {
      const px = cx + Math.cos(p.angle) * p.r;
      const py = cy + Math.sin(p.angle) * p.r;
      const tailLen = (0.12 + speed * 0.35) * p.r;
      const px2 = cx + Math.cos(p.angle) * (p.r + tailLen);
      const py2 = cy + Math.sin(p.angle) * (p.r + tailLen);
      const alpha = clamp(p.r / (Math.max(W,H) * 0.5), 0, 1);
      const grad = ctx.createLinearGradient(px2, py2, px, py);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(1, p.color + Math.floor(alpha*200).toString(16).padStart(2,'0'));
      ctx.beginPath(); ctx.moveTo(px2,py2); ctx.lineTo(px,py);
      ctx.strokeStyle = grad; ctx.lineWidth = p.size*(0.8+speed*0.5); ctx.stroke();
      p.r -= baseSpd * p.speed;
      if (p.r < 1) particles[i] = makeParticle();
    });
    progress = Math.min(progress + 0.7, 100);
    loadingBar.style.width = progress + '%';
    if (progress >= 100 && speed >= 0.9) { setTimeout(transitionToMain, 600); introRunning = false; }
  }

  function transitionToMain() {
    cancelAnimationFrame(raf);
    loadingScreen.style.transition = 'opacity 1s ease';
    loadingScreen.style.opacity = '0';
    setTimeout(() => {
      loadingScreen.classList.add('hidden');
      mainScene.classList.remove('hidden');
      initGalaxy();
      initWorldsOrbit();
      attemptAutoplay();
    }, 1000);
  }

  window.addEventListener('resize', () => { resize(); initParticles(); });
  resize(); initParticles(); drawTunnel();
})();

/* ============================================================
   GALAXY SCENE
============================================================ */
let galaxyCtx, gW, gH;
let stars = [], heartParticles = [], shootingStars = [];
let heartPulse = 0;

function initGalaxy() {
  const canvas = galaxyCanvas;
  galaxyCtx = canvas.getContext('2d');
  function resize() { gW = canvas.width = window.innerWidth; gH = canvas.height = window.innerHeight; buildStars(); buildHeartParticles(); }
  window.addEventListener('resize', resize);
  resize();
  galaxyLoop();
}

function buildStars() {
  stars = [];
  const count = Math.floor((gW * gH) / 3500);
  for (let i = 0; i < count; i++) {
    stars.push({ x: rand(0,gW), y: rand(0,gH), r: rand(0.3,1.6), alpha: rand(0.2,0.9), twinkle: rand(0.005,0.025), phase: rand(0,PI2), color: Math.random()>0.8?'#ffaad4':Math.random()>0.7?'#b8e0ff':'#ffffff' });
  }
}

function heartPoint(t) {
  return { x: 16*Math.pow(Math.sin(t),3), y: -(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)) };
}

function buildHeartParticles() {
  heartParticles = [];
  const scale = Math.min(gW,gH)*0.028, cx = gW/2, cy = gH/2;
  const COLORS = ['#ff6b9d','#ff4d84','#ff8fb3','#ffd0e0','#ff2d6f','#ffaad4','#ffc2d4','#ffffff'];
  for (let i = 0; i < 600; i++) {
    const t = rand(0,PI2), p = heartPoint(t + rand(-0.4,0.4)*0.15);
    heartParticles.push({ tx: cx+(p.x+rand(-0.5,0.5))*scale, ty: cy+(p.y+rand(-0.5,0.5))*scale, x: cx+rand(-gW*0.2,gW*0.2), y: cy+rand(-gH*0.2,gH*0.2), r: rand(1.0,2.5), color: COLORS[randInt(0,COLORS.length-1)], alpha: rand(0.6,1.0), baseAlpha: rand(0.6,1.0), phase: rand(0,PI2), twinkle: rand(0.02,0.06) });
  }
}

function galaxyLoop() {
  requestAnimationFrame(galaxyLoop);
  const ctx = galaxyCtx;
  heartPulse += 0.018;
  const bg = ctx.createRadialGradient(gW/2,gH/2,0,gW/2,gH/2,Math.max(gW,gH)*0.7);
  bg.addColorStop(0,'#0d0515'); bg.addColorStop(0.4,'#06030d'); bg.addColorStop(1,'#020108');
  ctx.fillStyle = bg; ctx.fillRect(0,0,gW,gH);
  const neb = ctx.createRadialGradient(gW/2,gH/2,0,gW/2,gH/2,Math.min(gW,gH)*0.4);
  neb.addColorStop(0,'rgba(80,5,30,0.18)'); neb.addColorStop(0.5,'rgba(40,5,60,0.10)'); neb.addColorStop(1,'transparent');
  ctx.fillStyle = neb; ctx.fillRect(0,0,gW,gH);
  stars.forEach(s => { s.phase+=s.twinkle; ctx.beginPath(); ctx.arc(s.x,s.y,s.r,0,PI2); ctx.globalAlpha=s.alpha*(0.5+0.5*Math.sin(s.phase)); ctx.fillStyle=s.color; ctx.fill(); ctx.globalAlpha=1; });
  if (Math.random()<0.004) shootingStars.push({ x:rand(0,gW), y:rand(0,gH*0.5), len:rand(80,180), angle:rand(Math.PI*0.1,Math.PI*0.45), spd:rand(8,16), alpha:0.9, fade:rand(0.015,0.03) });
  shootingStars = shootingStars.filter(s=>s.alpha>0);
  shootingStars.forEach(s => { ctx.save(); ctx.globalAlpha=s.alpha; const g=ctx.createLinearGradient(s.x,s.y,s.x+Math.cos(s.angle)*s.len,s.y+Math.sin(s.angle)*s.len); g.addColorStop(0,'#ffffff'); g.addColorStop(1,'transparent'); ctx.beginPath(); ctx.moveTo(s.x,s.y); ctx.lineTo(s.x+Math.cos(s.angle)*s.len,s.y+Math.sin(s.angle)*s.len); ctx.strokeStyle=g; ctx.lineWidth=1.5; ctx.stroke(); ctx.restore(); s.x+=Math.cos(s.angle)*s.spd; s.y+=Math.sin(s.angle)*s.spd; s.alpha-=s.fade; });
  const pulseScale = 1+0.04*Math.sin(heartPulse*1.4), cx2=gW/2, cy2=gH/2;
  heartParticles.forEach(p => { p.x+=(p.tx-p.x)*0.025; p.y+=(p.ty-p.y)*0.025; const px=cx2+(p.x-cx2)*pulseScale, py=cy2+(p.y-cy2)*pulseScale; p.phase+=p.twinkle; const a=p.baseAlpha*(0.55+0.45*Math.sin(p.phase)); const gr=ctx.createRadialGradient(px,py,0,px,py,p.r*3.5); gr.addColorStop(0,p.color); gr.addColorStop(1,'transparent'); ctx.beginPath(); ctx.arc(px,py,p.r*3.5,0,PI2); ctx.fillStyle=gr; ctx.globalAlpha=a*0.35; ctx.fill(); ctx.beginPath(); ctx.arc(px,py,p.r,0,PI2); ctx.fillStyle=p.color; ctx.globalAlpha=a; ctx.fill(); ctx.globalAlpha=1; });
  const hg=ctx.createRadialGradient(cx2,cy2,0,cx2,cy2,120*(1+0.06*Math.sin(heartPulse))); hg.addColorStop(0,'rgba(255,100,140,0.22)'); hg.addColorStop(0.5,'rgba(180,0,80,0.08)'); hg.addColorStop(1,'transparent'); ctx.fillStyle=hg; ctx.fillRect(0,0,gW,gH);
  if (Math.random()<0.06) { const a=rand(0,PI2),d=rand(30,110),ex=cx2+Math.cos(a)*d,ey=cy2+Math.sin(a)*d,exG=ctx.createRadialGradient(ex,ey,0,ex,ey,rand(4,10)); exG.addColorStop(0,'rgba(255,220,230,0.9)'); exG.addColorStop(1,'transparent'); ctx.beginPath(); ctx.arc(ex,ey,rand(4,10),0,PI2); ctx.fillStyle=exG; ctx.globalAlpha=rand(0.3,0.7); ctx.fill(); ctx.globalAlpha=1; }
}

/* ============================================================
   WORLDS ORBITAL — usando left/top para no conflictuar con
   la animación CSS worldAppear que usa transform
============================================================ */
function initWorldsOrbit() {
  const isMobile = window.innerWidth < 600;

  const configs = [
    { radius: isMobile ? 130 : 300, speed: 28, startDeg:   0, size: isMobile ? 58 : 86 },
    { radius: isMobile ? 170 : 390, speed: 38, startDeg:  72, size: isMobile ? 52 : 76 },
    { radius: isMobile ? 210 : 470, speed: 50, startDeg: 144, size: isMobile ? 56 : 82 },
    { radius: isMobile ? 150 : 340, speed: 44, startDeg: 216, size: isMobile ? 50 : 74 },
    { radius: isMobile ? 190 : 430, speed: 34, startDeg: 288, size: isMobile ? 54 : 84 },
  ];

  // Centro de la pantalla
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;

  worldEls.forEach((el, idx) => {
    const cfg = configs[idx] || configs[0];

    // Tamaño fijo directo
    el.style.width  = cfg.size + 'px';
    el.style.height = cfg.size + 'px';

    // Quitar margin que dependía de CSS var
    el.style.marginLeft = '0';
    el.style.marginTop  = '0';

    // Posición absoluta respecto al documento (no al container)
    // El container #worlds-container está centrado con translate(-50%,-50%)
    // así que los mundos ya salen del centro. Usamos left/top offset desde ahí.

    let startTime = null;
    // Esperar a que termine la animación de aparición antes de orbitar
    const appearDelay = 400 + idx * 180;

    setTimeout(() => {
      // Quitar la animación CSS para que no interfiera con el posicionamiento
      el.style.animation = 'none';
      el.style.opacity   = '1';

      function tick(ts) {
        if (!startTime) startTime = ts;
        const elapsed = (ts - startTime) / 1000;
        const angle = ((cfg.startDeg + (elapsed / cfg.speed) * 360) % 360) * (Math.PI / 180);

        // Posición relativa al centro del container (que ya está en cx,cy)
        const x = Math.cos(angle) * cfg.radius;
        const y = Math.sin(angle) * cfg.radius * 0.52;

        // Centrar el planeta en su posición
        el.style.left = (x - cfg.size / 2) + 'px';
        el.style.top  = (y - cfg.size / 2) + 'px';

        const depth = 0.82 + 0.18 * ((Math.sin(angle) + 1) / 2);
        el.style.zIndex = Math.round(depth * 30);

        requestAnimationFrame(tick);
      }

      requestAnimationFrame(tick);
    }, appearDelay);

    el.addEventListener('click', () => openMessage(el.dataset.world));
  });
}

/* ============================================================
   MESSAGE PANEL
============================================================ */
let msgStarsRaf;

function openMessage(worldNum) {
  fadeOverlay.classList.add('fade-in');
  setTimeout(() => {
    mainScene.classList.add('hidden');
    messagePanel.classList.remove('hidden');
    messagePanel.scrollTop = 0;
    $$('.message-card').forEach(c => c.classList.add('hidden'));
    const card = $(`#msg-${worldNum}`);
    if (card) { card.classList.remove('hidden'); setTimeout(() => card.classList.add('show'), 60); }
    fadeOverlay.classList.remove('fade-in');
    fadeOverlay.classList.add('fade-out');
    requestAnimationFrame(() => messagePanel.classList.add('visible'));
    initMsgStars();
  }, 500);
}

function closeMessage() {
  fadeOverlay.classList.add('fade-in');
  fadeOverlay.classList.remove('fade-out');
  setTimeout(() => {
    messagePanel.classList.remove('visible');
    $$('.message-card').forEach(c => c.classList.remove('show'));
    setTimeout(() => {
      messagePanel.classList.add('hidden');
      mainScene.classList.remove('hidden');
      fadeOverlay.classList.remove('fade-in');
      fadeOverlay.classList.add('fade-out');
      stopMsgStars();
    }, 300);
  }, 500);
}

backBtn.addEventListener('click', closeMessage);

function initMsgStars() {
  const canvas = msgStarsCanvas;
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  const stars2 = Array.from({length:120}, () => ({ x:rand(0,canvas.width), y:rand(0,canvas.height), r:rand(0.3,1.2), alpha:rand(0.1,0.5), phase:rand(0,PI2), speed:rand(0.008,0.022) }));
  function loop() { msgStarsRaf=requestAnimationFrame(loop); ctx.clearRect(0,0,canvas.width,canvas.height); stars2.forEach(s=>{s.phase+=s.speed;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,PI2);ctx.globalAlpha=s.alpha*(0.5+0.5*Math.sin(s.phase));ctx.fillStyle='#ffffff';ctx.fill();ctx.globalAlpha=1;}); }
  loop();
}

function stopMsgStars() {
  cancelAnimationFrame(msgStarsRaf);
  msgStarsCanvas.getContext('2d').clearRect(0,0,msgStarsCanvas.width,msgStarsCanvas.height);
}

document.addEventListener('keydown', e => { if (e.key==='Escape' && !messagePanel.classList.contains('hidden')) closeMessage(); });

let resizeTimer;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer=setTimeout(()=>{ if(galaxyCtx){gW=galaxyCanvas.width=window.innerWidth;gH=galaxyCanvas.height=window.innerHeight;buildStars();buildHeartParticles();} },250); });