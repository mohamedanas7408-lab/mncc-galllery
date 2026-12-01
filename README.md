# MNCC GALLERY

**Club:** MNCC BOYS CRICKET CLUB  
**Subtitle:** MNCC புகைப்படக் காட்சியகம்  
**Motto:** Our Team | Our Pride | Our Memories — *MNCC GALLERY – Every Victory is a Memory!*

## Pages Included
- `index.html` — Home Page (Featured Spotlight Showcase + All Uploaded Club Photos)
- `gallery.html` — Searchable All Photos Gallery
- `upload.html` — Admin-Only Multi-Photo Upload (no size limit, redirects to Home showcase)
- `about.html` — About Us

## Club Logo
The club logo is stored at:
```text
images/mncc-logo.webp
```

## Connecting Firebase (Admin-Only Upload)
1. Create a Firebase project and enable **Authentication (Email/Password)**, **Cloud Firestore**, **Firebase Storage**, and **Firebase Hosting**.
2. In Firebase Console -> **Authentication -> Users**, create the admin user `mohamedanas@mncc.local` (the login form automatically maps username `mohamedanas` to `mohamedanas@mncc.local` when Firebase is active; do not enable public sign-up).
3. Open `js/firebase-config.js` and replace the placeholder `firebaseConfig` values with your Firebase Web App credentials.
4. Deploy the security rules and hosting site with the Firebase CLI:
   ```bash
   firebase login
   firebase use --add
   firebase deploy
   ```

> Before Firebase credentials are added, the site automatically runs in **Local Preview Mode** using browser `IndexedDB` so you can sign in with the admin username and password, upload photos, and view them showcased on the Home Page immediately.
