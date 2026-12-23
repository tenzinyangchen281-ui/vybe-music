# VYBE — Your Music Space

VYBE is a personal music-player PWA. The web app is hosted on GitHub Pages, and its shared library API runs on the ULTRON cloud service. The home PC is optional after the one-time transfer of its existing library.

## Open VYBE

- **VYBE:** https://tenzinyangchen281-ui.github.io/vybe-music/
- **ULTRON cloud API:** https://ultron-a316.onrender.com

VYBE and ULTRON have separate web origins and separate offline browser storage. Keep VYBE on its GitHub Pages address; do not mount its service worker at ULTRON's root route.

## How storage works

- Audio imported on a device is saved in that device's IndexedDB library, so it can play offline on that device.
- When connected, new imports are uploaded to the private VYBE Cloud library.
- The VYBE Cloud library stores audio objects and its track/playlist manifest in a private Cloudflare R2 bucket. It does not use the home PC's disk or Render's temporary filesystem.
- Other devices can stream cloud tracks while online, or download them into their own IndexedDB storage for offline playback.
- Playlists sync through ULTRON. Favourites remain device-local.
- The home PC can be off during normal playback, cloud sync, and offline downloads after the old library has been migrated.

## One-time cloud setup

The ULTRON cloud backend must be configured for R2 before VYBE sync is enabled.

1. In Cloudflare, create an **R2 Standard** bucket (for example, `vybe-library`). Keep public access disabled.
2. Create an R2 API token restricted to that bucket, with **Object Read & Write** permissions. Keep its access key and secret private.
3. In the existing Render ULTRON service, add these environment variables:

   ```dotenv
   VYBE_STORAGE_BACKEND=r2
   VYBE_R2_ACCOUNT_ID=<Cloudflare account ID>
   VYBE_R2_BUCKET=vybe-library
   VYBE_R2_ACCESS_KEY_ID=<R2 access key ID>
   VYBE_R2_SECRET_ACCESS_KEY=<R2 secret access key>
   VYBE_R2_MAX_TOTAL_BYTES=7000000000
   VYBE_PAIRING_KEY=<your private VYBE pairing key>
   ```

   You can reuse the existing random VYBE pairing key saved on your PC and already stored in your VYBE browser settings. Alternatively, create a new random key for Cloud and enter that in the VYBE Cloud key field. Never put secrets in GitHub or in a ChatGPT message.
4. Save the Render environment and deploy ULTRON. The VYBE health endpoint should report `storage: cloudflare-r2` and `durable: true`.
5. In VYBE, open **VYBE Cloud**. Use `https://ultron-a316.onrender.com` as the API URL and the matching `VYBE_PAIRING_KEY` as the cloud key. Choose **Connect & Sync**.

## Move the existing PC library once

The old PC library remains in its original `data/vybe/` folder; switching the cloud backend does not delete it.

1. When you are home, start the old ULTRON PC server and its current HTTPS tunnel.
2. In VYBE, open **Move my existing PC library to Cloud**. The app usually restores the old tunnel URL and pairing key from its saved browser settings. Update the old tunnel URL if it changed.
3. Choose **Move PC library to Cloud**. VYBE downloads each old PC track through its signed playback link, uploads it to the private Cloud library, then transfers playlists. Duplicate audio is de-duplicated by its SHA-256 checksum.
4. Confirm the cloud library count. Keep the original PC files as a backup until you have checked playback on your devices.

This migration is one-time. It requires the PC and old tunnel only while copying the old files. It does not delete the PC originals.

## Offline use

Use **Download all for offline** or download individual cloud tracks. The downloaded files live in that device's browser storage and remain playable without the PC or internet. Browser storage is device-specific; clearing VYBE site data can delete those offline copies, so keep a separate backup of important original audio.

## Free-tier limits and privacy

- Cloudflare R2 currently includes 10 GB-month of Standard storage, 1 million Class A operations, 10 million Class B operations per month, and no internet egress charge. VYBE defaults to a 7 GB library cap to leave account-level headroom. R2 usage beyond included allowances can be billed, and other R2 buckets in the same account share the allowance. Review the current R2 usage page before increasing the cap.
- Use the **Standard** storage class, not Infrequent Access.
- Render's free web service can spin down when idle, so the first cloud request after inactivity may take longer. R2 data remains independent of Render's local filesystem.
- The R2 bucket stays private. The R2 API credentials live only in Render environment variables; the browser receives only the VYBE pairing key and signed, short-lived playback URLs.
- Import audio you own or have permission to use. VYBE does not download songs from Spotify, YouTube, or other streaming services and does not provide an unlicensed catalogue.
