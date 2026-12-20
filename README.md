# VYBE — Your Music Space

VYBE is a personal music player PWA. Its web app is hosted separately from ULTRON, while ULTRON on your PC can host one private music library shared by your devices.

## Open the correct app

- **VYBE:** open the GitHub Pages address: https://tenzinyangchen281-ui.github.io/vybe-music/
- **ULTRON:** open http://127.0.0.1:8000 on the PC where ULTRON is running.

Do not use the ULTRON localhost address as VYBE's website. The two apps have separate origins and separate offline storage. This prevents VYBE's service worker from replacing ULTRON's home screen.

## Music library and offline playback

- Import audio files you own or have permission to use from your PC or iPhone.
- Imported files are saved in that device's IndexedDB library, so local tracks can play offline.
- When ULTRON Sync is connected, imported audio is uploaded to your private PC library. The other device can then see and stream the same tracks.
- Download the arrow-marked PC tracks to save a local offline copy on the current device. Once downloaded, they play even when the PC or internet is unavailable.
- Your Playlists are stored locally and sync across connected devices through ULTRON. Playlist edits made offline sync the next time the device reconnects.
- Favourites are currently stored per device; they do not automatically sync between devices.
- Search filters your local and shared library. Previous/next controls follow the current playlist when one is open.

A PC-hosted track that has not been downloaded needs the PC to be awake, ULTRON running, and the Cloudflare connection available. Local and downloaded files remain available offline.

## Connect VYBE to ULTRON

The VYBE backend module is included in the ULTRON branch `feat/complete-vybe-music-sync`.

1. Update and start ULTRON on your PC. On startup, ULTRON prints a **VYBE pairing key** and saves it in `data/vybe/pairing-key.txt`.
2. Start the same Cloudflare Tunnel that points to ULTRON:
   ```powershell
   cloudflared tunnel --url http://localhost:8000
   ```
3. Copy the HTTPS `trycloudflare.com` URL shown by Cloudflare. In VYBE, expand **ULTRON Sync** and enter this base URL only (do not add an API path).
4. Enter the pairing key from the ULTRON PC terminal and choose **Connect & Sync**. Use the same URL and key on the PC and iPhone.
5. Imported tracks upload to the PC library while connected; playlists merge between devices during sync.

A Cloudflare Quick Tunnel URL changes when the tunnel restarts. Update the URL in VYBE on both devices when that happens.

## Privacy and limitations

- Music files, the VYBE database, and pairing key stay in ULTRON's local `data/vybe/` folder. ULTRON's `.gitignore` excludes `data/`; never commit or share that folder.
- The pairing key protects library listing, uploads, deletes, and playlist sync. Keep it private; do not paste it into chats or screenshots.
- The Cloudflare Quick Tunnel is publicly reachable by anyone who knows its URL. Keep the URL and pairing key private.
- Browser storage is device-specific. Do not clear VYBE site data unless you have another copy of locally imported music; clearing browser storage can delete local offline files.
- Import music you own or have permission to use. VYBE does not download songs from Spotify, YouTube, or other streaming services and does not provide an unlicensed catalogue.
