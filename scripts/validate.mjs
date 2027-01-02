import { readFileSync, existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import vm from "node:vm";

const root = process.cwd();
const isWithinRoot = path => path === root || path.startsWith(root + sep);
const fail = message => { console.error("FAIL:", message); process.exitCode = 1; };
const pass = message => console.log("PASS:", message);

const htmlPath = resolve(root, "index.html");
const html = readFileSync(htmlPath, "utf8");
const manifestPath = resolve(root, "manifest.json");
let manifest;
try {
  manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  pass("manifest.json parses");
} catch (error) {
  fail("manifest.json is invalid JSON: " + error.message);
}

const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
if (scripts.length !== 1) {
  fail(`Expected one inline application script, found ${scripts.length}`);
} else {
  try {
    new vm.Script(scripts[0][1], { filename: "index.html:inline-script" });
    pass("inline JavaScript parses");
  } catch (error) {
    fail("inline JavaScript syntax error: " + error.message);
  }
}

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/gi)].map(match => match[1]);
const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
if (duplicates.length) fail("duplicate HTML IDs: " + duplicates.join(", "));
else pass(`HTML IDs are unique (${ids.length} found)`);

const idSet = new Set(ids);
const refs = [...html.matchAll(/\bel\(["']([^"']+)["']\)/g)].map(match => match[1]);
const missing = [...new Set(refs.filter(id => !idSet.has(id)))];
if (missing.length) fail("el() references missing HTML IDs: " + missing.join(", "));
else pass(`all el() references resolve (${new Set(refs).size} unique IDs)`);

if (manifest?.icons) {
  for (const icon of manifest.icons) {
    const path = resolve(root, icon.src || "");
    if (!icon.src || !isWithinRoot(path) || !existsSync(path)) {
      fail("manifest icon is missing or outside repository: " + (icon.src || "(empty)"));
    }
  }
  if (manifest.start_url !== "./" || manifest.scope !== "./") {
    fail("manifest start_url and scope should remain relative to the project root");
  } else pass("manifest paths and icon assets resolve");
}

const swPath = resolve(root, "sw.js");
if (existsSync(swPath)) {
  const sw = readFileSync(swPath, "utf8");
  try {
    new vm.Script(sw, { filename: "sw.js" });
    pass("service worker JavaScript parses");
  } catch (error) {
    fail("service worker syntax error: " + error.message);
  }
  const shellMatch = sw.match(/const\s+APP_SHELL\s*=\s*\[([\s\S]*?)\]/);
  if (shellMatch) {
    const assets = [...shellMatch[1].matchAll(/["']([^"']+)["']/g)].map(match => match[1]);
    for (const asset of assets) {
      const path = resolve(root, asset);
      if (!path.startsWith(root + "/") || !existsSync(path)) fail("service worker asset missing: " + asset);
    }
    if (!process.exitCode) pass("service-worker app-shell assets resolve");
  } else fail("could not find service-worker APP_SHELL");
}
