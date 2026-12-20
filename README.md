# VYBE — Your Music Space

VYBE is a personal music player PWA. GitHub Pages hosts the interface. A private music server runs on your Windows PC and stores one shared library on that PC.

## Share one library between Windows and iPhone

This setup reuses the same private Tailscale network as ULTRON. The PC is the music-library host; the phone connects to the PC securely over Tailscale HTTPS. Music files are not uploaded to GitHub.

### 1. Prepare the PC server (one time)

1. Download this repository as a ZIP from GitHub and extract it.
2. Copy these files into your existing local VYBE project folder (for example `C:\Users\tenzi\Downloads\VYBE`):
   - `server.py`
   - `requirements.txt`
   - `setup_vybe_sync.bat`
   - `start_vybe_sync.bat`
3. Double-click `setup_vybe_sync.bat` once. It creates a private Python environment and installs the server dependencies.
4. Double-click `start_vybe_sync.bat` whenever you want the shared VYBE library available.
5. The first run creates `data\pairing-key.txt`. Open that file in Notepad on the PC. Keep the key private.

### 2. Connect VYBE through your existing Tailscale network

1. Make sure Tailscale is connected on the PC and iPhone using the same private tailnet as ULTRON.
2. Keep the VYBE server window open on the PC.
3. In a separate PowerShell window on the PC, run:

   ```powershell
   tailscale serve --bg --set-path=/vybe-api 8765
   ```

4. Tailscale prints the private HTTPS address for the PC. In VYBE, the PC Sync URL is that address followed by `/vybe-api`, such as:

   ```
   https://your-pc.your-tailnet.ts.net/vybe-api
   ```

5. Open VYBE on the PC and iPhone. Expand **PC Sync**, enter the same URL and the private pairing key, and press **Connect & Sync** on both devices.

### 3. How sharing works

- Audio imported on either connected device is copied to the PC's shared library.
- Both devices see the shared PC catalogue. VYBE refreshes it periodically while open.
- PC-hosted audio streams to the other device while the PC is awake and connected.
- Use the download arrow on a PC-only track to save it to a device for offline playback.
- Removing a downloaded copy only removes that device's copy. Deleting a PC-only track from the shared library removes it for everyone.
- The PC must be on, awake, connected to Tailscale, and running the VYBE server for new syncs and streaming. Already downloaded tracks can play offline.

## Privacy and backups

- Music files, SQLite database, and pairing key stay in the local `data\` folder on the PC.
- `data/` is excluded by `.gitignore`; never upload it to GitHub.
- The Tailscale Serve URL is private to devices in your tailnet. Do not use Tailscale Funnel or expose port 8765 publicly.
- Treat the pairing key like a password. Do not paste it into public chats or screenshots.
- Back up the PC's `data/` folder to preserve your shared collection.
