# MNCC GALLERY

**Club:** MNCC BOYS CRICKET CLUB  
**Subtitle:** MNCC புகைப்படக் காட்சியகம்  
**Motto:** Our Team | Our Pride | Our Memories — *MNCC GALLERY – Every Victory is a Memory!*

## Pages Included
- `index.html` — Home Page (Featured Spotlight Showcase + All Club Photos)
- `gallery.html` — Searchable All Photos Gallery
- `about.html` — About Us

## Adding Club Photos (Visible Live on PC & Mobile)
1. Place your image files inside `images/gallery/` (for example, `images/gallery/match-01.jpg`).
2. Add each photo entry to `GALLERY_PHOTOS` in `js/photos.js`:
   ```js
   export const GALLERY_PHOTOS = [
     {
       id: 'match-01',
       title: 'Sunday League Champions 2026',
       description: 'MNCC Boys Cricket Club victory celebration.',
       imageUrl: 'images/gallery/match-01.jpg',
       date: '2026-12-02'
     }
   ];
   ```
3. Commit and push to GitHub so Vercel automatically updates live for everyone on PC and mobile.
