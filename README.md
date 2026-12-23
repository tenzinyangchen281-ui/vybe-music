# VYBE — Your Music Space

VYBE is a personal music-player PWA hosted on GitHub Pages.

- **App:** https://tenzinyangchen281-ui.github.io/vybe-music/
- **Device library:** audio imported or downloaded to that device is stored in IndexedDB and can play offline.
- **Cloud library (prepared, not yet provisioned):** an optional Cloudflare Worker API with private R2 audio storage and D1 metadata.
- **Legacy PC library:** ULTRON can still host the API locally; this requires the PC and its tunnel to remain online for sync and streaming.

## Cloud library status

The Cloudflare Worker source, D1 schema, and migration utility live in the ULTRON repository under `cloudflare/vybe/` and `tools/migrate_vybe_to_cloudflare.py`.

**The cloud backend is not live merely because its code is in GitHub.** It needs an account owner to create the Cloudflare R2 bucket and D1 database, set the private Worker secret, and deploy the Worker. Until that is done, use an already-running ULTRON API if you need to sync; VYBE's local music remains playable without either backend.

Once deployed, Wrangler prints a stable HTTPS address in the form:

```text
https://vybe-cloud-api.<account-subdomain>.workers.dev
```

Enter that URL and the private VYBE pairing key in VYBE's **VYBE Cloud** connection panel. The URL is independent of your home PC. The cloud service remains subject to Cloudflare availability and account limits.

Cloud account creation and deployment must be handled by the eligible owner of that account. Never share Cloudflare passwords, API tokens, or the VYBE pairing key in chat or screenshots.

## Safe migration from the old PC library

After the cloud API is deployed, run the migration utility from the ULTRON project root on the PC that holds the existing library:

```powershell
.\.venv\Scripts\python.exe .\tools\migrate_vybe_to_cloudflare.py --api-url "https://vybe-cloud-api.YOUR-SUBDOMAIN.workers.dev"
```

The script reads `data/vybe/library.sqlite3` and `data/vybe/music/`, uploads audio to Cloudflare, preserves existing track IDs where available, syncs playlists, and saves a resumable progress map. It does not delete or alter the original local audio files or database. It can be re-run after an interruption.

Do not remove the old `data/vybe` folder until the migration has been checked and a separate backup has been verified.

## Offline music and backups

- Each device has its own IndexedDB library. A PC's offline tracks do not automatically appear on an iPhone.
- Download cloud/PC tracks on each device while it is online to keep them available offline.
- The **Protect offline music** button requests persistent browser storage where supported; browser protection is not a substitute for a backup.
- **Back up library** exports local audio files and playlists to a dated folder in desktop Chrome/Edge.
- **Restore backup** adds missing tracks and merges playlist entries. It does not replace existing tracks or clear the current library.
- **Upload local music to cloud** explicitly asks before uploading this device's existing offline audio to the private cloud library; it keeps the original local copies and skips tracks already present.
- Keep a separate backup outside the device. Do not clear VYBE's site data or uninstall it before backing up important local music.

## Audio and permissions

VYBE is a player for audio files you own or have permission to use. It does not bypass restrictions on commercial streaming services.
