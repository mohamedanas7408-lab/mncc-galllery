/**
 * Unified data, admin auth, and file upload service for MNCC GALLERY.
 * Uses Firebase Auth + Firebase Storage + Cloud Firestore when configured,
 * and falls back to browser IndexedDB in Local Preview Mode before Firebase keys are added.
 */

import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

const LOCAL_ADMIN_SESSION_KEY = 'mncc_local_preview_admin';
const ADMIN_USERNAME = 'mohamedanas';
const ADMIN_PASSWORD_DIGEST = 'c4db4901:0d3ec41a';
const IDB_NAME = 'mncc_gallery_local_preview';
const IDB_STORE = 'photos';

function syncHashPair(text) {
  let h1 = 0x811c9dc5;
  let h2 = 0x12345678;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}:${h2.toString(16).padStart(8, '0')}`;
}

let firebaseServicesPromise = null;
const localAuthListeners = new Set();

async function getFirebaseServices() {
  if (!isFirebaseConfigured()) return null;
  if (!firebaseServicesPromise) {
    firebaseServicesPromise = (async () => {
      const [
        { initializeApp },
        { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged },
        { getFirestore, collection, addDoc, getDocs, onSnapshot, deleteDoc, doc, query, orderBy, serverTimestamp },
        { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject }
      ] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js'),
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js'),
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js')
      ]);

      const app = initializeApp(firebaseConfig);
      const auth = getAuth(app);
      const db = getFirestore(app);
      const storage = getStorage(app);

      return {
        auth,
        signInWithEmailAndPassword,
        signOut,
        onAuthStateChanged,
        db,
        collection,
        addDoc,
        getDocs,
        onSnapshot,
        deleteDoc,
        doc,
        query,
        orderBy,
        serverTimestamp,
        storage,
        ref,
        uploadBytesResumable,
        getDownloadURL,
        deleteObject
      };
    })();
  }
  return firebaseServicesPromise;
}

function getLocalAdminUser() {
  const email = sessionStorage.getItem(LOCAL_ADMIN_SESSION_KEY);
  return email ? { email, isLocalPreview: true } : null;
}

function notifyLocalAuthListeners() {
  const user = getLocalAdminUser();
  localAuthListeners.forEach((cb) => cb(user));
}

export async function onAdminAuthChange(callback) {
  const fb = await getFirebaseServices();
  if (fb) {
    return fb.onAuthStateChanged(fb.auth, callback);
  }
  localAuthListeners.add(callback);
  callback(getLocalAdminUser());
  return () => localAuthListeners.delete(callback);
}

export async function isAdminSignedIn() {
  const fb = await getFirebaseServices();
  if (fb) {
    return Boolean(fb.auth.currentUser);
  }
  return Boolean(getLocalAdminUser());
}

export async function signInAdmin(usernameOrEmail, password) {
  const cleanUser = String(usernameOrEmail || '').trim();
  const cleanPass = String(password || '');

  if (!cleanUser || !cleanPass) {
    throw new Error('Please enter both admin username and password.');
  }

  const fb = await getFirebaseServices();
  if (fb) {
    const authEmail = cleanUser.includes('@') ? cleanUser : `${cleanUser.toLowerCase()}@mncc.local`;
    const cred = await fb.signInWithEmailAndPassword(fb.auth, authEmail, cleanPass);
    return cred.user;
  }

  // Local Preview Mode admin verification (accepts username or @mncc.local email)
  const normalizedUser = cleanUser.toLowerCase();
  const validUser = normalizedUser === ADMIN_USERNAME || normalizedUser === `${ADMIN_USERNAME}@mncc.local`;
  if (!validUser || syncHashPair(cleanPass) !== ADMIN_PASSWORD_DIGEST) {
    throw new Error('Invalid admin username or password.');
  }

  sessionStorage.setItem(LOCAL_ADMIN_SESSION_KEY, ADMIN_USERNAME);
  notifyLocalAuthListeners();
  return getLocalAdminUser();
}

export async function signOutAdmin() {
  const fb = await getFirebaseServices();
  if (fb) {
    await fb.signOut(fb.auth);
    return;
  }
  sessionStorage.removeItem(LOCAL_ADMIN_SESSION_KEY);
  notifyLocalAuthListeners();
}

function openLocalDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        const store = db.createObjectStore(IDB_STORE, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function validateImageFile(file) {
  if (!file) {
    throw new Error('Please choose at least one image file to upload.');
  }
  if (!file.type || !file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    throw new Error(`Unsupported file "${file.name}". Only raster image files (JPG, PNG, WebP, GIF, etc.) are allowed.`);
  }
  if (file.size <= 0) {
    throw new Error(`File "${file.name}" is empty.`);
  }

  // Verify the file actually decodes as an image
  await new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      if (img.naturalWidth < 10 || img.naturalHeight < 10) {
        reject(new Error(`"${file.name}" is too small. Please upload a valid photo.`));
        return;
      }
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`"${file.name}" could not be read as a valid image.`));
    };
    img.src = objectUrl;
  });
}

function sanitizeFileName(name) {
  const base = String(name || 'photo')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-');
  return base.slice(0, 60) || 'photo.jpg';
}

function buildPhotoTitle(baseTitle, file, index, totalCount) {
  const trimmed = String(baseTitle || '').trim();
  if (trimmed.length >= 2) {
    if (totalCount === 1) return trimmed.slice(0, 100);
    const suffix = ` (${index + 1}/${totalCount})`;
    return `${trimmed.slice(0, 100 - suffix.length)}${suffix}`;
  }

  const fromName = String(file?.name || 'MNCC Photo')
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  const safeName = fromName.length >= 2 ? fromName : `MNCC Photo ${index + 1}`;
  return safeName.slice(0, 100);
}

export async function fetchPhotos() {
  const fb = await getFirebaseServices();

  if (fb) {
    const photosCol = fb.collection(fb.db, 'photos');
    const q = fb.query(photosCol, fb.orderBy('createdAt', 'desc'));
    const snapshot = await fb.getDocs(q);
    return snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));
  }

  const db = await openLocalDb();
  const items = await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const store = tx.objectStore(IDB_STORE);
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });

  return items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export async function subscribePhotos(onData, onError) {
  const fb = await getFirebaseServices();

  if (fb) {
    const photosCol = fb.collection(fb.db, 'photos');
    const q = fb.query(photosCol, fb.orderBy('createdAt', 'desc'));
    return fb.onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data()
        }));
        onData(docs);
      },
      (err) => onError?.(err)
    );
  }

  try {
    const items = await fetchPhotos();
    onData(items);
  } catch (err) {
    onError?.(err);
  }
  return () => {};
}

async function uploadSingleRecord(fb, { file, photoTitle, cleanDesc, cleanUploader }, onFileProgress) {
  if (fb) {
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${sanitizeFileName(file.name)}`;
    const storagePath = `gallery/${uniqueName}`;
    const storageRef = fb.ref(fb.storage, storagePath);

    const uploadTask = fb.uploadBytesResumable(storageRef, file, {
      contentType: file.type
    });

    await new Promise((resolve, reject) => {
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const ratio = snapshot.totalBytes > 0 ? snapshot.bytesTransferred / snapshot.totalBytes : 0;
          onFileProgress?.(ratio);
        },
        (error) => reject(error),
        () => resolve()
      );
    });

    const imageUrl = await fb.getDownloadURL(uploadTask.snapshot.ref);

    await fb.addDoc(fb.collection(fb.db, 'photos'), {
      title: photoTitle,
      description: cleanDesc,
      imageUrl,
      storagePath,
      fileSize: file.size,
      mimeType: file.type,
      uploaderName: cleanUploader,
      createdAt: fb.serverTimestamp()
    });
    return;
  }

  onFileProgress?.(0.5);
  const dataUrl = await fileToDataUrl(file);
  const db = await openLocalDb();
  const record = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: photoTitle,
    description: cleanDesc,
    imageUrl: dataUrl,
    fileSize: file.size,
    mimeType: file.type,
    uploaderName: cleanUploader,
    createdAt: Date.now()
  };

  await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).add(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  onFileProgress?.(1);
}

export async function uploadPhotosBatch({ files, title, description, uploaderName }, onProgress) {
  const fb = await getFirebaseServices();
  if (fb && !fb.auth.currentUser) {
    throw new Error('Admin sign-in is required to upload photos.');
  }
  if (!fb && !getLocalAdminUser()) {
    throw new Error('Admin sign-in is required to upload photos.');
  }

  const fileList = Array.from(files || []);
  if (!fileList.length) {
    throw new Error('Please select at least one image file to upload.');
  }

  const trimmedTitle = String(title || '').trim();
  if (trimmedTitle.length > 100) {
    throw new Error('Title must be 100 characters or fewer.');
  }
  if (trimmedTitle.length === 1) {
    throw new Error('Title must be at least 2 characters (or leave blank to use photo filenames).');
  }

  const cleanDesc = String(description || '').trim();
  const cleanUploader = String(uploaderName || '').trim() || 'MNCC Admin';

  if (cleanDesc.length > 500) {
    throw new Error('Description must be 500 characters or fewer.');
  }
  if (cleanUploader.length > 60) {
    throw new Error('Uploader name must be 60 characters or fewer.');
  }

  for (const file of fileList) {
    await validateImageFile(file);
  }

  const totalBytes = fileList.reduce((sum, f) => sum + (f.size || 1), 0);
  let completedBytes = 0;

  for (let i = 0; i < fileList.length; i += 1) {
    const file = fileList[i];
    const photoTitle = buildPhotoTitle(trimmedTitle, file, i, fileList.length);
    const fileWeight = file.size || 1;

    await uploadSingleRecord(
      fb,
      { file, photoTitle, cleanDesc, cleanUploader },
      (fileRatio) => {
        const currentTotal = completedBytes + fileWeight * fileRatio;
        const pct = Math.min(100, Math.round((currentTotal / totalBytes) * 100));
        onProgress?.({ percent: pct, currentIndex: i + 1, totalCount: fileList.length });
      }
    );

    completedBytes += fileWeight;
    const pct = Math.min(100, Math.round((completedBytes / totalBytes) * 100));
    onProgress?.({ percent: pct, currentIndex: i + 1, totalCount: fileList.length });
  }

  return {
    mode: fb ? 'firebase' : 'local',
    count: fileList.length
  };
}

export async function deletePhoto(photo) {
  const fb = await getFirebaseServices();
  if (fb) {
    if (!fb.auth.currentUser) {
      throw new Error('Admin sign-in is required to delete photos.');
    }
    if (photo.storagePath) {
      try {
        await fb.deleteObject(fb.ref(fb.storage, photo.storagePath));
      } catch (err) {
        console.warn('Storage delete warning:', err);
      }
    }
    await fb.deleteDoc(fb.doc(fb.db, 'photos', photo.id));
    return;
  }

  if (!getLocalAdminUser()) {
    throw new Error('Admin sign-in is required to delete photos.');
  }
  const db = await openLocalDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(photo.id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
