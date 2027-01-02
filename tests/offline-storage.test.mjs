import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function sourceBetween(startMarker, endMarker) {
  const start = html.indexOf(startMarker);
  assert.notEqual(start, -1, `missing source marker: ${startMarker}`);
  const end = html.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, `missing end marker: ${endMarker}`);
  return html.slice(start, end).trim();
}

function loadFunction(startMarker, endMarker, functionName, globals = {}) {
  const context = {
    window: { setTimeout, clearTimeout },
    clearTimeout,
    ...globals
  };
  vm.createContext(context);
  const fnSource = sourceBetween(startMarker, endMarker);
  vm.runInContext(`${fnSource}\nglobalThis.__testedFunction = ${functionName};`, context);
  return context.__testedFunction;
}

function makeTransactionHarness() {
  const request = {};
  const writes = [];
  let transactionArguments;
  const store = {
    put(value) {
      writes.push(value);
      return request;
    },
    getAll() {
      return request;
    }
  };
  const transaction = {
    error: null,
    aborted: false,
    objectStore(name) {
      assert.equal(name, "tracks");
      return store;
    },
    abort() {
      this.aborted = true;
    }
  };
  const db = {
    transaction(storeName, mode) {
      transactionArguments = { storeName, mode };
      return transaction;
    }
  };
  return { request, writes, transaction, db, get transactionArguments() { return transactionArguments; } };
}

test("openDB creates both stores and closes connections on versionchange", async () => {
  const request = {};
  const createdStores = [];
  const connection = { closed: false, close() { this.closed = true; } };
  const upgradedDb = {
    objectStoreNames: { contains: name => createdStores.includes(name) },
    createObjectStore(name, options) { createdStores.push(name); assert.equal(options.keyPath, "id"); }
  };
  const indexedDB = {
    open(name, version) {
      assert.equal(name, "VYBE_MUSIC_DB");
      assert.equal(version, 2);
      return request;
    }
  };
  const openDB = loadFunction("function openDB()", "\nfunction dbRequest", "openDB", {
    DB_NAME: "VYBE_MUSIC_DB",
    DB_VERSION: 2,
    TRACK_STORE: "tracks",
    PLAYLIST_STORE: "playlists",
    indexedDB,
    window: { setTimeout, clearTimeout, indexedDB }
  });

  const pending = openDB();
  request.result = upgradedDb;
  request.onupgradeneeded();
  request.result = connection;
  request.onsuccess();

  assert.equal(await pending, connection);
  assert.deepEqual(createdStores, ["tracks", "playlists"]);
  connection.onversionchange();
  assert.equal(connection.closed, true);
});

test("openDB closes a connection that arrives after a blocked open was rejected", async () => {
  const request = {};
  const indexedDB = { open: () => request };
  const openDB = loadFunction("function openDB()", "\nfunction dbRequest", "openDB", {
    DB_NAME: "VYBE_MUSIC_DB",
    DB_VERSION: 2,
    TRACK_STORE: "tracks",
    PLAYLIST_STORE: "playlists",
    indexedDB,
    window: { setTimeout, clearTimeout, indexedDB }
  });

  const pending = openDB();
  request.onblocked();
  await assert.rejects(pending, /blocked by another open tab/);

  const lateConnection = { closed: false, close() { this.closed = true; } };
  request.result = lateConnection;
  request.onsuccess();
  assert.equal(lateConnection.closed, true);
});

test("dbRequest resolves only after the IndexedDB transaction commits", async () => {
  const harness = makeTransactionHarness();
  const dbRequest = loadFunction("function dbRequest(", "\nfunction titleFromFile", "dbRequest", {
    db: harness.db,
    TRACK_STORE: "tracks"
  });

  const pending = dbRequest("readwrite", store => store.put({ id: "track-1" }), "tracks");
  assert.deepEqual(harness.transactionArguments, { storeName: "tracks", mode: "readwrite" });
  assert.equal(harness.writes.length, 1);

  harness.request.result = "track-1";
  harness.request.onsuccess();
  let settled = false;
  pending.then(() => { settled = true; }, () => { settled = true; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(settled, false, "request success alone must not be reported as a committed save");

  harness.transaction.oncomplete();
  assert.equal(await pending, "track-1");
});

test("dbRequest rejects if the transaction aborts after the request succeeds", async () => {
  const harness = makeTransactionHarness();
  const dbRequest = loadFunction("function dbRequest(", "\nfunction titleFromFile", "dbRequest", {
    db: harness.db,
    TRACK_STORE: "tracks"
  });

  const pending = dbRequest("readwrite", store => store.put({ id: "track-2" }), "tracks");
  harness.request.result = "track-2";
  harness.request.onsuccess();
  harness.transaction.error = new Error("quota exceeded");
  harness.transaction.onabort();

  await assert.rejects(pending, /quota exceeded/);
});

test("dbRequest aborts a transaction when its timeout expires", async () => {
  const harness = makeTransactionHarness();
  let expireTimer;
  const dbRequest = loadFunction("function dbRequest(", "\nfunction titleFromFile", "dbRequest", {
    db: harness.db,
    TRACK_STORE: "tracks",
    window: {
      setTimeout(callback) { expireTimer = callback; return 123; },
      clearTimeout() {}
    }
  });

  const pending = dbRequest("readwrite", store => store.put({ id: "track-3" }), "tracks");
  expireTimer();
  assert.equal(harness.transaction.aborted, true);
  await assert.rejects(pending, /transaction timed out/);
});

test("backup filenames cannot escape the audio folder or retain path separators", () => {
  const backupSafeFileName = loadFunction(
    "function backupSafeFileName(",
    "\nasync function backupLibraryToFolder",
    "backupSafeFileName"
  );
  const safe = backupSafeFileName("../music/track:one?.mp3", 0);
  assert.match(safe, /^0001-/);
  assert.doesNotMatch(safe, /[\\/]/);
  assert.doesNotMatch(safe, /^\./);
});

test("backup validates every local audio blob before creating backup output", () => {
  const backup = sourceBetween("async function backupLibraryToFolder()", "\nasync function restoreLibraryFromFolder");
  const validation = backup.indexOf("const invalid=tracks.filter");
  const createFolder = backup.indexOf('getDirectoryHandle(folderName,{create:true})');
  assert.notEqual(validation, -1);
  assert.notEqual(createFolder, -1);
  assert.ok(validation < createFolder, "invalid local records must stop the backup before files are created");
  assert.match(backup, /!track\.blob\s*\|\|\s*typeof track\.blob\.size!=="number"\s*\|\|\s*track\.blob\.size<=0/);
  assert.match(backup, /await writable\.abort\(\)/);
  assert.ok(backup.indexOf('getFileHandle("vybe-backup.json"') > backup.indexOf("for(let i=0;i<tracks.length;i++)"));
});

test("restore rejects unsafe paths and incorrect audio sizes, and skips existing IDs", () => {
  const restore = sourceBetween("async function restoreLibraryFromFolder()", "\nfunction setOperationProgress");
  assert.match(restore, /manifest\.format!=="VYBE_LIBRARY_BACKUP"\|\|manifest\.version!==1/);
  assert.match(restore, /knownIds\.has\(record\.id\)\|\|\(cloudId&&knownCloudIds\.has\(cloudId\)\)/);
  assert.match(restore, /relative\.startsWith\("audio\/"\)/);
  assert.match(restore, /audioName\.includes\("\.\."\)/);
  assert.match(restore, /audioFile\.size!==Number\(record\.blobSize\)/);
  assert.match(restore, /store\.put\(restoredTrack\)/);
});

test("remote downloads are stored only after the complete audio response is received", () => {
  const download = sourceBetween("async function downloadRemote(", "\nlet downloadAllInProgress");
  const fetchAudio = download.indexOf("await downloadAudioRequest(");
  const persist = download.indexOf('await dbRequest("readwrite"');
  const success = download.indexOf("return true;", persist);
  const failure = download.indexOf("return false;", success);
  assert.ok(fetchAudio >= 0 && persist > fetchAudio, "do not write a partial download to IndexedDB");
  assert.ok(success > persist, "report offline availability only after the IndexedDB write succeeds");
  assert.ok(failure > success, "failed downloads must remain failures");
  assert.match(download, /catch\(error\)/);
});
