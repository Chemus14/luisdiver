/* ═══════════════════════════════════════════
   app.js — LuisDiver
   Organizado en módulos IIFE para evitar
   contaminación del scope global
═══════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────
   1. AÑO DINÁMICO EN FOOTER
───────────────────────────────────────── */
(function initYear() {
  const el = document.getElementById('year');
  if (el) el.textContent = new Date().getFullYear();
})();


/* ─────────────────────────────────────────
   2. NAVBAR — scroll + hamburger
───────────────────────────────────────── */
(function initNav() {
  const navbar = document.getElementById('navbar');
  const toggle = document.getElementById('menuToggle');
  const links  = document.getElementById('navLinks');
  const navAnchors = document.querySelectorAll('.nav-link');

  // Clase scrolled para glassmorphism
  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 30);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Hamburger
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
  });

  // Cierra menú al hacer click en un link (móvil)
  navAnchors.forEach(a => {
    a.addEventListener('click', () => {
      links.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });

  // Active link según sección visible
  const sections = document.querySelectorAll('section[id]');
  const activateNav = () => {
    const scrollY = window.scrollY + 100;
    sections.forEach(sec => {
      const top = sec.offsetTop;
      const bottom = top + sec.offsetHeight;
      const id = sec.getAttribute('id');
      const link = document.querySelector(`.nav-link[href="#${id}"]`);
      if (link) link.classList.toggle('active', scrollY >= top && scrollY < bottom);
    });
  };
  window.addEventListener('scroll', activateNav, { passive: true });
})();


/* ─────────────────────────────────────────
   3. PARTÍCULAS — canvas optimizado
   requestAnimationFrame + resize observer
───────────────────────────────────────── */
(function initParticles() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, particles = [];
  const PARTICLE_COUNT = 80;
  const CYAN   = '34,211,238';
  const ORANGE = '249,115,22';

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function randomParticle() {
    const isCyan = Math.random() > .35;
    return {
      x:  Math.random() * (W || window.innerWidth),
      y:  Math.random() * (H || window.innerHeight),
      vx: (Math.random() - .5) * .4,
      vy: (Math.random() - .5) * .4,
      r:  Math.random() * 1.5 + .5,
      a:  Math.random(),
      da: (Math.random() * .005 + .002) * (Math.random() > .5 ? 1 : -1),
      color: isCyan ? CYAN : ORANGE,
    };
  }

  function init() {
    resize();
    particles = Array.from({ length: PARTICLE_COUNT }, randomParticle);
  }

  let raf;
  function draw() {
    ctx.clearRect(0, 0, W, H);

    particles.forEach(p => {
      // Update
      p.x  += p.vx;
      p.y  += p.vy;
      p.a  += p.da;

      // Rebote en bordes
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;

      // Clamp alpha
      if (p.a > 1 || p.a < 0) p.da *= -1;

      // Dibuja
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color},${p.a.toFixed(2)})`;
      ctx.fill();
    });

    // Líneas entre partículas cercanas (efecto constelación)
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i];
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          const alpha = (1 - dist / 100) * .15;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(${a.color},${alpha.toFixed(2)})`;
          ctx.lineWidth = .5;
          ctx.stroke();
        }
      }
    }

    raf = requestAnimationFrame(draw);
  }

  // Pausa si la sección no es visible (performance)
  const hero = document.getElementById('inicio');
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      if (!raf) raf = requestAnimationFrame(draw);
    } else {
      cancelAnimationFrame(raf);
      raf = null;
    }
  });
  observer.observe(hero);

  window.addEventListener('resize', () => {
    resize();
    particles = Array.from({ length: PARTICLE_COUNT }, randomParticle);
  }, { passive: true });

  init();
  raf = requestAnimationFrame(draw);
})();


/* ─────────────────────────────────────────
   4. REVEAL ON SCROLL — IntersectionObserver
───────────────────────────────────────── */
(function initReveal() {
  const els = document.querySelectorAll('.reveal-up, .reveal-left, .reveal-right');

  // Hero revela inmediatamente
  document.querySelectorAll('.hero .reveal-up').forEach(el => {
    requestAnimationFrame(() => el.classList.add('revealed'));
  });

  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('revealed');
        obs.unobserve(e.target); // dispara solo una vez
      }
    });
  }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });

  els.forEach(el => {
    if (!el.closest('.hero')) obs.observe(el);
  });
})();


/* ─────────────────────────────────────────
   5. GALERÍA — carrusel + dots + autoplay
───────────────────────────────────────── */
const GalleryModule = (function () {
  const track  = document.getElementById('gallery');
  const dotsEl = document.getElementById('galleryDots');
  if (!track) return {};

  const slides = track.querySelectorAll('.gallery-slide');
  const total  = slides.length;
  let current  = 0;
  let autoTimer = null;

  // Crear dots
  const dots = Array.from({ length: total }, (_, i) => {
    const d = document.createElement('button');
    d.className = 'gallery-dot' + (i === 0 ? ' active' : '');
    d.setAttribute('aria-label', `Ir a imagen ${i + 1}`);
    d.setAttribute('role', 'tab');
    d.addEventListener('click', () => goTo(i));
    dotsEl.appendChild(d);
    return d;
  });

  function goTo(idx) {
    current = ((idx % total) + total) % total;
    track.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  // Autoplay — solo cuando la galería es visible
  const section = document.getElementById('galeria');
  const autoObs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      if (!autoTimer) autoTimer = setInterval(next, 4000);
    } else {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }, { threshold: .4 });

  if (section) autoObs.observe(section);

  // Swipe en táctil
  let touchStartX = 0;
  track.addEventListener('touchstart', e => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) dx > 0 ? prev() : next();
  }, { passive: true });

  return { move: (d) => d > 0 ? next() : prev() };
})();

// Exponemos moveGallery al scope global para el HTML inline
function moveGallery(d) {
  if (GalleryModule.move) GalleryModule.move(d);
}


/* ─────────────────────────────────────────
   6. MODAL — accesible con trampa de foco
───────────────────────────────────────── */
(function initModal() {
  const modal    = document.getElementById('modal');
  const modalImg = document.getElementById('modalImg');
  const closeBtn = document.getElementById('modalClose');
  if (!modal) return;

  let prevFocus = null;

  function open(img) {
    prevFocus = document.activeElement;
    modalImg.src = img.src;
    modalImg.alt = img.alt;
    modal.removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    // Pequeño delay para que la transición CSS funcione
    requestAnimationFrame(() => {
      closeBtn.focus();
    });
  }

  function close() {
    modal.setAttribute('hidden', '');
    document.body.style.overflow = '';
    if (prevFocus) prevFocus.focus();
  }

  // Click en fondo
  modal.addEventListener('click', e => {
    if (e.target === modal) close();
  });

  // Botón cerrar
  closeBtn.addEventListener('click', close);

  // Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hasAttribute('hidden')) close();
    // Trampa de foco dentro del modal
    if (e.key === 'Tab' && !modal.hasAttribute('hidden')) {
      e.preventDefault();
      closeBtn.focus();
    }
  });

  // Enter en imágenes con role=button
  document.querySelectorAll('.gallery-slide img').forEach(img => {
    img.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(img);
      }
    });
  });

  // Exponemos globalmente para el onclick del HTML
  window.openModal  = open;
  window.closeModal = close;
})();


/* ─────────────────────────────────────────
   7. I18N — traducciones ampliadas
───────────────────────────────────────── */
(function initI18n() {
  let lang = localStorage.getItem('ld-lang') || 'es';

  const t = {
    es: {
      menu_inicio:   'Inicio',
      menu_sobre:    'Sobre mí',
      menu_servicios:'Servicios',
      menu_galeria:  'Galería',
      menu_contacto: 'Contacto',
      hero_eyebrow:  'Soldadura · Buceo · Mantenimiento',
      hero:          'Soldadura industrial y buceo profesional',
      cta_servicios: 'Ver servicios',
      cta_contacto:  'Contactar',
      tag_sobre:     'Sobre mí',
      tag_servicios: 'Servicios',
      tag_galeria:   'Galería',
      tag_contacto:  'Contacto',
      about1:        'Submarinista',
      about1_text:   'Experiencia profesional bajo el agua en estructuras, puertos y entornos industriales.',
      about2:        'Soldador',
      about2_text:   'Trabajos industriales de alta calidad con los más exigentes estándares del sector.',
      galeria:       'Galería',
      servicios:     'Servicios',
      s1:            'Soldadura',
      s1_desc:       'Soldadura industrial en estructuras metálicas con los más altos estándares de calidad.',
      s2:            'Subacuática',
      s2_desc:       'Trabajos de soldadura e inspección bajo el agua en puertos, diques y estructuras sumergidas.',
      s3:            'Mantenimiento',
      s3_desc:       'Mantenimiento preventivo y correctivo de instalaciones industriales y estructuras portuarias.',
      contacto:      'Contacto',
      contacto_sub:  '¿Tienes un proyecto? Hablemos.',
      label_email:   'Email',
      label_tel:     'Teléfono',
      label_msg:     'Mensaje',
      enviar:        'Enviar mensaje',
      footer_desc:   'Soldadura industrial y buceo profesional.',
      form_ok:       '✓ Mensaje enviado. Te contactaré pronto.',
      err_contact:   'Introduce un email o teléfono válido.',
      err_msg:       'El mensaje no puede estar vacío.',
    },
    en: {
      menu_inicio:   'Home',
      menu_sobre:    'About',
      menu_servicios:'Services',
      menu_galeria:  'Gallery',
      menu_contacto: 'Contact',
      hero_eyebrow:  'Welding · Diving · Maintenance',
      hero:          'Industrial welding and professional diving',
      cta_servicios: 'View services',
      cta_contacto:  'Get in touch',
      tag_sobre:     'About me',
      tag_servicios: 'Services',
      tag_galeria:   'Gallery',
      tag_contacto:  'Contact',
      about1:        'Diver',
      about1_text:   'Professional underwater experience in structures, ports and industrial environments.',
      about2:        'Welder',
      about2_text:   'High quality industrial work to the most demanding standards in the sector.',
      galeria:       'Gallery',
      servicios:     'Services',
      s1:            'Welding',
      s1_desc:       'Industrial welding on metal structures with the highest quality standards.',
      s2:            'Underwater',
      s2_desc:       'Underwater welding and inspection in ports, docks and submerged structures.',
      s3:            'Maintenance',
      s3_desc:       'Preventive and corrective maintenance of industrial facilities and port structures.',
      contacto:      'Contact',
      contacto_sub:  'Have a project? Let\'s talk.',
      label_email:   'Email',
      label_tel:     'Phone',
      label_msg:     'Message',
      enviar:        'Send message',
      footer_desc:   'Industrial welding and professional diving.',
      form_ok:       '✓ Message sent. I\'ll get back to you soon.',
      err_contact:   'Please enter a valid email or phone.',
      err_msg:       'Message cannot be empty.',
    },
  };

  function apply() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (t[lang][key] !== undefined) el.textContent = t[lang][key];
    });
    document.documentElement.lang = lang;
    document.getElementById('langLabel').textContent = lang.toUpperCase();

    // Actualiza meta description con el idioma activo
    const desc = document.querySelector('meta[name="description"]');
    if (desc && lang === 'en') {
      desc.content = 'LuisDiver — Industrial welding and professional diving specialist in Spain. Underwater work, maintenance and high-quality welding. Free quote.';
    }
  }

  document.getElementById('langBtn').addEventListener('click', () => {
    lang = lang === 'es' ? 'en' : 'es';
    localStorage.setItem('ld-lang', lang);
    apply();
  });

  // Expone para el form
  window.__t = (key) => t[lang][key] || key;

  apply();
})();


/* ─────────────────────────────────────────
   8. FORMULARIO — validación + feedback
───────────────────────────────────────── */
(function initForm() {
  const form     = document.getElementById('contactForm');
  if (!form) return;

  const emailEl  = document.getElementById('inputEmail');
  const telEl    = document.getElementById('inputTel');
  const msgEl    = document.getElementById('inputMsg');
  const feedback = document.getElementById('formFeedback');

  function showError(inputEl, errorId, msg) {
    inputEl.classList.add('error');
    document.getElementById(errorId).textContent = msg;
  }

  function clearError(inputEl, errorId) {
    inputEl.classList.remove('error');
    document.getElementById(errorId).textContent = '';
  }

  // Limpia errores al escribir
  [emailEl, telEl, msgEl].forEach((el, i) => {
    const ids = ['emailError', 'telError', 'msgError'];
    el.addEventListener('input', () => clearError(el, ids[i]));
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    let valid = true;

    const email = emailEl.value.trim();
    const tel   = telEl.value.trim();
    const msg   = msgEl.value.trim();

    // Necesita email o teléfono
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const telOk   = /^[+\d\s\-()]{7,}$/.test(tel);

    if (!emailOk && !telOk) {
      if (!emailOk) showError(emailEl, 'emailError', window.__t('err_contact'));
      if (!telOk)  showError(telEl,   'telError',   '');
      valid = false;
    } else {
      clearError(emailEl, 'emailError');
      clearError(telEl,   'telError');
    }

    if (!msg) {
      showError(msgEl, 'msgError', window.__t('err_msg'));
      valid = false;
    } else {
      clearError(msgEl, 'msgError');
    }

    if (!valid) return;

    // Simula envío (reemplaza con tu backend / EmailJS / FormSpree)
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.querySelector('.btn-text').textContent = '…';

    setTimeout(() => {
      feedback.textContent = window.__t('form_ok');
      form.reset();
      btn.disabled = false;
      btn.querySelector('.btn-text').textContent = window.__t('enviar');
      setTimeout(() => { feedback.textContent = ''; }, 6000);
    }, 1200);
  });
})();
