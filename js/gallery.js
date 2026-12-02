/**
 * Gallery rendering, home page spotlight showcase, search, and lightbox for MNCC GALLERY.
 */

import { escapeHtml, formatDate, openLightbox } from './common.js';
import { GALLERY_PHOTOS } from './photos.js';

function renderSpotlight(container, photos) {
  if (!container) return;

  if (!photos.length) {
    container.innerHTML = '';
    return;
  }

  let activeIndex = 0;

  container.innerHTML = `
    <div class="spotlight-card">
      <div class="spotlight-main">
        <div class="spotlight-stage" id="spotlight-stage" role="button" tabindex="0" aria-label="Open featured photo">
          <img id="spotlight-img" src="" alt="" />
          ${photos.length > 1 ? '<button type="button" class="spotlight-nav-btn spotlight-prev" id="spotlight-prev" aria-label="Previous photo">&lsaquo;</button><button type="button" class="spotlight-nav-btn spotlight-next" id="spotlight-next" aria-label="Next photo">&rsaquo;</button>' : ''}
        </div>
        <div class="spotlight-info">
          <div>
            <span class="spotlight-badge">Home Showcase &bull; Featured</span>
            <h3 id="spotlight-title" class="spotlight-title" style="margin-top: 12px;"></h3>
            <p id="spotlight-desc" class="spotlight-desc" style="margin-top: 10px;"></p>
          </div>
          <div>
            <div class="spotlight-meta">
              <span>MNCC Boys Cricket Club</span>
              <span id="spotlight-date"></span>
            </div>
            <button id="spotlight-open-btn" type="button" class="btn btn-gold btn-sm" style="width: 100%; margin-top: 12px;">View Full Photo</button>
          </div>
        </div>
      </div>
      ${photos.length > 1 ? '<div class="spotlight-thumbs" id="spotlight-thumbs"></div>' : ''}
    </div>
  `;

  const imgEl = container.querySelector('#spotlight-img');
  const titleEl = container.querySelector('#spotlight-title');
  const descEl = container.querySelector('#spotlight-desc');
  const dateEl = container.querySelector('#spotlight-date');
  const stageEl = container.querySelector('#spotlight-stage');
  const openBtn = container.querySelector('#spotlight-open-btn');
  const thumbsWrap = container.querySelector('#spotlight-thumbs');

  if (thumbsWrap) {
    photos.forEach((photo, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spotlight-thumb-btn';
      btn.setAttribute('aria-label', `Showcase photo ${idx + 1}`);
      btn.innerHTML = `<img src="${escapeHtml(photo.imageUrl)}" alt="${escapeHtml(photo.title || 'MNCC Photo')}" loading="lazy" />`;
      btn.addEventListener('click', () => {
        activeIndex = idx;
        updateSpotlight();
      });
      thumbsWrap.appendChild(btn);
    });
  }

  const updateSpotlight = () => {
    const photo = photos[activeIndex];
    if (!photo) return;
    imgEl.src = photo.imageUrl;
    imgEl.alt = photo.title || 'MNCC Showcase Photo';
    titleEl.textContent = photo.title || 'MNCC Memory';
    descEl.textContent = photo.description || 'MNCC Boys Cricket Club memory.';
    dateEl.textContent = formatDate(photo.date || photo.createdAt);

    if (thumbsWrap) {
      thumbsWrap.querySelectorAll('.spotlight-thumb-btn').forEach((btn, idx) => {
        btn.classList.toggle('active', idx === activeIndex);
      });
    }
  };

  const openCurrent = () => {
    const photo = photos[activeIndex];
    if (photo) openLightbox(photo);
  };

  stageEl.addEventListener('click', (e) => {
    if (e.target.closest('.spotlight-nav-btn')) return;
    openCurrent();
  });
  stageEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCurrent();
    }
  });
  openBtn.addEventListener('click', openCurrent);

  container.querySelector('#spotlight-prev')?.addEventListener('click', (e) => {
    e.stopPropagation();
    activeIndex = (activeIndex - 1 + photos.length) % photos.length;
    updateSpotlight();
  });

  container.querySelector('#spotlight-next')?.addEventListener('click', (e) => {
    e.stopPropagation();
    activeIndex = (activeIndex + 1) % photos.length;
    updateSpotlight();
  });

  updateSpotlight();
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

    renderSpotlight(spotlightEl, allPhotos);
    renderPhotoGrid(gridEl, filtered);
  };

  searchInput?.addEventListener('input', applyFilters);
  applyFilters();
}
