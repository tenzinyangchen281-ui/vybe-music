import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");

function section(startMarker, endMarker) {
  const start = html.indexOf(startMarker);
  assert.notEqual(start, -1, `missing source marker: ${startMarker}`);
  const end = html.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, `missing end marker: ${endMarker}`);
  return html.slice(start, end);
}

test("Media Session registers the five supported remote actions", () => {
  const source = section("function registerVYBEMediaActions()", "function updateMediaSession(");
  for (const action of ["play", "pause", "nexttrack", "previoustrack", "seekto"]) {
    assert.match(source, new RegExp(`"${action}"`), `missing ${action} action registration`);
    assert.match(source, new RegExp(`\\b${action}:`), `missing ${action} handler`);
  }
});

test("remote commands call the existing playback controls", () => {
  const source = section("function registerVYBEMediaActions()", "function updateMediaSession(");
  assert.match(source, /audio\.play\(\)/, "system play should call the audio element");
  assert.match(source, /audio\.pause\(\)/, "system pause should call the audio element");
  assert.match(source, /nexttrack:\s*\(\)\s*=>\s*\{\s*requestTrackChange\(1\)/);
  assert.match(source, /previoustrack:\s*\(\)\s*=>\s*\{\s*requestTrackChange\(-1\)/);
  assert.match(source, /seekto:\s*seekTo/);
});

test("Media Session playback state follows the actual audio element", () => {
  const source = section("function syncVYBEPlaybackUI()", 'el("toggle").onclick');
  assert.match(source, /!audio\.paused&&!audio\.ended/);
  assert.match(source, /navigator\.mediaSession\.playbackState=playing\?"playing":"paused"/);
});

test("remote actions are restored after iOS foreground or page restoration", () => {
  const source = section("function restoreVYBEMediaSession()", 'audio.addEventListener("error"');
  assert.match(source, /window\.addEventListener\("pageshow",restoreVYBEMediaSession\)/);
  assert.match(source, /document\.addEventListener\("visibilitychange"/);
  assert.match(source, /if\(!document\.hidden\)restoreVYBEMediaSession\(\)/);
  assert.match(source, /registerVYBEMediaActions\(\);syncVYBEPlaybackUI\(\)/);
});

test("audio lifecycle events keep UI and remote controls synchronized", () => {
  const source = section('audio.addEventListener("play"', 'audio.addEventListener("error"');
  for (const event of ["play", "playing", "pause"]) {
    assert.match(source, new RegExp(`audio\\.addEventListener\\("${event}"`), `missing ${event} listener`);
  }
  assert.match(source, /syncVYBEPlaybackUI\(\)/);
  assert.match(source, /registerVYBEMediaActions\(\)/);
});

test("iOS skip buttons are not replaced by seek-back/forward actions", () => {
  const source = section("if(\"mediaSession\" in navigator){", "async function getPlaybackToken(");
  assert.match(source, /setActionHandler\("seekbackward",null\)/);
  assert.match(source, /setActionHandler\("seekforward",null\)/);
});
