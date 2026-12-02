/**
 * Gallery rendering, 2-second 3D auto-showcase, search, and lightbox for MNCC GALLERY.
 */

import { escapeHtml, formatDate, openLightbox } from './common.js';
import { GALLERY_PHOTOS } from './photos.js';

const AUTO_MOVE_MS = 2000;

function getCircularOffset(index, activeIndex, total) {
  let diff = index - activeIndex;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

function getPositionClass(offset) {
  if (offset === 0) return 'pos-center';
  if (offset === -1) return 'pos-left-1';
  if (offset === 1) return 'pos-right-1';
  if (offset === -2) return 'pos-left-2';
  if (offset === 2) return 'pos-right-2';
  return 'pos-hidden';
}

function renderSpotlight3D(container, photos) {
  if (!container) return;

  if (!photos.length) {
    container.innerHTML = '';
    return;
  }

  let activeIndex = 0;
  let isPaused = false;
  let timerId = null;

  container.innerHTML = `
    <div class="showcase-3d-wrap" id="showcase-3d-wrap">
      <div class="showcase-3d-header">
        <span class="showcase-3d-badge">
          <span class="showcase-3d-dot"></span>
          3D Live Showcase &bull; Auto Move (2s)
        </span>
        <div class="showcase-3d-controls">
          <span id="showcase-3d-counter" class="showcase-3d-counter">01 / ${String(photos.length).padStart(2, '0')}</span>
          <button id="showcase-3d-toggle" class="btn btn-outline btn-sm" type="button">Pause</button>
          <button id="showcase-3d-open" class="btn btn-gold btn-sm" type="button">Full View</button>
        </div>
      </div>

      <div class="showcase-3d-stage" id="showcase-3d-stage">
        <button id="showcase-3d-prev" class="showcase-3d-arrow showcase-3d-prev" type="button" aria-label="Previous photo">&lsaquo;</button>
        <button id="showcase-3d-next" class="showcase-3d-arrow showcase-3d-next" type="button" aria-label="Next photo">&rsaquo;</button>
      </div>

      <div class="showcase-3d-footer">
        <div class="showcase-3d-thumbs" id="showcase-3d-thumbs"></div>
      </div>
    </div>
  `;

  const wrapEl = container.querySelector('#showcase-3d-wrap');
  const stageEl = container.querySelector('#showcase-3d-stage');
  const counterEl = container.querySelector('#showcase-3d-counter');
  const toggleBtn = container.querySelector('#showcase-3d-toggle');
  const openBtn = container.querySelector('#showcase-3d-open');
  const thumbsEl = container.querySelector('#showcase-3d-thumbs');

  const cardElements = photos.map((photo, idx) => {
    const card = document.createElement('div');
    card.className = 'showcase-3d-card';
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.innerHTML = `
      <img src="${escapeHtml(photo.imageUrl)}" alt="${escapeHtml(photo.title || 'MNCC Club Photo')}" loading="eager" />
      <div class="showcase-3d-card-caption">
        <strong style="display: block; font-size: 1rem;">${escapeHtml(photo.title || 'MNCC Memory')}</strong>
        <span style="font-size: 0.82rem; color: #f3d675;">MNCC Boys Cricket Club &bull; ${escapeHtml(formatDate(photo.date))}</span>
      </div>
    `;
    card.addEventListener('click', () => {
      if (idx === activeIndex) {
        openLightbox(photo);
      } else {
        activeIndex = idx;
        update3DStage();
      }
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (idx === activeIndex) {
          openLightbox(photo);
        } else {
          activeIndex = idx;
          update3DStage();
        }
      }
    });
    stageEl.appendChild(card);
    return card;
  });

  const thumbButtons = photos.map((photo, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'spotlight-thumb-btn';
    btn.setAttribute('aria-label', `Select photo ${idx + 1}`);
    btn.innerHTML = `<img src="${escapeHtml(photo.imageUrl)}" alt="${escapeHtml(photo.title || 'MNCC Photo')}" loading="lazy" />`;
    btn.addEventListener('click', () => {
      activeIndex = idx;
      update3DStage();
    });
    thumbsEl.appendChild(btn);
    return btn;
  });

  const update3DStage = () => {
    const total = photos.length;
    counterEl.textContent = `${String(activeIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

    cardElements.forEach((card, idx) => {
      const offset = getCircularOffset(idx, activeIndex, total);
      const posClass = getPositionClass(offset);
      card.className = `showcase-3d-card ${posClass}`;
    });

    thumbButtons.forEach((btn, idx) => {
      btn.classList.toggle('active', idx === activeIndex);
    });

    const activeThumb = thumbButtons[activeIndex];
    if (activeThumb && thumbsEl) {
      const targetLeft = activeThumb.offsetLeft - thumbsEl.clientWidth / 2 + activeThumb.clientWidth / 2;
      thumbsEl.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  };

  const nextSlide = () => {
    activeIndex = (activeIndex + 1) % photos.length;
    update3DStage();
  };

  const prevSlide = () => {
    activeIndex = (activeIndex - 1 + photos.length) % photos.length;
    update3DStage();
  };

  const startAutoPlay = () => {
    if (timerId) clearInterval(timerId);
    if (photos.length <= 1 || isPaused) return;
    timerId = setInterval(nextSlide, AUTO_MOVE_MS);
  };

  const stopAutoPlay = () => {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  };

  container.querySelector('#showcase-3d-prev').addEventListener('click', (e) => {
    e.stopPropagation();
    prevSlide();
    startAutoPlay();
  });

  container.querySelector('#showcase-3d-next').addEventListener('click', (e) => {
    e.stopPropagation();
    nextSlide();
    startAutoPlay();
  });

  openBtn.addEventListener('click', () => {
    openLightbox(photos[activeIndex]);
  });

  toggleBtn.addEventListener('click', () => {
    isPaused = !isPaused;
    toggleBtn.textContent = isPaused ? 'Play' : 'Pause';
    if (isPaused) {
      stopAutoPlay();
    } else {
      startAutoPlay();
    }
  });

  wrapEl.addEventListener('mouseenter', stopAutoPlay);
  wrapEl.addEventListener('mouseleave', startAutoPlay);

  update3DStage();
  startAutoPlay();
}

function createPhotoCard(photo) {
  const card = document.createElement('article');
  card.className = 'photo-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', `View photo: ${photo.title || 'MNCC Photo'}`);

  card.innerHTML = `
    <div class="photo-thumb-wrap">
      <img src="${escapeHtml(photo.imageUrl)}" alt="${escapeHtml(photo.title || 'MNCC Photo')}" loading="lazy" />
    </div>
    <div class="photo-card-body">
      <h3 class="photo-card-title">${escapeHtml(photo.title || 'MNCC Memory')}</h3>
      <p class="photo-card-desc">${escapeHtml(photo.description || 'MNCC Boys Cricket Club memory.')}</p>
      <div class="photo-card-meta">
        <span>MNCC Boys Cricket Club</span>
        <span>${escapeHtml(formatDate(photo.date || photo.createdAt))}</span>
      </div>
    </div>
  `;

  const open = () => openLightbox(photo);
  card.addEventListener('click', open);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });

  return card;
}

function renderPhotoGrid(gridEl, photos) {
  gridEl.innerHTML = '';

  if (!photos.length) {
    gridEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏏</div>
        <h3>Club Photos Coming Soon</h3>
        <p>MNCC Boys Cricket Club memories will appear right here for everyone to view.</p>
      </div>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();
  photos.forEach((photo) => fragment.appendChild(createPhotoCard(photo)));
  gridEl.appendChild(fragment);
}

export function initGalleryView({ limit = 0 } = {}) {
  const spotlightEl = document.getElementById('home-spotlight');
  const gridEl = document.getElementById('photo-grid');
  const searchInput = document.getElementById('gallery-search');
  const countEl = document.getElementById('photo-count');
  const statTotalEl = document.getElementById('stat-total');

  if (!gridEl) return;

  const allPhotos = [...GALLERY_PHOTOS];
  if (statTotalEl) statTotalEl.textContent = String(allPhotos.length);

  renderSpotlight3D(spotlightEl, allPhotos);

  const applyFilters = () => {
    const queryText = (searchInput?.value || '').trim().toLowerCase();
    let filtered = allPhotos;

    if (queryText) {
      filtered = filtered.filter((p) => {
        const hay = `${p.title || ''} ${p.description || ''}`.toLowerCase();
        return hay.includes(queryText);
      });
    }

    if (limit > 0) {
      filtered = filtered.slice(0, limit);
    }

    if (countEl) {
      countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'photo' : 'photos'}`;
    }

    renderPhotoGrid(gridEl, filtered);
  };

  searchInput?.addEventListener('input', applyFilters);
  applyFilters();
}
