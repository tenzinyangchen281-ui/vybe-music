# VYBE — Your Music Space

VYBE is a personal music player PWA hosted on GitHub Pages. Its shared music library is hosted by your own ULTRON PC server through the VYBE module.

## One shared library across your PC and iPhone

VYBE uses the Cloudflare Tunnel that ULTRON already runs. There is no separate VYBE server and no Tailscale requirement.

### What gets shared

- Import audio in VYBE on either device while connected.
- The imported file is copied to your ULTRON PC's private VYBE library.
- Both devices see the same shared track list and refresh it while VYBE is open.
- Stream PC-hosted tracks from either device.
- Tap the download arrow beside a PC-hosted track to save a local offline copy on that device.

### Set up ULTRON once

The VYBE backend module is in the ULTRON repository's `feat/vybe-private-music-sync` branch. It adds `ultron/modules/vybe.py` and registers that router in `ultron/main.py`.

1. Review the VYBE module changes in the ULTRON pull request before merging them into your PR #8 working branch. Keep a backup of your current `ultron/main.py` first.
2. Start ULTRON on your PC as usual. The console prints a **VYBE pairing key**. It is also stored locally in `data/vybe/pairing-key.txt`.
3. Start the same Cloudflare Tunnel command ULTRON already uses:
   ```powershell
   cloudflared tunnel --url http://localhost:8000
   ```
4. Copy the HTTPS `trycloudflare.com` URL shown in the ULTRON terminal. Do not append an API path.
5. Open VYBE on your PC and iPhone. Expand **ULTRON Sync** in VYBE and enter that same Cloudflare URL and the pairing key from the ULTRON console.

### How it behaves

- Audio imported on either device while connected is copied to the shared PC library.
- VYBE refreshes the shared list while the page is open.
- Tracks in the shared PC library can be streamed on either device.
- Use the download arrow beside a shared track to save it to a device for offline playback.
- Previous/next controls navigate the combined local and shared library.
- The PC must be awake, running ULTRON, and connected to the internet for new syncs and streaming. Already downloaded tracks can play offline.
- When the Quick Tunnel is restarted, its URL changes. Update the URL in VYBE on both devices.

## Privacy and limitations

- Music files, database, and pairing key stay in ULTRON's local `data/vybe/` folder. ULTRON's `.gitignore` excludes `data/`; do not commit or share that folder.
- The pairing key protects track listing, uploading, and deletion. Keep it private.
- A Cloudflare Quick Tunnel URL is publicly reachable by anyone who knows it. Do not post the URL or pairing key publicly.
- Quick Tunnels are temporary development tunnels and have no uptime guarantee.
- Import audio files you own or have permission to use. VYBE does not download songs from streaming services or provide an unlicensed music catalogue.
