/**
 * Admin-only multi-photo upload controller with unified dropzone previews,
 * username/password sign-in, no file size limit, and Home Page showcase redirect.
 */

import { escapeHtml } from './common.js';
import { renderModeBanner } from './gallery.js';
import {
  onAdminAuthChange,
  signInAdmin,
  signOutAdmin,
  uploadPhotosBatch,
  validateImageFile
} from './storage-service.js';

export function initUploadPage() {
  renderModeBanner();

  const loginCard = document.getElementById('admin-login-card');
  const loginForm = document.getElementById('admin-login-form');
  const loginUsername = document.getElementById('admin-username');
  const loginPassword = document.getElementById('admin-password');
  const loginBtn = document.getElementById('admin-login-btn');
  const loginAlert = document.getElementById('admin-login-alert');

  const uploadPanel = document.getElementById('upload-panel');
  const adminBadgeUser = document.getElementById('admin-signed-user');
  const signOutBtn = document.getElementById('admin-signout-btn');

  const form = document.getElementById('upload-form');
  const fileInput = document.getElementById('photo-file');
  const dropzone = document.getElementById('upload-dropzone');
  const summaryEl = document.getElementById('dropzone-summary');
  const countEl = document.getElementById('dropzone-count');
  const clearBtn = document.getElementById('dropzone-clear');
  const previewsEl = document.getElementById('dropzone-previews');
  const titleInput = document.getElementById('photo-title');
  const descInput = document.getElementById('photo-description');
  const uploaderInput = document.getElementById('photo-uploader');
  const descCount = document.getElementById('desc-count');
  const progressWrap = document.getElementById('upload-progress-wrap');
  const progressBar = document.getElementById('upload-progress-bar');
  const progressLabel = document.getElementById('upload-progress-label');
  const alertBox = document.getElementById('upload-alert');
  const submitBtn = document.getElementById('upload-submit-btn');

  let selectedFiles = [];

  const showAlert = (box, type, message) => {
    box.className = `alert-box visible ${type}`;
    box.textContent = message;
  };

  const clearAlert = (box) => {
    box.className = 'alert-box';
    box.textContent = '';
  };

  const formatBytes = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const renderPreviews = () => {
    previewsEl.innerHTML = '';

    if (!selectedFiles.length) {
      summaryEl.classList.remove('visible');
      previewsEl.classList.remove('visible');
      return;
    }

    const totalSize = selectedFiles.reduce((sum, f) => sum + f.size, 0);
    countEl.textContent = `${selectedFiles.length} ${selectedFiles.length === 1 ? 'photo' : 'photos'} selected (${formatBytes(totalSize)})`;
    summaryEl.classList.add('visible');
    previewsEl.classList.add('visible');

    selectedFiles.forEach((file, index) => {
      const item = document.createElement('div');
      item.className = 'dropzone-thumb';
      item.title = file.name;

      const img = document.createElement('img');
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => URL.revokeObjectURL(objectUrl);
      img.src = objectUrl;
      img.alt = escapeHtml(file.name);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'dropzone-thumb-remove';
      removeBtn.setAttribute('aria-label', `Remove ${file.name}`);
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedFiles.splice(index, 1);
        renderPreviews();
      });

      item.appendChild(img);
      item.appendChild(removeBtn);
      previewsEl.appendChild(item);
    });
  };

  const addFiles = async (fileList) => {
    clearAlert(alertBox);
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;

    const errors = [];
    for (const file of incoming) {
      try {
        await validateImageFile(file);
        const alreadyAdded = selectedFiles.some(
          (existing) => existing.name === file.name && existing.size === file.size && existing.lastModified === file.lastModified
        );
        if (!alreadyAdded) {
          selectedFiles.push(file);
        }
      } catch (err) {
        errors.push(err.message);
      }
    }

    fileInput.value = '';
    renderPreviews();

    if (errors.length) {
      showAlert(alertBox, 'error', errors[0]);
    }
  };

  onAdminAuthChange((user) => {
    if (user) {
      loginCard.style.display = 'none';
      uploadPanel.style.display = 'block';
      adminBadgeUser.textContent = user.email || 'mohamedanas';
      clearAlert(loginAlert);
    } else {
      loginCard.style.display = 'block';
      uploadPanel.style.display = 'none';
    }
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert(loginAlert);
    loginBtn.disabled = true;

    try {
      await signInAdmin(loginUsername.value, loginPassword.value);
      loginForm.reset();
    } catch (err) {
      showAlert(loginAlert, 'error', err.message || 'Invalid username or password.');
    } finally {
      loginBtn.disabled = false;
    }
  });

  signOutBtn.addEventListener('click', async () => {
    await signOutAdmin();
  });

  clearBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    selectedFiles = [];
    fileInput.value = '';
    clearAlert(alertBox);
    renderPreviews();
  });

  dropzone.addEventListener('click', (e) => {
    if (e.target.closest('.dropzone-thumb-remove') || e.target.closest('#dropzone-clear')) return;
    fileInput.click();
  });

  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer?.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files?.length) {
      addFiles(fileInput.files);
    }
  });

  descInput.addEventListener('input', () => {
    descCount.textContent = `${descInput.value.length} / 500`;
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearAlert(alertBox);

    if (!selectedFiles.length) {
      showAlert(alertBox, 'error', 'Please select at least one valid image file before uploading.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Uploading...';
    progressWrap.classList.add('visible');
    progressBar.style.width = '0%';
    progressLabel.textContent = `Preparing ${selectedFiles.length} ${selectedFiles.length === 1 ? 'photo' : 'photos'}...`;

    try {
      const result = await uploadPhotosBatch(
        {
          files: selectedFiles,
          title: titleInput.value,
          description: descInput.value,
          uploaderName: uploaderInput.value
        },
        ({ percent, currentIndex, totalCount }) => {
          progressBar.style.width = `${percent}%`;
          progressLabel.textContent = `Uploading photo ${currentIndex} of ${totalCount} (${percent}%)`;
        }
      );

      const photoWord = result.count === 1 ? 'photo' : 'photos';
      showAlert(alertBox, 'success', `${result.count} ${photoWord} uploaded! Opening Home Page showcase...`);

      form.reset();
      descCount.textContent = '0 / 500';
      selectedFiles = [];
      renderPreviews();
      progressLabel.textContent = 'Upload complete! Redirecting to Home Page showcase...';

      setTimeout(() => {
        window.location.href = 'index.html#home-showcase';
      }, 1200);
    } catch (err) {
      showAlert(alertBox, 'error', err.message || 'Upload failed. Please try again.');
      progressWrap.classList.remove('visible');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Upload & Showcase on Home Page';
    }
  });
}
