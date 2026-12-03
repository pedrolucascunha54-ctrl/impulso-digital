/* Studio Sophia Maitê — original lightweight, dependency-free interactions */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Fully responsive accessible navigation.
  const menuButton = $('.menu-toggle');
  const mobileMenu = $('#mobile-nav');
  function closeMenu() {
    if (!mobileMenu || !menuButton) return;
    mobileMenu.hidden = true;
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menu');
  }
  if (menuButton && mobileMenu) {
    menuButton.addEventListener('click', () => {
      const opening = mobileMenu.hidden;
      mobileMenu.hidden = !opening;
      menuButton.setAttribute('aria-expanded', String(opening));
      menuButton.setAttribute('aria-label', opening ? 'Fechar menu' : 'Abrir menu');
    });
    $$('a', mobileMenu).forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
    window.matchMedia('(min-width:861px)').addEventListener('change', e => { if (e.matches) closeMenu(); });
  }

  // Reveal works identically on desktop and on mobile; no content remains hidden without IO.
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const elements = $$('.js-reveal');
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.07, rootMargin: '0px 0px -25px 0px' });
    elements.forEach(element => {
      element.classList.add('reveal-ready');
      revealObserver.observe(element);
    });
  }

  // Fast gallery lightbox: immediate thumbnail, deferred full-size decode,
  // previous/next stay within the specific gallery that was opened.
  const photoDialog = $('#lightbox');
  const photoImage = $('#lightbox-image');
  const photoCaption = $('#lightbox-caption');
  const photoPrev = $('.lightbox-prev', photoDialog);
  const photoNext = $('.lightbox-next', photoDialog);
  let lastPhotoTrigger = null, photoItems = [], photoIndex = 0, imageRequestId = 0;
  let imageCache = new Map();
  const thumbFor = url => url.replace(/\.webp$/i, '-thumb.webp');
  function prefetchPhoto(url) {
    if (!url || imageCache.has(url)) return;
    // Keep only a small neighborhood to limit mobile memory usage.
    if (imageCache.size > 5) imageCache.clear();
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    imageCache.set(url, img);
  }
  function showPhoto(index) {
    if (!photoItems.length || !photoImage) return;
    photoIndex = ((index % photoItems.length) + photoItems.length) % photoItems.length;
    const photo = photoItems[photoIndex];
    const request = ++imageRequestId;
    photoImage.src = thumbFor(photo.url); // Local thumbnail appears immediately.
    photoImage.alt = photo.alt;
    photoCaption.textContent = photo.alt;
    if (!photoDialog.open) photoDialog.showModal();
    const full = imageCache.get(photo.url) || new Image();
    full.decoding = 'async';
    if (!full.src) full.src = photo.url;
    const swap = () => {
      if (request === imageRequestId && photoDialog.open) photoImage.src = photo.url;
    };
    if (full.complete && full.naturalWidth) swap();
    else full.decode().then(swap).catch(() => { if (full.complete && full.naturalWidth) swap(); });
    prefetchPhoto(photoItems[(photoIndex + 1) % photoItems.length].url);
  }
  function openPhoto(button) {
    if (!photoDialog || !button?.dataset.image) return;
    lastPhotoTrigger = button;
    const gallery = button.closest('.gallery3d,.flat-gallery');
    const originalGroup = gallery?.querySelector('.flat-group:not([aria-hidden="true"])');
    const galleryRoot = originalGroup || gallery || document;
    const found = $$('button[data-image]', galleryRoot);
    photoItems = found.map(el => ({ url: el.dataset.image, alt: el.dataset.alt || 'Resultado Studio Sophia Maitê' }));
    if (!photoItems.length) photoItems = [{ url: button.dataset.image, alt: button.dataset.alt || '' }];
    const index = photoItems.findIndex(el => el.url === button.dataset.image);
    showPhoto(Math.max(0,index));
  }
  if (photoDialog) {
    $('.dialog-close', photoDialog).addEventListener('click', () => photoDialog.close());
    photoPrev.addEventListener('click', () => showPhoto(photoIndex - 1));
    photoNext.addEventListener('click', () => showPhoto(photoIndex + 1));
    photoDialog.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); showPhoto(photoIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); showPhoto(photoIndex + 1); }
    });
    let swipeStartX = null;
    photoImage.addEventListener('pointerdown', e => { swipeStartX = e.clientX; });
    photoImage.addEventListener('pointerup', e => {
      if (swipeStartX !== null && Math.abs(e.clientX - swipeStartX) > 70) showPhoto(photoIndex + (e.clientX < swipeStartX ? 1 : -1));
      swipeStartX = null;
    });
    photoDialog.addEventListener('click', e => { if (e.target === photoDialog) photoDialog.close(); });
    photoDialog.addEventListener('close', () => {
      ++imageRequestId;
      photoImage.removeAttribute('src');
      imageCache.clear();
      if (lastPhotoTrigger?.isConnected) lastPhotoTrigger.focus({ preventScroll: true });
    });
  }

  const reviewDialog = $('#review-dialog');
  const reviews = (() => { try { return JSON.parse($('#review-data').textContent); } catch { return []; } })();
  let lastReviewTrigger = null;
  function openReview(button) {
    if (!reviewDialog || !button || !button.hasAttribute('data-review')) return;
    const item = reviews[Number(button.dataset.review)];
    if (!item) return;
    lastReviewTrigger = button;
    $('#review-dialog-text').textContent = '“' + item.text + '”';
    $('#review-dialog-author').textContent = item.name + ' · 5 estrelas no Google';
    if (!reviewDialog.open) reviewDialog.showModal();
  }
  if (reviewDialog) {
    $('.dialog-close', reviewDialog).addEventListener('click', () => reviewDialog.close());
    reviewDialog.addEventListener('click', e => { if (e.target === reviewDialog) reviewDialog.close(); });
    reviewDialog.addEventListener('close', () => {
      if (lastReviewTrigger?.isConnected) lastReviewTrigger.focus({ preventScroll: true });
    });
  }

  // Drag utility handles mouse + touch + pen. Holding pauses, release resumes.
  // Clicks are handled explicitly after pointerup so capture never eats them.
  function bindDrag(area, callbacks) {
    let active = false, pointerId = null, downX = 0, lastX = 0, didMove = false, pressed = null, pendingClick = null, blockClickUntil = 0, pressedAt = 0;
    const hitButton = e => {
      const direct = e.target.closest('button[data-image],button[data-review]');
      if (direct) return direct;
      // CSS-3D descendants can be visually present but not hit-testable in
      // some Chromium builds. Fall back to their projected screen rectangles.
      return $$('button[data-image],button[data-review]', area)
        .filter(btn => {
          if (getComputedStyle(btn).visibility === 'hidden') return false;
          const r = btn.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        })
        .sort((a,b) => (parseInt(getComputedStyle(b).zIndex, 10) || 0) - (parseInt(getComputedStyle(a).zIndex, 10) || 0))[0] || null;
    };
    const activate = button => {
      if (!button) return;
      if (button.dataset.image) openPhoto(button);
      else if (button.hasAttribute('data-review')) openReview(button);
    };
    area.addEventListener('pointerdown', e => {
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      active = true; pointerId = e.pointerId; downX = lastX = e.clientX; pressedAt = performance.now();
      didMove = false; pendingClick = null;
      blockClickUntil = 0; // A fresh press is a new gesture, not the ghost click from a previous drag.
      pressed = hitButton(e);
      area.classList.add('is-dragging');
      callbacks.hold(true);
      try { area.setPointerCapture(pointerId); } catch (_) {}
    });
    area.addEventListener('pointermove', e => {
      if (!active || e.pointerId !== pointerId) return;
      const step = e.clientX - lastX;
      if (Math.abs(e.clientX - downX) > 6) didMove = true;
      if (didMove && Math.abs(step)) callbacks.drag(step);
      lastX = e.clientX;
    });
    const end = (e, canceled) => {
      if (!active || e.pointerId !== pointerId) return;
      const longPress = performance.now() - pressedAt >= 245;
      const tap = !didMove && !canceled && !longPress && pressed;
      active = false;
      area.classList.remove('is-dragging');
      callbacks.hold(false);
      try { if (area.hasPointerCapture(pointerId)) area.releasePointerCapture(pointerId); } catch (_) {}
      if (tap) pendingClick = pressed;
      if (didMove || longPress) blockClickUntil = performance.now() + 370;
      pointerId = null; pressed = null;
    };
    area.addEventListener('pointerup', e => end(e, false));
    area.addEventListener('pointercancel', e => end(e, true));
    area.addEventListener('lostpointercapture', e => { if (active) end(e, true); });
    area.addEventListener('click', e => {
      if (performance.now() < blockClickUntil) {
        e.preventDefault(); e.stopImmediatePropagation(); return;
      }
      const target = pendingClick || e.target.closest('button[data-image],button[data-review]');
      pendingClick = null;
      if (target) {
        e.preventDefault();
        activate(target); // touch/mouse after pointer capture, keyboard and synthetic clicks
      }
    }, true);
  }

  // Stop off-screen carousels to conserve CPU/GPU and battery on mobile.
  const visible = new WeakMap();
  const watchVisibility = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => entries.forEach(e => visible.set(e.target, e.isIntersecting)), { rootMargin: '420px 0px' })
    : null;
  function observe(element) { visible.set(element, !watchVisibility); if (watchVisibility) watchVisibility.observe(element); }
  function canAuto(element) { return !reduceMotion.matches && !document.hidden && visible.get(element); }

  // Continuous, understated 3D curved ribbon. No hovered pause, ever.
  const depthGalleries = $$('.gallery3d').map(root => {
    const stage = $('.depth-stage', root);
    const cards = $$('.cover-card', root);
    const dir = Number(root.dataset.direction) || -1;
    let offset = 0, held = false;
    stage.tabIndex = 0;
    observe(stage);
    const render = () => {
      const count = cards.length;
      const viewport = window.innerWidth;
      const mobile = viewport <= 600;
      const spacing = viewport <= 375 ? 183 : mobile ? 205 : viewport <= 1000 ? 236 : viewport <= 1350 ? 265 : 289;
      const showRange = mobile ? 3 : 4;
      cards.forEach((card, index) => {
        let delta = index - ((offset % count + count) % count);
        if (delta > count / 2) delta -= count;
        if (delta < -count / 2) delta += count;
        const abs = Math.abs(delta);
        const shown = abs < showRange;
        card.style.visibility = shown ? 'visible' : 'hidden';
        card.style.pointerEvents = shown ? 'auto' : 'none';
        card.tabIndex = shown ? 0 : -1;
        if (!shown) return;
        // Only load near-visible assets; don't decode 39 photos in a burst.
        const image = card.querySelector('img[data-src]');
        if (image && visible.get(stage)) {
          image.src = image.dataset.src;
          image.removeAttribute('data-src');
          image.loading = 'eager';
        }
        card.style.zIndex = String(100 - Math.round(abs * 5));
        const x = delta * spacing;
        const y = -12 + abs * abs * (mobile ? 3 : 4.8);
        const z = -abs * (mobile ? 6 : 10);
        const rotate = Math.max(-3.2, Math.min(3.2, -delta * 0.75));
        const tilt = Math.max(-5, Math.min(5, -delta * 1.5));
        const scale = Math.max(0.9, 1 - abs * 0.024);
        card.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${tilt.toFixed(2)}deg) rotateZ(${rotate.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        card.style.opacity = String(Math.max(.78,1-abs*.055));
      });
    };
    render();
    bindDrag(stage, {
      hold: value => { held = value; },
      drag: dx => { offset -= dx / (window.innerWidth < 601 ? 190 : 265); render(); }
    });
    stage.addEventListener('keydown', e => {
      if (e.target !== stage) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault(); offset += e.key === 'ArrowRight' ? 1 : -1; render();
      }
    });
    return { stage, render, advance: dt => {
      if (canAuto(stage) && !held && !photoDialog?.open && !reviewDialog?.open) {
        offset += -dir * dt * 0.00018;
        render();
      }
    }};
  });

  // Flat marquees for hands and feet, and review cards. Two identical groups
  // guarantee seamless endless motion with no sudden missing images.
  function makeEndless(clip, track, direction, velocity) {
    const group = document.createElement('div');
    group.className = clip.classList.contains('reviews-viewport') ? 'reviews-group' : 'flat-group';
    while (track.firstChild) group.appendChild(track.firstChild);
    track.appendChild(group);
    const clone = group.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    $$('button', clone).forEach(el => el.tabIndex = -1);
    track.appendChild(clone);
    let distance = 0, groupWidth = group.getBoundingClientRect().width;
    let held = false;
    const normalize = () => {
      if (groupWidth <= 0) return;
      distance = ((distance % groupWidth) + groupWidth) % groupWidth;
    };
    const render = () => {
      normalize();
      // For right-moving content, shift starting at negative half and move toward 0.
      const x = direction > 0 ? distance - groupWidth : -distance;
      track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    };
    render();
    bindDrag(clip, {
      hold: value => { held = value; },
      drag: dx => { distance += (direction > 0 ? 1 : -1) * dx; render(); }
    });
    observe(clip);
    const resize = () => { groupWidth = group.getBoundingClientRect().width; render(); };
    return {
      resize,
      advance: dt => {
        if (canAuto(clip) && !held && !photoDialog?.open && !reviewDialog?.open) {
          distance += velocity * dt / 1000;
          render();
        }
      }
    };
  }
  const loops = $$('.flat-gallery').map(root => {
    const clip = $('.flat-viewport', root);
    return makeEndless(clip, $('.flat-track', root), Number(root.dataset.direction) || -1, 26);
  });
  const reviewClip = $('#reviews-viewport');
  if (reviewClip) loops.push(makeEndless(reviewClip, $('.reviews-track', reviewClip), -1, 47));
  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      depthGalleries.forEach(g => g.render());
      loops.forEach(g => g.resize());
    });
  }, { passive: true });

  // True seamless pink stripe: duplicate an *entire viewport-filling set*.
  // Both groups are equal; animating exactly one group width never exposes a gap.
  const marquee = $('.marquee');
  if (marquee) {
    const stripe = $('.marquee-track', marquee);
    const template = $('span', stripe)?.cloneNode(true);
    let lastWidth = 0;
    const buildMarquee = () => {
      if (!template) return;
      const width = Math.max(1,marquee.clientWidth);
      if (Math.abs(width-lastWidth) < 3) return;
      lastWidth = width;
      stripe.replaceChildren();
      const unit = document.createElement('div');
      unit.className = 'marquee-group';
      unit.appendChild(template.cloneNode(true));
      stripe.appendChild(unit);
      const singleWidth = unit.scrollWidth || 400;
      const count = Math.max(2,Math.ceil((width+singleWidth)/singleWidth));
      for(let i=1;i<count;i++) unit.appendChild(template.cloneNode(true));
      const duplicate = unit.cloneNode(true);
      duplicate.setAttribute('aria-hidden','true');
      stripe.appendChild(duplicate);
      stripe.style.setProperty('--marquee-duration', `${(unit.scrollWidth / 78).toFixed(2)}s`);
    };
    buildMarquee();
    if ('ResizeObserver' in window) new ResizeObserver(buildMarquee).observe(marquee);
    else window.addEventListener('resize',buildMarquee,{passive:true});
  }

  // A single requestAnimationFrame scheduler for all galleries. Frames are
  // capped near 30 fps for battery efficiency; offscreen loops do no work.
  let previousTime = 0;
  function animate(t) {
    if (t - previousTime >= (window.innerWidth <= 600 ? 38 : 30)) {
      const dt = previousTime ? Math.min(75, t - previousTime) : 33;
      previousTime = t;
      depthGalleries.forEach(g => g.advance(dt));
      loops.forEach(g => g.advance(dt));
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();

/* v2: horário ao vivo (fuso de Campo Grande) + fotos aparecem suaves ao carregar */
(() => {
  const badge = document.getElementById('openBadge');
  if (badge) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Campo_Grande', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const day = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(get('weekday'));
    const mins = (parseInt(get('hour'), 10) % 24) * 60 + parseInt(get('minute'), 10);
    const close = day === 0 ? 0 : day === 6 ? 20 * 60 : 18 * 60;
    const open = day !== 0 && mins >= 8 * 60 && mins < close;
    badge.textContent = open ? 'Aberto agora' : 'Fechado agora';
    badge.classList.toggle('is-closed', !open);
    badge.hidden = false;
    document.querySelectorAll('.space-hours li').forEach(li => {
      if (li.dataset.days.split(',').map(Number).includes(day)) li.classList.add('is-today');
    });
  }
  const sel = '.cover-card img, .flat-card img';
  const done = img => img.classList.add('is-loaded');
  document.addEventListener('load', e => { if (e.target.matches && e.target.matches(sel)) done(e.target); }, true);
  const sweep = () => document.querySelectorAll(sel).forEach(img => { if (img.complete && img.naturalWidth) done(img); });
  sweep(); setTimeout(sweep, 1500); window.addEventListener('load', sweep);
})();

/* v3: profundidade nas fotos de fundo das faixas */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const bgs = [...document.querySelectorAll('.bridge-bg')];
  if (!bgs.length) return;
  let ticking = false;
  const run = () => {
    const vh = innerHeight;
    bgs.forEach(bg => {
      const r = bg.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      bg.style.transform = `translate3d(0,${(p * -90).toFixed(1)}px,0) scale(1.05)`;
    });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
  run();
})();
