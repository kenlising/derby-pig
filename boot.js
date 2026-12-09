// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// Starts the game.
// On the live site every release sits in its own folder (v/<build>/).
// version.json names the newest build and is always fetched fresh, so players
// get a new release straight away and never a mix of old and new files.
// If that check fails, the build named in index.html is used instead.
// When running locally there are no build folders, so files load from here.
const STYLES = ['base', 'menu', 'hud', 'overlays', 'touch', 'online'];
const BUILD = /^[0-9a-f]{7,40}$/;

async function newestBuild() {
  const baked = document.querySelector('meta[name="build"]')?.content ?? '';
  if (!BUILD.test(baked)) return ''; // running locally: no build folders
  try {
    const res = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) {
      const { build } = await res.json();
      if (BUILD.test(build)) return build;
    }
  } catch { /* offline: fall back below */ }
  return baked;
}

function addStyle(href) {
  return new Promise((done) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
    link.onload = link.onerror = done;
    document.head.append(link);
  });
}

const build = await newestBuild();
const base = build ? `v/${build}/` : '';
await Promise.all(STYLES.map((name) => addStyle(`${base}css/${name}.css`)));
await import(`./${base}js/main.js`);
