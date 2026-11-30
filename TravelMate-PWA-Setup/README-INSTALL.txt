TRAVELMATE PWA SETUP
====================

1. Extract this ZIP into your Next.js project root, preserving folder paths.
   It contains:
   - app/layout.tsx (updated metadata and PWA registration)
   - app/components/PWARegister.tsx
   - app/components/layout/AppHeader.tsx (Install App button)
   - public/manifest.webmanifest
   - public/sw.js
   - public/offline.html
   - public/icons/*

2. Open PWA_STYLES.css and append its contents to app/globals.css.
   Do not replace your existing globals.css.

3. Ensure your project has lucide-react installed:
   npm install lucide-react

4. Start locally:
   npm run dev
   PWA installation can be tested on localhost in supported browsers.

5. For public users, deploy the site to an HTTPS domain. PWA installation
   generally requires HTTPS (localhost is allowed for development).

ANDROID:
- Open the deployed website in Chrome.
- Tap Install App in the header. If Chrome does not offer the prompt yet,
  use Chrome menu > Install app / Add to Home screen.

IPHONE:
- Open the deployed website in Safari.
- Tap Install App in the header.
- Follow Share > Add to Home Screen > Add.

IMPORTANT:
- The service worker deliberately does not cache authenticated pages,
  Supabase responses, or personal travel records.
- Offline mode shows an offline message; it does not make the private
  dashboard or saved records available offline.
- If your app uses a custom Next.js basePath, update the manifest and
  service worker paths accordingly.
