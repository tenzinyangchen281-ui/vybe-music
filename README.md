# VYBE — Your Music Space

VYBE is a personal music-player PWA hosted on GitHub Pages. Its optional shared cloud library stores audio files and playlist metadata directly in the owner's Google Drive account. It does not need a separate cloud-storage server or Cloudflare R2.

## Free Google Drive cloud architecture

- **VYBE app:** `https://tenzinyangchen281-ui.github.io/vybe-music/`
- **Cloud storage:** the user's own Google Drive account.
- **Drive access:** Google OAuth in the browser, using only the non-sensitive `drive.file` scope.
- **Server:** none for the shared music library; the browser talks directly to Google Drive.
- **Offline playback:** imported and downloaded tracks remain stored in each device's IndexedDB.

On first connection, VYBE creates an app-managed folder named **VYBE Cloud Library** in the connected Google Drive account. Track files and a small playlist JSON file live in that folder. VYBE uses Drive's application properties to find its own folder and files on other devices. It does not scan or request unrestricted access to the user's Drive.

The manually-created folder named **VYBE Cloud** from the earlier setup is not automatically adopted by this version. It is left untouched; VYBE creates and manages its own app folder so it can use the least-privilege `drive.file` permission without requiring broad access to the entire Drive.

## Google Cloud setup

1. In Google Cloud Console, select the **VYBE Cloud** project and enable **Google Drive API**.
2. Configure Google Auth Platform as **External** and keep the publishing status at **Testing** for personal use. Add the Google account that owns the Drive library as a test user.
3. Under **Data access**, add the scope `https://www.googleapis.com/auth/drive.file`. This is the least-privilege Drive scope used by the app.
4. Under **Clients**, create an OAuth client with application type **Web application**.
5. Under **Authorized JavaScript origins**, add exactly `https://tenzinyangchen281-ui.github.io`. This version uses the browser popup token flow, so no redirect URI is required.
6. Copy the OAuth **Client ID** (not a client secret) into VYBE's **Google OAuth Client ID** field, then press **Connect Google Drive & Sync**.
7. Approve access for the intended Google account. The first connection creates the **VYBE Cloud Library** folder.

Do not create a client secret for the browser app, and never paste a client secret or access token into VYBE, GitHub, screenshots, or chat. The Client ID is a public identifier; the app keeps short-lived access tokens in memory and does not save them in local storage.

Google's Workspace API Standard Tier is available at no charge without a Google Cloud Billing account or credit card. The personal Google account's storage quota still applies: a standard account has up to 15 GB shared across Drive, Gmail, and Google Photos. VYBE cannot upload when that account storage is full.

### Testing-mode limitation

Google says authorizations for test users expire seven days after consent while the app remains in Testing. Google access tokens are also short-lived. VYBE therefore asks the user to reconnect from the button when the current browser session expires, and Google may show the consent flow again after the seven-day test authorization expires. Keep Testing mode for personal development; do not publish the app merely to avoid this limitation.

## Move the existing PC library once

The old PC library can be copied into Google Drive while the old PC service and its HTTPS tunnel are online.

1. At home, start the old ULTRON service and its existing HTTPS tunnel.
2. Open VYBE, connect Google Drive, and confirm the shared library is working.
3. Expand **Move my existing PC library to Cloud · one time**.
4. Enter the old PC service's HTTPS tunnel URL and its existing PC pairing key, then choose **Move PC library to Google Drive**.
5. Keep the PC and tunnel online until the transfer finishes. Verify the shared track count and play a track from Google Drive.

The migration copies tracks from the old PC's signed playback links and imports the old playlist records. It does not delete the original PC files. Keep an independent backup of important audio files.

After migration, normal shared-library use no longer needs the home PC or its tunnel. The PC may still be used to import more files later.

## Local and offline music

- Import audio files you own or have permission to use from your phone or PC.
- Each device keeps its local imports and downloaded tracks in IndexedDB for offline playback.
- The VYBE Cloud Library is shared between devices connected to the same Google account.
- Playlists sync through the Drive playlist file; favourites remain device-local for now.
- Download cloud tracks to a device to keep an offline copy.

Do not clear VYBE site data unless you have another copy of important local or downloaded audio. Keep independent backups of original music files. The free Google storage allowance is shared with Gmail and Photos, so monitor available account storage.

VYBE does not scrape Spotify/YouTube, bypass streaming-service downloads, or provide an unlicensed catalogue.
