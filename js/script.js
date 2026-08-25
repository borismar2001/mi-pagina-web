/* =========================================================
   script.js — efectos interactivos de la página
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  initCircuitBackground();
  initCursorGlow();
  initScrollProgress();
  initScrollReveal();
  initActiveNav();
  initTypingTagline();
  initCardTilt();
  initOrbitParallax();
  initMobileMenu();
});

/* utilidad: ¿el dispositivo es principalmente táctil? */
const isTouchDevice = window.matchMedia('(hover: none), (pointer: coarse)').matches;

/* ---------------------------------------------------------
   1. Fondo animado: red de nodos tipo circuito en <canvas>
   --------------------------------------------------------- */
function initCircuitBackground(){
  const canvas = document.getElementById('circuit-bg');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  let w, h, points, animId;
  const CONNECT_DIST = 150;
  // más puntos en pantallas grandes, menos en móviles (menor costo de batería/CPU)
  const POINT_COUNT_DIVISOR = window.innerWidth < 700 ? 26000 : 14000;
  const MAX_POINTS = window.innerWidth < 700 ? 40 : 90;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize(){
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    const count = Math.min(MAX_POINTS, Math.floor((w * h) / POINT_COUNT_DIVISOR));
    points = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25
    }));
  }

  function step(){
    ctx.clearRect(0, 0, w, h);

    for(const p of points){
      p.x += p.vx; p.y += p.vy;
      if(p.x < 0 || p.x > w) p.vx *= -1;
      if(p.y < 0 || p.y > h) p.vy *= -1;
    }

    for(let i = 0; i < points.length; i++){
      for(let j = i + 1; j < points.length; j++){
        const a = points[i], b = points[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if(dist < CONNECT_DIST){
          ctx.strokeStyle = `rgba(79,216,255,${0.16 * (1 - dist / CONNECT_DIST)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    for(const p of points){
      ctx.fillStyle = 'rgba(79,216,255,0.55)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    if(!reduceMotion) animId = requestAnimationFrame(step);
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      cancelAnimationFrame(animId);
      resize();
      step();
    }, 200);
  });

  resize();
  step();
  if(reduceMotion) cancelAnimationFrame(animId); // dibuja un frame estático y detiene
}

/* ---------------------------------------------------------
   2. Glow que sigue al cursor
   --------------------------------------------------------- */
function initCursorGlow(){
  const glow = document.getElementById('cursor-glow');
  if(!glow || isTouchDevice) return;
  window.addEventListener('pointermove', (e) => {
    glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%,-50%)`;
  });
}

/* ---------------------------------------------------------
   3. Barra de progreso de scroll
   --------------------------------------------------------- */
function initScrollProgress(){
  const bar = document.getElementById('scroll-progress');
  if(!bar) return;
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = pct + '%';
  }, { passive: true });
}

/* ---------------------------------------------------------
   4. Revelado de secciones al hacer scroll (IntersectionObserver)
   --------------------------------------------------------- */
function initScrollReveal(){
  const targets = document.querySelectorAll('.reveal, .reveal-stagger');
  if(!targets.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  targets.forEach(t => observer.observe(t));
}

/* ---------------------------------------------------------
   5. Resaltar el enlace activo del menú superior según la sección visible
   --------------------------------------------------------- */
function initActiveNav(){
  const links = document.querySelectorAll('nav.toplinks a');
  if(!links.length) return;
  const sections = Array.from(links)
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      const id = '#' + entry.target.id;
      const link = document.querySelector(`nav.toplinks a[href="${id}"]`);
      if(!link) return;
      if(entry.isIntersecting){
        links.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
      }
    });
  }, { threshold: 0.4, rootMargin: '-80px 0px -60% 0px' });

  sections.forEach(s => observer.observe(s));
}

/* ---------------------------------------------------------
   6. Efecto de escritura en el subtítulo del hero
   --------------------------------------------------------- */
function initTypingTagline(){
  const el = document.getElementById('tagline-text');
  if(!el) return;
  const fullText = el.dataset.text || el.textContent;
  el.textContent = '';

  const cursor = document.createElement('span');
  cursor.className = 'cursor-blink';
  cursor.textContent = '\u00A0';

  let i = 0;
  const speed = 28;

  function type(){
    if(i <= fullText.length){
      el.textContent = fullText.slice(0, i);
      el.appendChild(cursor);
      i++;
      setTimeout(type, speed);
    }
  }
  type();
}

/* ---------------------------------------------------------
   7. Tilt 3D en las tarjetas de proyectos
   --------------------------------------------------------- */
function initCardTilt(){
  const cards = document.querySelectorAll('.proj-card');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduceMotion || isTouchDevice) return;

  cards.forEach(card => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const rotateX = ((y / rect.height) - 0.5) * -8;
      const rotateY = ((x / rect.width) - 0.5) * 8;
      card.style.transform = `perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = 'perspective(600px) rotateX(0) rotateY(0) translateY(0)';
    });
  });
}

/* ---------------------------------------------------------
   8. Paralaje sutil de los anillos orbitales según el mouse
   --------------------------------------------------------- */
function initOrbitParallax(){
  const wrap = document.querySelector('.orbit-wrap');
  if(!wrap) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduceMotion || isTouchDevice) return;

  const rings = wrap.querySelectorAll('.orbit-ring');

  wrap.addEventListener('pointermove', (e) => {
    const rect = wrap.getBoundingClientRect();
    const relX = (e.clientX - rect.left - rect.width / 2) / rect.width;
    const relY = (e.clientY - rect.top - rect.height / 2) / rect.height;

    rings.forEach((ring, idx) => {
      const depth = (idx + 1) * 6;
      ring.style.transform = `translate(${relX * depth}px, ${relY * depth}px)`;
    });
  });

  wrap.addEventListener('pointerleave', () => {
    rings.forEach(ring => { ring.style.transform = 'translate(0,0)'; });
  });
}

/* ---------------------------------------------------------
   9. Menú móvil (botón hamburguesa)
   --------------------------------------------------------- */
function initMobileMenu(){
  const btn = document.getElementById('menu-btn');
  const menu = document.getElementById('mobile-menu');
  if(!btn || !menu) return;

  function openMenu(){
    menu.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Cerrar menú');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu(){
    menu.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Abrir menú');
    document.body.style.overflow = '';
  }

  btn.addEventListener('click', () => {
    const isOpen = menu.classList.contains('open');
    isOpen ? closeMenu() : openMenu();
  });

  menu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  window.addEventListener('keydown', (e) => {
    if(e.key === 'Escape') closeMenu();
  });

  // si la ventana crece a escritorio con el menú abierto, ciérralo
  window.addEventListener('resize', () => {
    if(window.innerWidth > 860) closeMenu();
  });
}
