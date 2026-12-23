# VYBE — Your Music Space

VYBE is a personal music-player PWA hosted on GitHub Pages. Your own ULTRON PC runs the private music-library API. This is the simple free setup: **no Render service, no R2 bucket, no paid storage plan, and no recurring VYBE subscription**.

## How the free setup works

- **VYBE app:** https://tenzinyangchen281-ui.github.io/vybe-music/
- **Shared library:** ULTRON running on your Windows PC.
- **Phone connection:** a Cloudflare Quick Tunnel from your PC to ULTRON.
- **Offline music:** each device stores its own imported and downloaded tracks in browser storage (IndexedDB).

The PC is the shared-library host. It must be awake, ULTRON must be running, and the tunnel process must stay open for live library sync and streaming. Songs already downloaded to a device continue to play offline when the PC is off.

## One-time setup

1. Start ULTRON on your PC. Its VYBE module creates `data/vybe/` and prints a private **VYBE pairing key** in the terminal. The key is also stored in `data/vybe/pairing-key.txt`.
2. Open a second PowerShell window and run:

   ```powershell
   cloudflared tunnel --url http://localhost:8000
   ```

3. Copy the HTTPS `trycloudflare.com` URL printed by Cloudflare.
4. Open VYBE on your PC and phone. Expand **ULTRON Sync** and enter that current URL plus the VYBE pairing key.
5. Press **Connect & Sync** on each device. The shared PC library and playlists should appear.

The pairing key is the same on both devices. Keep it private. Do not paste it into the song-search box or share it in screenshots.

## Normal use

- Import audio files you own or have permission to use.
- New imports upload to the PC when ULTRON and the tunnel are connected.
- If an import is made while disconnected, it stays on that device and is queued for upload. Connect and press **Sync now** later.
- **Sync now** only uploads queued new imports. It does not bulk-upload your existing offline collection.
- Download shared tracks on each device to keep an offline copy there.
- Playlists sync between devices. Favourites are currently device-local.

## Protecting your VYBE library

VYBE includes a **Back up library** and **Restore backup** tool on supported desktop browsers (Chrome or Edge, over HTTPS).

- Choose a destination folder when making a backup. VYBE creates a dated `VYBE-Backup-...` folder containing `vybe-backup.json` and an `audio/` folder with copies of the local audio files.
- Keep that backup folder on a separate drive or another storage location. A backup stored only on the same PC is not protection against loss of that PC.
- To restore, choose the actual `VYBE-Backup-...` folder. Restore adds missing tracks and merges playlist entries; it does not overwrite existing tracks or clear the current library.
- Backups are device-local. Make a separate backup from each device that contains music you want to preserve.
- The backup does not include the ULTRON pairing key or credentials.

The folder-based backup writes audio files one by one, avoiding the need to build a single huge archive in memory. It does not upload your audio to GitHub.

## Important limits of the free setup

- Cloudflare Quick Tunnels do not need a Cloudflare account or custom domain, but the URL is temporary. It stops working when the tunnel process stops and changes when you start a new Quick Tunnel. Update the URL in VYBE after restarting it.
- Treat the tunnel URL as private. It exposes the ULTRON service running on your PC; the VYBE pairing key protects the VYBE library operations.
- If the PC sleeps, ULTRON stops, or the tunnel closes, remote sync and streaming pause. Local downloaded music remains available offline.
- Do not clear VYBE's site data unless you have another copy of important offline tracks. Keep backups of original audio files.

VYBE is a personal player for audio files you own or have permission to use. It does not download or bypass restrictions on commercial streaming services.
