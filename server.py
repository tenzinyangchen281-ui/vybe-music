from __future__ import annotations

import hashlib
import hmac
import mimetypes
import os
import re
import secrets
import sqlite3
import time
import uuid
from pathlib import Path
from typing import Iterator

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse

ROOT = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("VYBE_DATA_DIR", str(ROOT / "data"))).resolve()
MUSIC_DIR = DATA_DIR / "music"
DB_PATH = DATA_DIR / "library.sqlite3"
KEY_PATH = DATA_DIR / "pairing-key.txt"
ROUTE_PREFIX = "/vybe-api"
MAX_UPLOAD_BYTES = 300 * 1024 * 1024
ALLOWED_EXTENSIONS = {".mp3", ".m4a", ".aac", ".wav", ".ogg", ".flac", ".opus", ".aiff", ".aif"}

DATA_DIR.mkdir(parents=True, exist_ok=True)
MUSIC_DIR.mkdir(parents=True, exist_ok=True)

if KEY_PATH.exists():
    PAIRING_KEY = KEY_PATH.read_text(encoding="utf-8").strip()
else:
    PAIRING_KEY = secrets.token_urlsafe(32)
    KEY_PATH.write_text(PAIRING_KEY, encoding="utf-8")
    try:
        os.chmod(KEY_PATH, 0o600)
    except OSError:
        pass

def db() -> sqlite3.Connection:
    connection = sqlite3.connect(DB_PATH, timeout=30)
    connection.row_factory = sqlite3.Row
    return connection

def init_db() -> None:
    with db() as connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS tracks (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                artist TEXT NOT NULL DEFAULT 'Local audio',
                filename TEXT NOT NULL,
                original_filename TEXT NOT NULL,
                content_type TEXT NOT NULL,
                size INTEGER NOT NULL,
                sha256 TEXT NOT NULL UNIQUE,
                created_at INTEGER NOT NULL
            )
        """)

init_db()

app = FastAPI(title="VYBE private music sync", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://tenzinyangchen281-ui.github.io",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Range"],
    expose_headers=["Accept-Ranges", "Content-Length", "Content-Range"],
)

@app.middleware("http")
async def remove_tailscale_path_prefix(request: Request, call_next):
    # Tailscale Serve can route this service at /vybe-api. Accept both
    # prefixed and prefix-stripped requests to work with either proxy behavior.
    path = request.scope.get("path", "")
    if path == ROUTE_PREFIX or path.startswith(ROUTE_PREFIX + "/"):
        request.scope["path"] = path[len(ROUTE_PREFIX):] or "/"
        raw = request.scope.get("raw_path")
        if raw:
            request.scope["raw_path"] = raw[len(ROUTE_PREFIX.encode("ascii")):] or b"/"
    return await call_next(request)

def require_pairing_key(request: Request) -> None:
    authorization = request.headers.get("authorization", "")
    supplied = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
    if not supplied or not secrets.compare_digest(supplied, PAIRING_KEY):
        raise HTTPException(status_code=401, detail="VYBE pairing key is missing or incorrect.")

def public_track(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "artist": row["artist"],
        "size": row["size"],
        "created_at": row["created_at"],
        "content_type": row["content_type"],
    }

def signed_value(track_id: str, expires: int) -> str:
    message = f"{track_id}:{expires}".encode("utf-8")
    return hmac.new(PAIRING_KEY.encode("utf-8"), message, hashlib.sha256).hexdigest()

@app.get("/api/health")
def health(_: None = Depends(require_pairing_key)):
    return {"ok": True, "service": "VYBE private library", "version": "1.0.0"}

@app.get("/api/tracks")
def list_tracks(_: None = Depends(require_pairing_key)):
    with db() as connection:
        rows = connection.execute(
            "SELECT id, name, artist, size, created_at, content_type FROM tracks ORDER BY created_at DESC"
        ).fetchall()
    return {"tracks": [public_track(row) for row in rows]}

@app.post("/api/tracks")
async def upload_track(
    file: UploadFile = File(...),
    name: str = Form(""),
    artist: str = Form("Local audio"),
    _: None = Depends(require_pairing_key),
):
    original_name = Path(file.filename or "audio").name
    extension = Path(original_name).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail="This audio file type is not supported.")
    content_type = file.content_type or mimetypes.guess_type(original_name)[0] or "application/octet-stream"
    safe_name = (name.strip() or Path(original_name).stem or "Untitled")[:180]
    safe_artist = (artist.strip() or "Local audio")[:120]
    temp_path = MUSIC_DIR / f".upload-{uuid.uuid4().hex}.tmp"
    digest = hashlib.sha256()
    total = 0
    try:
        with temp_path.open("wb") as output:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail="This file is larger than the 300 MB upload limit.")
                digest.update(chunk)
                output.write(chunk)
        if total == 0:
            raise HTTPException(status_code=400, detail="The selected audio file is empty.")
        checksum = digest.hexdigest()
        with db() as connection:
            existing = connection.execute(
                "SELECT id, name, artist, size, created_at, content_type FROM tracks WHERE sha256 = ?",
                (checksum,),
            ).fetchone()
            if existing:
                temp_path.unlink(missing_ok=True)
                return {"track": public_track(existing), "duplicate": True}
            track_id = uuid.uuid4().hex
            stored_filename = track_id + extension
            destination = MUSIC_DIR / stored_filename
            os.replace(temp_path, destination)
            created_at = int(time.time())
            connection.execute(
                """INSERT INTO tracks
                (id, name, artist, filename, original_filename, content_type, size, sha256, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (track_id, safe_name, safe_artist, stored_filename, original_name,
                 content_type, total, checksum, created_at),
            )
            row = connection.execute(
                "SELECT id, name, artist, size, created_at, content_type FROM tracks WHERE id = ?",
                (track_id,),
            ).fetchone()
        return {"track": public_track(row), "duplicate": False}
    finally:
        await file.close()
        temp_path.unlink(missing_ok=True)

@app.get("/api/tracks/{track_id}/play-token")
def create_play_token(track_id: str, _: None = Depends(require_pairing_key)):
    with db() as connection:
        row = connection.execute("SELECT id FROM tracks WHERE id = ?", (track_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Track not found.")
    expires = int(time.time()) + 15 * 60
    return {"expires": expires, "signature": signed_value(track_id, expires)}

def stream_file(path: Path, start: int, length: int) -> Iterator[bytes]:
    with path.open("rb") as audio_file:
        audio_file.seek(start)
        remaining = length
        while remaining > 0:
            chunk = audio_file.read(min(1024 * 1024, remaining))
            if not chunk:
                break
            remaining -= len(chunk)
            yield chunk

@app.get("/api/tracks/{track_id}/audio")
def stream_track(
    track_id: str,
    exp: int,
    sig: str,
    request: Request,
    range_header: str | None = Header(default=None, alias="Range"),
):
    if exp < int(time.time()) or exp > int(time.time()) + 16 * 60:
        raise HTTPException(status_code=403, detail="This playback link expired. Reconnect and try again.")
    if not hmac.compare_digest(sig, signed_value(track_id, exp)):
        raise HTTPException(status_code=403, detail="Invalid playback link.")
    with db() as connection:
        row = connection.execute("SELECT filename, content_type, size, original_filename FROM tracks WHERE id = ?", (track_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Track not found.")
    path = MUSIC_DIR / row["filename"]
    if not path.is_file():
        raise HTTPException(status_code=404, detail="The audio file is missing from the PC library.")
    size = path.stat().st_size
    media_type = row["content_type"] or "application/octet-stream"
    headers = {
        "Accept-Ranges": "bytes",
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
    }
    if range_header:
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", range_header.strip())
        if not match or (not match.group(1) and not match.group(2)):
            return Response(status_code=416, headers={"Content-Range": f"bytes */{size}"})
        if match.group(1):
            start = int(match.group(1))
            end = int(match.group(2)) if match.group(2) else size - 1
        else:
            suffix = int(match.group(2))
            start = max(0, size - suffix)
            end = size - 1
        if start >= size or end < start:
            return Response(status_code=416, headers={"Content-Range": f"bytes */{size}"})
        end = min(end, size - 1)
        length = end - start + 1
        headers["Content-Range"] = f"bytes {start}-{end}/{size}"
        headers["Content-Length"] = str(length)
        return StreamingResponse(stream_file(path, start, length), status_code=206, media_type=media_type, headers=headers)
    headers["Content-Length"] = str(size)
    return StreamingResponse(stream_file(path, 0, size), media_type=media_type, headers=headers)

@app.delete("/api/tracks/{track_id}")
def delete_track(track_id: str, _: None = Depends(require_pairing_key)):
    with db() as connection:
        row = connection.execute("SELECT filename FROM tracks WHERE id = ?", (track_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Track not found.")
        connection.execute("DELETE FROM tracks WHERE id = ?", (track_id,))
    (MUSIC_DIR / row["filename"]).unlink(missing_ok=True)
    return {"ok": True, "deleted": track_id}

if __name__ == "__main__":
    import uvicorn
    print()
    print("VYBE private sync server is starting.")
    print("Your private pairing key is saved in: data/pairing-key.txt")
    print("Keep that key private. Do not upload the data folder to GitHub.")
    print("Local server: http://127.0.0.1:8765")
    print()
    uvicorn.run(app, host="127.0.0.1", port=8765)
