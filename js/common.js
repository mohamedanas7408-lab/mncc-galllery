/**
 * Shared layout, navigation, logo fallback, lightbox, and helpers for MNCC GALLERY.
 */

export const NAV_ITEMS = [
  { href: 'index.html', label: 'Home' },
  { href: 'gallery.html', label: 'Photo Gallery' },
  { href: 'upload.html', label: 'Admin Upload', isUpload: true },
  { href: 'about.html', label: 'About Us' }
];

// Inline SVG fallback crest shown only if images/mncc-logo.webp is not present
const FALLBACK_CREST_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f3d675"/>
      <stop offset="50%" stop-color="#d4af37"/>
      <stop offset="100%" stop-color="#9e7b18"/>
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="96" fill="#09090c" stroke="url(#g)" stroke-width="6"/>
  <circle cx="100" cy="100" r="82" fill="none" stroke="url(#g)" stroke-width="1.5" stroke-dasharray="4 4"/>
  <path d="M58 142 L142 58" stroke="url(#g)" stroke-width="10" stroke-linecap="round"/>
  <path d="M52 148 L66 134" stroke="#fff1b8" stroke-width="14" stroke-linecap="round"/>
  <circle cx="132" cy="126" r="16" fill="url(#g)"/>
  <text x="100" y="64" text-anchor="middle" fill="url(#g)" font-family="Georgia, serif" font-weight="bold" font-size="26" letter-spacing="3">MNCC</text>
  <text x="100" y="166" text-anchor="middle" fill="#f3d675" font-family="Arial, sans-serif" font-weight="bold" font-size="11" letter-spacing="1.5">CRICKET CLUB</text>
</svg>`);

export function attachLogoFallback(imgElement) {
  if (!imgElement) return;
  imgElement.addEventListener('error', () => {
    if (imgElement.dataset.fallbackApplied) return;
    imgElement.dataset.fallbackApplied = 'true';
    imgElement.src = FALLBACK_CREST_SVG;
  });
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatDate(value) {
  if (!value) return 'Just now';
  const date = typeof value?.toDate === 'function' ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function initLayout(activeHref) {
  const headerSlot = document.getElementById('site-header');
  if (headerSlot) {
    const linksHtml = NAV_ITEMS.map((item) => {
      const classes = ['nav-link'];
      if (item.isUpload) classes.push('nav-upload');
      if (item.href === activeHref) classes.push('active');
      return `<a class="${classes.join(' ')}" href="${item.href}">${escapeHtml(item.label)}</a>`;
    }).join('');

    headerSlot.className = 'site-header';
    headerSlot.innerHTML = `
      <div class="container header-inner">
        <a class="brand-link" href="index.html" aria-label="MNCC Gallery Home">
          <div class="brand-logo-wrap">
            <img src="images/mncc-logo.webp" alt="MNCC Boys Cricket Club Logo" class="mncc-logo-img" />
          </div>
          <div class="brand-text">
            <span class="brand-name">MNCC GALLERY</span>
            <span class="brand-sub">MNCC BOYS CRICKET CLUB</span>
          </div>
        </a>
        <button class="nav-toggle" type="button" aria-label="Toggle navigation" aria-expanded="false">☰</button>
        <nav class="main-nav" aria-label="Primary Navigation">
          ${linksHtml}
        </nav>
      </div>
    `;

    const toggle = headerSlot.querySelector('.nav-toggle');
    const nav = headerSlot.querySelector('.main-nav');
    toggle?.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  const footerSlot = document.getElementById('site-footer');
  if (footerSlot) {
    footerSlot.className = 'site-footer';
    footerSlot.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <h3 class="footer-title">MNCC GALLERY</h3>
            <p class="tamil-title" lang="ta" style="font-size: 0.98rem; margin-bottom: 8px;"><span class="english-brand" lang="en">MNCC</span> புகைப்படக் காட்சியகம்</p>
            <p class="footer-text">Our Team | Our Pride | Our Memories</p>
            <p class="footer-text" style="margin-top: 6px; color: var(--gold-light);">MNCC GALLERY – Every Victory is a Memory!</p>
          </div>
          <div>
            <h3 class="footer-title">Explore</h3>
            <ul class="footer-links">
              <li><a href="index.html">Home</a></li>
              <li><a href="gallery.html">Photo Gallery</a></li>
              <li><a href="about.html">About Us</a></li>
            </ul>
          </div>
          <div>
            <h3 class="footer-title">Club Administration</h3>
            <ul class="footer-links">
              <li><a href="upload.html">Admin Upload</a></li>
            </ul>
          </div>
        </div>
        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} MNCC BOYS CRICKET CLUB. All rights reserved.</span>
          <span>Public Photo Gallery &bull; Admin Upload Only</span>
        </div>
      </div>
    `;
  }

  document.querySelectorAll('.mncc-logo-img').forEach(attachLogoFallback);
}

export function ensureLightbox() {
  let modal = document.getElementById('lightbox-modal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'lightbox-modal';
  modal.className = 'lightbox-modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.innerHTML = `
    <div class="lightbox-content">
      <button class="lightbox-close" type="button" aria-label="Close photo viewer">&times;</button>
      <div class="lightbox-image-wrap">
        <img id="lightbox-img" src="" alt="" />
      </div>
      <div class="lightbox-details">
        <span class="lightbox-badge">MNCC GALLERY</span>
        <h2 id="lightbox-title" class="lightbox-title"></h2>
        <p id="lightbox-desc" class="lightbox-desc"></p>
        <div class="lightbox-meta">
          <span id="lightbox-uploader"></span>
          <span id="lightbox-date"></span>
        </div>
        <div id="lightbox-admin-actions" style="display: none; margin-top: 8px;">
          <button id="lightbox-delete-btn" class="btn btn-outline btn-sm" type="button" style="border-color: var(--danger); color: var(--danger); width: 100%;">Delete Photo (Admin)</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const closeModal = () => modal.classList.remove('open');
  modal.querySelector('.lightbox-close').addEventListener('click', closeModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.classList.contains('open')) {
      closeModal();
    }
  });

  return modal;
}

export function openLightbox(photo, { isAdmin = false, onDelete = null } = {}) {
  const modal = ensureLightbox();
  modal.querySelector('#lightbox-img').src = photo.imageUrl;
  modal.querySelector('#lightbox-img').alt = photo.title || 'MNCC Photo';
  modal.querySelector('#lightbox-title').textContent = photo.title || 'MNCC Memory';
  modal.querySelector('#lightbox-desc').textContent = photo.description || 'MNCC Boys Cricket Club memory.';
  modal.querySelector('#lightbox-uploader').textContent = `Uploaded by: ${photo.uploaderName || 'MNCC Admin'}`;
  modal.querySelector('#lightbox-date').textContent = `Uploaded: ${formatDate(photo.createdAt)}`;

  const adminWrap = modal.querySelector('#lightbox-admin-actions');
  const deleteBtn = modal.querySelector('#lightbox-delete-btn');
  if (isAdmin && typeof onDelete === 'function') {
    adminWrap.style.display = 'block';
    deleteBtn.disabled = false;
    deleteBtn.textContent = 'Delete Photo (Admin)';
    deleteBtn.onclick = async () => {
      deleteBtn.disabled = true;
      deleteBtn.textContent = 'Deleting...';
      try {
        await onDelete(photo);
        modal.classList.remove('open');
      } catch (err) {
        alert(err.message || 'Failed to delete photo.');
        deleteBtn.disabled = false;
        deleteBtn.textContent = 'Delete Photo (Admin)';
      }
    };
  } else {
    adminWrap.style.display = 'none';
    deleteBtn.onclick = null;
  }

  modal.classList.add('open');
}
