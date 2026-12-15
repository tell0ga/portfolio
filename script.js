const desktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const hammer = document.createElement('span');

hammer.className = 'hammer-cursor';
hammer.setAttribute('aria-hidden', 'true');
hammer.innerHTML = `
  <svg class="hammer-tool" viewBox="0 0 380 460" fill="currentColor">
    <path d="M66 46C67 38 107 18 153 24c58 4 131 32 136 69 2 17 13 32 28 27 9-3 10-4 18 2l23 16c8 6 9 14 3 23l-40 54c-7 10-16 11-27 4l-13-9c-6-4-8-7-8-14-2-26-31-26-46-7L87 428c-7 12-17 16-28 9l-39-26c-10-7-11-17-4-27l157-224c5-7 2-12-3-18-4-5-5-9-3-16 5-17-1-26-15-37-22-17-51-31-78-37-6-1-9-3-8-6Z"/>
  </svg>`;
document.body.append(hammer);

const tool = hammer.firstElementChild;

function hideHammer() {
  document.documentElement.classList.remove('has-hammer-cursor');
}

function positionHammer(event) {
  if (!desktopPointer.matches || reducedMotion.matches || event.pointerType !== 'mouse') {
    hideHammer();
    return;
  }

  hammer.style.left = `${event.clientX}px`;
  hammer.style.top = `${event.clientY}px`;
  document.documentElement.classList.add('has-hammer-cursor');
}

let strike;
document.addEventListener('pointermove', positionHammer);
document.documentElement.addEventListener('pointerleave', hideHammer);
window.addEventListener('blur', hideHammer);
desktopPointer.addEventListener('change', hideHammer);
reducedMotion.addEventListener('change', hideHammer);

document.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  positionHammer(event);
  if (!document.documentElement.classList.contains('has-hammer-cursor')) return;

  strike?.cancel();
  strike = tool.animate(
    [
      { transform: 'rotate(18deg) scaleX(-1)' },
      { transform: 'rotate(0deg) scaleX(-1)', offset: 0.35 },
      { transform: 'rotate(18deg) scaleX(-1)' },
    ],
    { duration: 230, easing: 'ease-out' },
  );
});

const introSection = document.querySelector('.intro');

// Monochrome measuring tape: native range supports touch, dragging and keys.
{
  const tape = document.createElement('input');
  tape.type = 'range'; tape.min = '0'; tape.max = '1000'; tape.value = '0';
  tape.className = 'scroll-tape';
  tape.setAttribute('aria-label', 'Scroll');
  const ribbon = document.createElement('div');
  ribbon.className = 'scroll-tape-ribbon';
  ribbon.setAttribute('aria-hidden', 'true');
  document.body.append(ribbon, tape);
  document.documentElement.classList.add('has-scroll-tape');
  let pending = false;
  const update = () => {
    pending = false;
    const extent = document.documentElement.scrollHeight - innerHeight;
    tape.hidden = extent <= 2;
    ribbon.hidden = extent <= 2;
    tape.value = extent > 0 ? Math.round(scrollY / extent * 1000) : 0;
    const progress = extent > 0 ? Math.max(0, Math.min(1, scrollY / extent)) : 0;
    ribbon.style.height = (18 + progress * (innerHeight - 18)) + 'px';
  };
  addEventListener('scroll', () => {
    if (!pending) { pending = true; requestAnimationFrame(update); }
  }, { passive: true });
  addEventListener('resize', update);
  new ResizeObserver(update).observe(document.body);
  tape.addEventListener('input', () => {
    const extent = document.documentElement.scrollHeight - innerHeight;
    scrollTo({ top: Number(tape.value) / 1000 * extent, behavior: 'instant' });
  });
  update();
}

const nextSection = document.querySelector('.cover, .works');

if (introSection && nextSection) {
  const sections = [introSection, nextSection];
  const triggerDistance = 32;
  const edgeTolerance = 2;

  function reachedSection() {
    return sections.find(section => Math.abs(section.getBoundingClientRect().top) <= edgeTolerance) || null;
  }

  let departure = reachedSection();
  let transitioning = false;
  let previousScroll = window.scrollY;
  const autoAdvance = document.body.matches('.about-page, .works-page, .sandbox-page');
  const automaticScroll = autoAdvance ? setTimeout(() => {
    if (reachedSection() === introSection) scrollToSection(nextSection);
  }, 1000) : undefined;

  {
    window.addEventListener('scroll', () => {
      const direction = window.scrollY - previousScroll;
      previousScroll = window.scrollY;
      if (transitioning) return;
      if (Math.abs(window.scrollY) > edgeTolerance) clearTimeout(automaticScroll);
      const reached = reachedSection();
      if (reached) {
        departure = reached;
        return;
      }
      if (!departure) {
        departure = sections.reduce((closest, section) =>
          Math.abs(section.getBoundingClientRect().top) < Math.abs(closest.getBoundingClientRect().top) ? section : closest);
      }

      const offset = departure.getBoundingClientRect().top;
      if (Math.abs(offset) < triggerDistance) return;
      const destination = sections[sections.indexOf(departure) + (offset < 0 ? 1 : -1)];
      if (destination && ((offset < 0 && direction > 0) || (offset > 0 && direction < 0))) scrollToSection(destination);
    }, { passive: true });
  }

  function scrollToSection(destination) {

    departure = null;
    if (reducedMotion.matches) {
      destination.scrollIntoView({ block: 'start', behavior: 'instant' });
      return;
    }

    const start = window.scrollY;
    const limit = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const distance = Math.min(limit, start + destination.getBoundingClientRect().top) - start;
    const duration = 950;
    const startedAt = performance.now();
    transitioning = true;

    function move(now) {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = progress * progress * (3 - 2 * progress);
      window.scrollTo({ top: start + distance * eased, behavior: 'instant' });
      if (progress < 1) requestAnimationFrame(move);
      else {
        transitioning = false;
        departure = reachedSection();
      }
    }

    requestAnimationFrame(move);
  }
}

const nameText = document.querySelector('.intro__name');
if (nameText) {
  const dust = document.createElement('div');
  dust.className = 'intro__dust';
  dust.setAttribute('aria-hidden', 'true');
  introSection.append(dust);
  const deposits = new Map();
  const damage = document.createElement('canvas');
  damage.width = 1200;
  damage.height = 320;
  const mask = damage.getContext('2d', { willReadFrequently: true });
  const letters = document.createElement('canvas');
  const ink = letters.getContext('2d', { willReadFrequently: true });

  if (mask && ink) {
    const rebuild = document.createElement('button');
    rebuild.type = 'button';
    rebuild.className = 'intro__rebuild';
    rebuild.lang = 'en';
    rebuild.textContent = 'Rebuild';
    rebuild.hidden = true;
    introSection.append(rebuild);
    mask.fillRect(0, 0, damage.width, damage.height);
    mask.globalCompositeOperation = 'destination-out';

    let glyphs;
    let glyphSize;
    let maskFrame;
    document.fonts?.ready.then(() => { glyphSize = undefined; });

    function paintDamage() {
      maskFrame = undefined;
      nameText.style.maskImage = 'url(' + damage.toDataURL() + ')';
    }

    function breakName(clientX, clientY) {
      const bounds = nameText.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const x = clientX - bounds.left;
      const y = clientY - bounds.top;
      const contactRadius = Math.max(12, Math.min(24, bounds.height * .22));
      if (x < -contactRadius || y < -contactRadius ||
          x > bounds.width + contactRadius || y > bounds.height + contactRadius) return;

      const radius = Math.max(22, Math.min(68, bounds.height * .48));
      const points = Array.from({ length: 18 }, (_, index) => {
        const angle = (index + (Math.random() - .5) * .65) * Math.PI / 9;
        const reach = radius * (.46 + Math.random() * .78);
        return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
      });

      mask.setTransform(damage.width / bounds.width, 0, 0, damage.height / bounds.height, 0, 0);
      mask.beginPath();
      mask.moveTo(...points[0]);
      points.slice(1).forEach(point => mask.lineTo(...point));
      mask.closePath();
      const sizeKey = bounds.width + ':' + bounds.height;
      if (sizeKey !== glyphSize) {
        letters.width = damage.width;
        letters.height = damage.height;
        ink.scale(damage.width / bounds.width, damage.height / bounds.height);
        const style = getComputedStyle(nameText);
        ink.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
        ink.textBaseline = 'middle';
        const text = nameText.firstChild;
        const range = document.createRange();
        for (let index = 0; index < text.length; index++) {
          range.setStart(text, index);
          range.setEnd(text, index + 1);
          const box = range.getBoundingClientRect();
          ink.fillText(text.data[index].toUpperCase(), box.left - bounds.left,
            box.top - bounds.top + box.height / 2);
        }
        glyphs = ink.getImageData(0, 0, damage.width, damage.height).data;
        glyphSize = sizeKey;
      }
      const intact = mask.getImageData(0, 0, damage.width, damage.height).data;

      const chips = [];
      for (let py = Math.max(0, y - radius * 1.24); py < Math.min(bounds.height, y + radius * 1.24); py += 2) {
        for (let px = Math.max(0, x - radius * 1.24); px < Math.min(bounds.width, x + radius * 1.24); px += 2) {
          const u = Math.floor(px * damage.width / bounds.width);
          const v = Math.floor(py * damage.height / bounds.height);
          const alpha = (v * damage.width + u) * 4 + 3;
          if (glyphs[alpha] > 120 && intact[alpha] > 180 && mask.isPointInPath(u, v)) {
            chips.push([px, py]);
          }
        }
      }

      const touchesLetter = chips.some(([px, py]) =>
        Math.hypot(px - x, py - y) <= contactRadius);
      if (!touchesLetter) return;
      mask.fill();
      if (maskFrame == null) maskFrame = requestAnimationFrame(paintDamage);
      rebuild.hidden = false;
      document.querySelector('.intro__hint')?.setAttribute('hidden', '');

      dust.style.height = bounds.bottom - introSection.getBoundingClientRect().top + 12 + 'px';
      const floor = dust.getBoundingClientRect();


      const grains = document.createDocumentFragment();
      const grainCount = Math.min(55, chips.length);
      for (let index = 0; index < grainCount; index++) {
        const [px, py] = chips.splice(Math.floor(Math.random() * chips.length), 1)[0];
        const originX = bounds.left - floor.left + px;
        const originY = bounds.top - floor.top + py;
        const grain = document.createElement('i');
        const size = .7 + Math.random() * 2;
        const spread = (Math.random() - Math.random()) * Math.min(20, radius * .3);
        const landingX = Math.max(0, Math.min(floor.width - size, originX + spread));
        const column = Math.floor(landingX / 8);
        const pile = deposits.get(column) || 0;
        deposits.set(column, Math.min(5, pile + size * .035));
        const landingY = Math.max(0, floor.height - size - Math.random() * (pile + 1.5));
        grain.style.width = size + 'px';
        grain.style.height = size + 'px';
        grain.style.left = landingX / floor.width * 100 + '%';
        grain.style.bottom = floor.height - landingY - size + 'px';
        grain.style.opacity = .25 + Math.random() * .65;
        grains.append(grain);

        if (!reducedMotion.matches) {
          const dx = originX - landingX;
          const dy = originY - landingY;
          grain.animate([
            { transform: 'translate(' + dx + 'px, ' + dy + 'px)' },

            { transform: 'translate(0, 0)' }
          ], { duration: 520 + Math.random() * 420, easing: 'ease-in' });
        }
      }
      dust.append(grains);
      while (dust.childElementCount > 1600) dust.firstElementChild.remove();
    }

    let drag;
    let touchStart;
    introSection.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' && event.target !== rebuild) {
        touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
        return;
      }
      if (event.target === rebuild || event.pointerType !== 'mouse' || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      breakName(drag.x, drag.y);
    });

    window.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      if (!(event.buttons & 1)) {
        drag = null;
        return;
      }

      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 18) return;

      const steps = Math.min(7, Math.ceil(distance / 18));
      for (let step = 1; step <= steps; step++) {
        breakName(drag.x + dx * step / steps, drag.y + dy * step / steps);
      }
      drag.x = event.clientX;
      drag.y = event.clientY;
    }, { passive: true });

    function stopDrag() { drag = null; }
    rebuild.addEventListener('click', () => {
      stopDrag();
      mask.resetTransform();
      mask.globalCompositeOperation = 'source-over';
      mask.fillRect(0, 0, damage.width, damage.height);
      mask.globalCompositeOperation = 'destination-out';
      if (maskFrame != null) cancelAnimationFrame(maskFrame);
      maskFrame = undefined;
      nameText.style.removeProperty('mask-image');
      dust.replaceChildren();
      deposits.clear();
      rebuild.hidden = true;

      if (!reducedMotion.matches) {
        nameText.animate([{ opacity: .35 }, { opacity: 1 }],
          { duration: 330, easing: 'ease-out' });
      }
    });
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointerup', event => {
      if (touchStart?.id === event.pointerId && Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) < 14) breakName(event.clientX, event.clientY);
      touchStart = null;
    });
    window.addEventListener('pointercancel', () => { touchStart = null; });
    window.addEventListener('pointercancel', stopDrag);
    window.addEventListener('blur', stopDrag);
  }
}

document.querySelectorAll('.project-track').forEach((track, index) => {
  const direction = index % 2 === 0 ? 1 : -1;
  let drag;
  let suppressClick = false;
  const originals = Array.from(track.children);
  const copies = originals.map(link => {
    const copy = link.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.tabIndex = -1;
    track.append(copy);
    return copy;
  });
  let position = track.scrollLeft;
  let appliedPosition = track.scrollLeft;
  let previousFrame = 0;
  let period = 0;

  function measurePeriod() {
    period = copies[0].offsetLeft - originals[0].offsetLeft;
  }

  measurePeriod();
  if ('ResizeObserver' in window) new ResizeObserver(measurePeriod).observe(track);
  else window.addEventListener('resize', measurePeriod);

  let frame;

  function drift(now) {
    const elapsed = Math.min(now - previousFrame, 50);
    previousFrame = now;
    if (!reducedMotion.matches && !drag) {
      if (period > 0) {
        if (track.scrollLeft !== appliedPosition) position = track.scrollLeft;
        position = ((position + direction * elapsed * .024) % period + period) % period;
        track.scrollLeft = position;
        appliedPosition = track.scrollLeft;
      }
    }
    frame = requestAnimationFrame(drift);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && frame == null) {
        previousFrame = performance.now();
        frame = requestAnimationFrame(drift);
      } else if (!entry.isIntersecting && frame != null) {
        cancelAnimationFrame(frame);
        frame = undefined;
      }
    }).observe(track);
  }


  track.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { id: event.pointerId, start: event.clientX, scroll: track.scrollLeft };
  });

  window.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId || !(event.buttons & 1)) return;
    const offset = event.clientX - drag.start;
    if (!suppressClick && Math.abs(offset) < 6) return;
    suppressClick = true;
    track.scrollLeft = drag.scroll - offset;
  }, { passive: true });

  function stopDrag() { drag = null; }
  window.addEventListener('pointerup', stopDrag);
  window.addEventListener('pointercancel', stopDrag);
  window.addEventListener('blur', stopDrag);
  track.addEventListener('click', event => {
    if (suppressClick && event.detail) event.preventDefault();
    suppressClick = false;
  }, true);
});

const menu = document.querySelector('.site-nav');
if (menu) {
  const links = Array.from(menu.querySelectorAll('a:not(.site-nav__mark)'));
  let hoveredLink = null;

  function updateMenuGlass() {
    const focused = document.activeElement;
    const link = hoveredLink || (links.includes(focused) && focused.matches(':focus-visible') ? focused : null);
    if (link) {
      menu.style.setProperty('--glass-x', link.offsetLeft + 'px');
      menu.style.setProperty('--glass-y', link.offsetTop + 'px');
      menu.style.setProperty('--glass-width', link.offsetWidth + 'px');
      menu.style.setProperty('--glass-height', link.offsetHeight + 'px');
    }
    menu.classList.toggle('has-glass-hover', Boolean(link));
  }

  menu.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    const target = event.target.closest('a');
    if (links.includes(target) && target !== hoveredLink) {
      hoveredLink = target;
      updateMenuGlass();
    }
  });
  menu.addEventListener('pointerleave', () => {
    hoveredLink = null;
    updateMenuGlass();
  });
  menu.addEventListener('focusin', updateMenuGlass);
  menu.addEventListener('focusout', () => requestAnimationFrame(updateMenuGlass));
  if ('ResizeObserver' in window) new ResizeObserver(updateMenuGlass).observe(menu);
}

const translations = [
  ['Close photo', 'Cerrar foto'],
  ['In the workshop', 'En el taller'],
  ['Mid-high', 'Medio-alto'], ['Medium', 'Medio'], ['High', 'Alto'],
  ['DRAG TO PLAY', 'ARRASTRA PARA JUGAR'],
  ['Reset', 'Reiniciar'],
  ['Interactive articulated figure. Drag to move. Press R to reset.', 'Muñeco articulado interactivo. Arrastra para moverlo. Pulsa R para reiniciar.'],
  ['TAP TO BREAK', 'TOCA PARA ROMPER'],
  ['This lamp was designed by building on the design language of the previously developed FRAME element, with a focus on modularity and adaptability.', 'Esta lámpara parte del lenguaje de diseño de FRAME, desarrollado previamente, y se centra en la modularidad y la adaptabilidad.'],
  ['Slide is an office chair that combines functionality and comfort in a unique and versatile design. Made from 10 mm plywood and a 12 mm aluminum tube, it can be assembled without the need for screws, adhesives, or additional tools.', 'Slide es una silla de oficina que combina funcionalidad y comodidad en un diseño singular y versátil. Fabricada con contrachapado de 10 mm y tubo de aluminio de 12 mm, se monta sin tornillos, adhesivos ni herramientas adicionales.'],
  ['Its six wooden components fit together precisely, creating a sturdy and ergonomic structure that provides both stability and comfort. Additionally, its disassemblable design makes transportation and storage easy, adapting to a wide range of spaces and needs.', 'Sus seis componentes de madera encajan con precisión y crean una estructura resistente y ergonómica que aporta estabilidad y comodidad. Además, su diseño desmontable facilita el transporte y el almacenamiento y permite adaptarla a distintos espacios y necesidades.'],
  ['A piece that balances practicality, natural aesthetics, and comfort for everyday use.', 'Una pieza que equilibra practicidad, estética natural y comodidad para el uso diario.'],
  ['Ardo was developed through experimentation with reused materials, seeking a balance between lightness and weight.', 'Ardo nace de una experimentación con materiales reutilizados, buscando el balance entre ligereza y pesadez.'],
  ['Inspired by lamps that project light onto a wall to illuminate their surroundings, we set out to explore honest lighting and a quiet sculptural presence.', 'Inspirados en las lámparas que proyectan su luz en la pared para iluminar el entorno, decidimos adentrarnos en la búsqueda de una iluminación honesta y una presencia escultórica silenciosa.'],
  ['Light source and shade', 'Foco y pantalla'],
  ['Adjustment and rotation', 'Regulación y rotación'],
  ['The shade is central to how the lamp works: a light source illuminates it from behind, producing diffused light and a soft atmosphere.', 'El funcionamiento de esta lámpara recae en su pantalla; un foco la ilumina desde detrás, creando una luz difusa y una atmósfera suave.'],
  ['The head features a manually operated knurled screw. This mechanism allows the light source to slide vertically to adjust its height and that of the shade.', 'El cabezal incorpora un sistema de regulación mediante un tornillo moleteado de ajuste manual. Este mecanismo permite deslizar el foco verticalmente para ajustar su altura y la de la pantalla.'],
  ['It also tilts up and down by 45 degrees to direct the light.', 'Además, ofrece un ángulo de rotación de 45 grados hacia arriba y abajo para direccionar el punto de luz.'],
  ['Frame', 'Frame'],
  [', from English meaning structure or frame, is the main element that supports and organizes an object, giving form, stability, and coherence to the whole. In our design, it is the skeleton of the object, the element that connects the materials, and the part that enables its function and transformation.', ' significa estructura o bastidor en inglés. Es el elemento que sostiene y organiza un objeto y le da forma, estabilidad y coherencia al conjunto. En nuestro diseño, conecta los materiales y permite que la pieza funcione y se transforme.'],
  ['← Back to projects', '← Volver a proyectos'],
  ['Skills used', 'Técnicas utilizadas'],
  ['Woodworking', 'Trabajo en madera'], ['Sawing, sanding, milling', 'Serrado, lijado y fresado'],
  ['Photography', 'Fotografía'], ['Shooting and editing in Photoshop and Illustrator', 'Toma de fotografías y edición en Photoshop e Illustrator'],
  ['Leather working', 'Trabajo en cuero'], ['Pattern making, cutting and stitching', 'Patronaje, corte y costura'],
  ['Metal work', 'Trabajo en metal'], ['Welding, grinding, tube bending', 'Soldadura, desbaste y curvado de tubos'],
  ['Painting', 'Pintura'], ['Coating, sanding', 'Aplicación de recubrimientos y lijado'],
  ["The Frame project is a piece of furniture designed for a nomadic user, developed as a brief for Kave Home.", "FRAME es un mueble diseñado para un usuario nómada a partir de un brief para Kave Home."],
  ["The design focuses on the frame as the structural skeleton that holds and organizes the object, allowing it to be lightweight, adaptable, and easy to transport. It is conceived as a versatile and functional piece that can adapt to different spaces.", "El diseño se centra en el bastidor, el esqueleto que sostiene y organiza el objeto y permite que sea ligero, adaptable y fácil de transportar. La pieza está pensada para cumplir distintas funciones y adaptarse a diferentes espacios."],
  ["The project included both the design process and the production of a full-scale prototype, built with real materials to test the structure and construction system.", "El proyecto abarcó el proceso de diseño y la construcción de un prototipo a escala real, realizado con materiales reales para probar la estructura y el sistema constructivo."],
  ["Frame, from English meaning structure or frame, is the main element that supports and organizes an object, giving form, stability, and coherence to the whole.", "Frame significa estructura o bastidor en inglés. Es el elemento principal que sostiene y organiza un objeto y le da forma, estabilidad y coherencia al conjunto."],
  ["In our design, it is the skeleton of the object, the element that connects the materials, and the part that enables its function and transformation.", "En nuestro diseño, es el esqueleto del objeto. Conecta los materiales y permite que la pieza funcione y se transforme."],
  ['Home', 'Inicio'], ['About', 'Sobre mí'], ['Works', 'Proyectos'],
  ['Contact', 'Contacto'], ['CONTACT', 'CONTACTO'], ['ABOUT', 'SOBRE MÍ'], ['WORKS', 'PROYECTOS'],
  ['Product Designer', 'Diseñador de producto'], ['Rebuild', 'Reconstruir'],
  ['Born and raised in', 'Soy de'], ['Currently studying', 'Estudiando'],
  ['Industrial Design at ELISAVA', 'Diseño Industrial en ELISAVA'],
  ['I am an', 'Soy'], ['industrial design student', 'estudiante de diseño industrial'],
  ['focused on functional objects,', 'centrado en objetos funcionales,'],
  ['material experimentation', 'experimentación con materiales'],
  ['and', 'y'], ['hands-on prototyping', 'prototipado práctico'],
  ['. My work explores simple construction systems,', '. Mi trabajo explora sistemas de construcción sencillos,'],
  ['modularity', 'modularidad'], ['and adaptable products.', 'y productos adaptables.'],
  ['Studies', 'Estudios'], ['Languages', 'Idiomas'], ['Software', 'Herramientas'],
  ['Design and Innovation', 'Diseño e Innovación'],
  ['Leadership, Entrepreneurship and Innovation', 'Liderazgo, Emprendimiento e Innovación'],
  ['High School Diploma in Social Sciences', 'Bachillerato de Ciencias Sociales'],
  ['Spanish and Catalan · Native', 'Castellano y catalán · Nativo'],
  ['English · Advanced', 'Inglés · Avanzado'],
  ['Fusion, Blender, Rhino, AutoCAD, Photoshop, Illustrator and DaVinci Resolve.',
   'Fusion, Blender, Rhino, AutoCAD, Photoshop, Illustrator y DaVinci Resolve.'],
  ['← Back to works', '← Volver a proyectos'],
  ['Lighting piece with a tubular structure. The gallery includes a side view and construction details.',
   'Pieza de iluminación de estructura tubular. La galería reúne una vista lateral y detalles de la estructura.'],
  ['Product design project. The photographs show the piece in an interior and its presentation.',
   'Proyecto de diseño de producto. Las fotografías muestran la pieza en un interior y su presentación.'],
  ['Planter project shown through photographs of the piece and its details.',
   'Proyecto de macetero documentado con fotografías del conjunto y detalles de la pieza.'],
  ['Main navigation', 'Navegación principal'], ['3D Models', 'Modelos 3D'], ['Project gallery', 'Galería de proyectos'],
  ['Portrait', 'Retrato'], ['About Guillem Tello', 'Sobre Guillem Tello']
];

const messagePairs = new Map(translations.flatMap(pair => pair.map(value => [value.trim(), pair])));
const localized = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  const pair = messagePairs.get(node.data.trim());
  if (pair) localized.push({ node, pair, source: node.data });
}

const labels = Array.from(document.querySelectorAll('[aria-label]')).flatMap(element => {
  const label = element.getAttribute('aria-label');
  const pair = messagePairs.get(label);
  if (pair) return [{ element, pair }];
  if (label.startsWith('Fotos de ')) {
    return [{ element, pair: ['Photos of ' + label.slice(9), label] }];
  }
  return [];
});
const markedLanguage = document.querySelectorAll('[lang="en"]');
const languageLinks = Array.from(document.querySelectorAll('a[href]')).filter(link =>
  !link.getAttribute('href').startsWith('#') && /\.html$/i.test(new URL(link.href).pathname));
const languages = document.createElement('div');
languages.className = 'language-switch';
languages.setAttribute('role', 'group');
languages.innerHTML = '<button type="button" lang="es" aria-label="Español">ES</button>' +
  '<button type="button" lang="en" aria-label="English">EN</button>';
document.body.append(languages);

function applyLanguage(language) {
  const index = language === 'es' ? 1 : 0;
  document.documentElement.lang = language;
  markedLanguage.forEach(element => { element.lang = language; });
  localized.forEach(({ node, pair, source }) => {
    node.data = source.replace(source.trim(), pair[index]);
  });
  labels.forEach(({ element, pair }) => element.setAttribute('aria-label', pair[index]));
  languages.setAttribute('aria-label', index ? 'Idioma' : 'Language');
  languages.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.lang === language));
  });
  languageLinks.forEach(link => {
    const url = new URL(link.href);
    url.searchParams.set('lang', language);
    link.href = url.href;
  });
  try { localStorage.setItem('portfolio-language', language); } catch {}
}

let savedLanguage;
try { savedLanguage = localStorage.getItem('portfolio-language'); } catch {}
const requestedLanguage = new URLSearchParams(location.search).get('lang');
applyLanguage([requestedLanguage, savedLanguage].find(lang => lang === 'es' || lang === 'en') || 'en');

const workshopViewer = document.querySelector('.workshop-viewer');
if (workshopViewer) {
  const captions = [
    ['Spray-painting a tubular metal frame.', 'Pintura en espray sobre una estructura tubular.'],
    ['A wooden top and tubular frame on the workbench.', 'Tablero de madera y estructura tubular en el banco de trabajo.'],
    ['Working with the tubular frame and its black panel.', 'Trabajo con la estructura tubular y su panel negro.'],
    ['Workshop process', 'Proceso de taller'],
    ['Painting a metal frame in the spray booth.', 'Pintando una estructura metálica en la cabina.'],
  ];
  const fullImage = workshopViewer.querySelector('img');
  const caption = workshopViewer.querySelector('figcaption');

  document.querySelectorAll('.about-workshop__grid img').forEach((img, index) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'workshop-photo';
    tile.setAttribute('aria-haspopup', 'dialog');
    img.before(tile);
    tile.append(img);
    const description = () => {
      const es = document.documentElement.lang === 'es';
      return captions[index]?.[es ? 1 : 0] || (es ? 'Proceso de taller' : 'Workshop process');
    };
    const label = () => tile.setAttribute('aria-label', `${description()} (${index + 1})`);
    label();
    new MutationObserver(label).observe(document.documentElement, { attributeFilter: ['lang'] });
    img.draggable = false;
    let press;
    let dragged = false;
    tile.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      dragged = false;
      press = { id: event.pointerId, x: event.clientX, y: event.clientY };
      tile.setPointerCapture(event.pointerId);
    });
    tile.addEventListener('pointermove', event => {
      if (press?.id !== event.pointerId) return;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < 7) return;
      dragged = true;
      tile.classList.add('is-dragging');
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      tile.addEventListener(event, () => {
        press = null;
        tile.classList.remove('is-dragging');
      });
    }
    tile.addEventListener('click', event => {
      if (dragged && event.detail) return;
      fullImage.src = img.src;
      caption.textContent = description();
      workshopViewer.showModal();
    });
  });
  workshopViewer.addEventListener('click', event => {
    if (event.target === workshopViewer) workshopViewer.close();
  });
}
languages.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  applyLanguage(button.lang);
  const url = new URL(location.href);
  url.searchParams.set('lang', button.lang);
  try { history.replaceState(null, '', url.href); } catch {}
});
