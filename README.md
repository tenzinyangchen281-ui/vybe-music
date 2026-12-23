# VYBE — Your Music Space

VYBE is a personal music-player PWA hosted on GitHub Pages. Its shared library API runs on ULTRON's hosted Render service, with private Cloudflare R2 object storage for durable cloud music.

## Independent cloud architecture

- **VYBE app:** `https://tenzinyangchen281-ui.github.io/vybe-music/`
- **Cloud API:** `https://ultron-a316.onrender.com`
- **Cloud music storage:** private Cloudflare R2 Standard bucket.
- **Home PC:** optional after the one-time library migration. It is not the normal music server.
- **Offline playback:** imports and downloaded tracks remain stored in each device's IndexedDB.

In cloud mode, VYBE library listing, playback, downloads, and playlist sync use Render + R2. Connecting or refreshing never bulk-uploads the device's existing offline library. Newly imported tracks can upload as they are imported. Use the separate one-time PC migration only when you intentionally want to copy the old PC library. The PC may be switched off. Render's free web service can sleep while idle, so the first request after inactivity may take longer; the R2 music objects and manifest remain durable across restarts and deploys.

## Configure VYBE Cloud once

Create a **private Cloudflare R2 Standard bucket** (for example `vybe-library`) and an API token limited to that bucket with **Object Read & Write** permissions.

On the existing Render ULTRON service, open **Environment** and add:

```dotenv
VYBE_STORAGE_BACKEND=r2
VYBE_R2_ACCOUNT_ID=<Cloudflare account ID>
VYBE_R2_BUCKET=vybe-library
VYBE_R2_ACCESS_KEY_ID=<R2 access key ID>
VYBE_R2_SECRET_ACCESS_KEY=<R2 secret access key>
VYBE_R2_PREFIX=vybe
VYBE_R2_MAX_TOTAL_BYTES=7000000000
VYBE_PAIRING_KEY=<stable private VYBE pairing key>
```

Generate a fresh random pairing key for the cloud service, or use the existing private PC key if preferred. The exact same cloud key must be entered in VYBE's **Private VYBE Cloud key** field. Do not put R2 credentials or the pairing key in GitHub, screenshots, browser source code, or chat messages.

Save the Render environment variables and let the service redeploy. The VYBE app deliberately refuses to call the shared library connected until the API health response confirms `storage: cloudflare-r2`; this prevents accidentally treating Render's temporary filesystem as permanent storage.

The application caps its cloud library at 7,000,000,000 bytes by default, leaving headroom below Cloudflare R2's 10 GB-month Standard free-storage allowance. R2 allowances are shared across the account. Usage above free storage or operation allowances may be billed; check Cloudflare's current usage and pricing before increasing the cap.

## Move the existing PC library once

The old music files currently live on the home PC, so they cannot move to cloud until that PC is online for the transfer.

1. At home, start the old ULTRON service and its existing Cloudflare Quick Tunnel.
2. Open VYBE and expand **VYBE Cloud**. Enter the Render cloud pairing key, then choose **Connect & Sync**.
3. Expand **Move my existing PC library to Cloud · one time**.
4. Enter the old PC's current HTTPS tunnel URL and its existing PC pairing key, then choose **Move PC library to Cloud**.
5. Keep the PC and tunnel online until the transfer finishes. Verify the shared track count and play a track from Cloud.

The migration copies tracks through the old PC's signed playback links, uploads them to R2, de-duplicates matching audio by SHA-256, and moves playlists after tracks complete. It **does not delete the original PC files**. If it is interrupted, retrying is safe: matching audio files are de-duplicated by checksum.

After migration, normal VYBE use no longer needs the home PC or its tunnel. The PC can still be used to import more files later, but it is not the library host.

## Local and offline music

- Import audio files you own or have permission to use from your phone or PC.
- Each device keeps its local imports and downloaded tracks in IndexedDB for offline playback.
- The VYBE Cloud library is shared between connected devices.
- Playlists sync through the cloud API; favourites remain device-local for now.
- Download cloud tracks to a device to keep an offline copy.

Do not clear VYBE site data unless you have another copy of important local or downloaded audio. Keep independent backups of original music files.

## Local PC development mode

The ULTRON VYBE module defaults to `VYBE_STORAGE_BACKEND=local` for local Windows development and legacy installations. It stores the private library under `data/vybe/` using SQLite and local audio files. This local mode is for the PC companion and the one-time migration source; it is not the hosted cloud library.

VYBE does not scrape Spotify/YouTube, bypass streaming-service downloads, or provide an unlicensed catalogue.
