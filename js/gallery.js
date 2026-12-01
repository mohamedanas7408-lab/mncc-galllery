/**
 * Unified gallery rendering, home page spotlight showcase, search,
 * lightbox, and admin delete support for MNCC GALLERY.
 */

import { escapeHtml, formatDate, openLightbox } from './common.js';
import { isFirebaseConfigured } from './firebase-config.js';
import { deletePhoto, onAdminAuthChange, subscribePhotos } from './storage-service.js';

export function renderModeBanner(containerId = 'mode-banner-slot') {
  const slot = document.getElementById(containerId);
  if (!slot) return;

  if (isFirebaseConfigured()) {
    slot.innerHTML = '';
    return;
  }

  slot.innerHTML = `
    <div class="mode-banner" role="status">
      <span>
        <strong>Local Preview Mode:</strong> Photos uploaded here are stored in this browser and showcased on the Home Page. Add your Firebase keys in <code>js/firebase-config.js</code> for live cloud storage.
      </span>
      <a class="btn btn-outline btn-sm" href="upload.html">Admin Upload</a>
    </div>
  `;
}

function renderSpotlight(container, photos, { isAdmin, onDelete }) {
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
              <span id="spotlight-uploader"></span>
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
  const uploaderEl = container.querySelector('#spotlight-uploader');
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
    uploaderEl.textContent = `By ${photo.uploaderName || 'MNCC Admin'}`;
    dateEl.textContent = formatDate(photo.createdAt);

    if (thumbsWrap) {
      thumbsWrap.querySelectorAll('.spotlight-thumb-btn').forEach((btn, idx) => {
        btn.classList.toggle('active', idx === activeIndex);
      });
    }
  };

  const openCurrent = () => {
    const photo = photos[activeIndex];
    if (photo) openLightbox(photo, { isAdmin, onDelete });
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

function createPhotoCard(photo, { isAdmin, onDelete }) {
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
        <span>By ${escapeHtml(photo.uploaderName || 'MNCC Admin')}</span>
        <span>${escapeHtml(formatDate(photo.createdAt))}</span>
      </div>
    </div>
  `;

  const open = () => openLightbox(photo, { isAdmin, onDelete });
  card.addEventListener('click', open);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      open();
    }
  });

  return card;
}

function renderPhotoGrid(gridEl, photos, { isAdmin, onDelete }) {
  gridEl.innerHTML = '';

  if (!photos.length) {
    gridEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏏</div>
        <h3>No Photos in MNCC Gallery Yet</h3>
        <p>Photos uploaded by the admin will be showcased right here on the home page for everyone to view.</p>
        <a class="btn btn-gold" href="upload.html">Admin Upload</a>
      </div>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();
  photos.forEach((photo) => fragment.appendChild(createPhotoCard(photo, { isAdmin, onDelete })));
  gridEl.appendChild(fragment);
}

export async function initGalleryView({ limit = 0 } = {}) {
  const spotlightEl = document.getElementById('home-spotlight');
  const gridEl = document.getElementById('photo-grid');
  const searchInput = document.getElementById('gallery-search');
  const countEl = document.getElementById('photo-count');
  const statTotalEl = document.getElementById('stat-total');

  renderModeBanner();

  if (!gridEl) return;

  let allPhotos = [];
  let isAdmin = false;

  const handleDelete = async (photo) => {
    await deletePhoto(photo);
    allPhotos = allPhotos.filter((item) => item.id !== photo.id);
    if (statTotalEl) statTotalEl.textContent = String(allPhotos.length);
    applyFilters();
  };

  const applyFilters = () => {
    const queryText = (searchInput?.value || '').trim().toLowerCase();
    let filtered = allPhotos;

    if (queryText) {
      filtered = filtered.filter((p) => {
        const hay = `${p.title || ''} ${p.description || ''} ${p.uploaderName || ''}`.toLowerCase();
        return hay.includes(queryText);
      });
    }

    if (limit > 0) {
      filtered = filtered.slice(0, limit);
    }

    if (countEl) {
      countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'photo' : 'photos'}`;
    }

    renderSpotlight(spotlightEl, allPhotos, { isAdmin, onDelete: handleDelete });
    renderPhotoGrid(gridEl, filtered, { isAdmin, onDelete: handleDelete });
  };

  searchInput?.addEventListener('input', applyFilters);

  onAdminAuthChange((user) => {
    isAdmin = Boolean(user);
    if (allPhotos.length) applyFilters();
  });

  await subscribePhotos(
    (photos) => {
      allPhotos = photos;
      if (statTotalEl) statTotalEl.textContent = String(allPhotos.length);
      applyFilters();
    },
    (err) => {
      console.error('Failed to load photos:', err);
      gridEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">⚠️</div>
          <h3>Could Not Load Photos</h3>
          <p>${escapeHtml(err.message || 'Please check your Firebase configuration and internet connection.')}</p>
        </div>
      `;
    }
  );
}
