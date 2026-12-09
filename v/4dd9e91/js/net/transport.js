// Copyright © 2026 kenlising. All rights reserved. See LICENSE.
// The only file that talks to the internet. PeerJS's free public server
// (0.peerjs.com) just introduces players; the game data then flows directly
// between browsers over WebRTC. PeerJS is loaded only when you go online.
//
// Privacy: browsers connected directly can see each other's public IP address
// (your local network address stays hidden by the browser). The game asks
// players to agree to this before going online. No free relay server exists
// that could hide it; one could be added to ICE_SERVERS later.
import { MAX_PLAYERS } from './lobby-state.js';

const SERVER = Object.freeze({ host: '0.peerjs.com', port: 443, path: '/', secure: true });
// STUN servers only tell each browser its public address, so the two can meet.
// Several, in case one is slow or blocked on someone's network.
const ICE_SERVERS = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] },
  { urls: 'stun:stun.cloudflare.com:3478' },
];
const SERVER_TIMEOUT = 12000; // reaching the matchmaking server
const JOIN_TIMEOUT = 25000; // the direct link can be slow on mobile data

let loading = null;
/** Load the bundled PeerJS file (same site only, allowed by the page's security policy). */
function loadPeerJs() {
  if (globalThis.Peer) return Promise.resolve(globalThis.Peer);
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'js/vendor/peerjs/peerjs.min.js';
    s.onload = () => (globalThis.Peer ? resolve(globalThis.Peer) : reject(new Error('PeerJS missing')));
    s.onerror = () => { loading = null; reject(new Error('Could not load PeerJS')); };
    document.head.append(s);
  });
  return loading;
}

/**
 * Errors carry a short `kind`: 'taken' (id in use), 'unavailable' (no such room),
 * 'blocked' (the room exists but our networks couldn't link up), 'network' or 'other'.
 */
const KIND = { 'unavailable-id': 'taken', 'peer-unavailable': 'unavailable', network: 'network', 'server-error': 'network', 'socket-error': 'network' };
const fail = (kind, message) => Object.assign(new Error(message), { kind });

/** Register our id with the PeerJS server (one retry if the server hiccups). */
async function openPeer(id) {
  try {
    return await openPeerOnce(id);
  } catch (err) {
    if (err.kind !== 'network') throw err;
    await new Promise((ok) => setTimeout(ok, 1500));
    return openPeerOnce(id);
  }
}

async function openPeerOnce(id) {
  const Peer = await loadPeerJs();
  return new Promise((resolve, reject) => {
    const peer = new Peer(id, { ...SERVER, config: { iceServers: ICE_SERVERS }, debug: 0 });
    const timer = setTimeout(() => { peer.destroy(); reject(fail('network', 'Timed out')); }, SERVER_TIMEOUT);
    peer.once('open', () => { clearTimeout(timer); resolve(peer); });
    peer.once('error', (err) => { clearTimeout(timer); peer.destroy(); reject(fail(KIND[err.type] || 'other', err.type || 'error')); });
  });
}

/** Wire a connection's events to plain callbacks. Only text is accepted. */
function wire(conn, { onMessage, onClose }) {
  conn.on('data', (data) => typeof data === 'string' && onMessage(data));
  conn.on('close', onClose);
  conn.on('error', onClose);
}

/**
 * Host a room at `peerId`. Returns
 * { send(to, text), drop(to), close(), on: { connect, message, disconnect } }.
 */
export async function hostRoom(peerId) {
  const peer = await openPeer(peerId);
  const conns = new Map();
  const on = { connect: () => {}, message: () => {}, disconnect: () => {} };
  let closed = false;

  peer.on('connection', (conn) => {
    // Room for every player plus a couple of people still saying hello.
    if (closed || conns.size >= MAX_PLAYERS + 2) { conn.close(); return; }
    let gone = false;
    const leave = () => {
      if (gone) return;
      gone = true;
      conns.delete(conn.peer);
      on.disconnect(conn.peer);
    };
    conn.on('open', () => {
      if (conns.has(conn.peer)) { conn.close(); return; }
      conns.set(conn.peer, conn);
      wire(conn, { onMessage: (text) => on.message(conn.peer, text), onClose: leave });
      on.connect(conn.peer);
    });
  });
  // Lost the line to the matchmaking server: keep playing, try to reconnect for new joiners.
  peer.on('disconnected', () => !closed && peer.reconnect());
  peer.on('error', () => {});

  return {
    on,
    send(to, text) {
      const c = conns.get(to);
      if (c?.open) c.send(text);
    },
    drop(to) {
      const c = conns.get(to);
      if (c) setTimeout(() => c.close(), 200); // let a goodbye message go first
    },
    close() {
      closed = true;
      peer.destroy();
    },
  };
}

/** Join the room hosted at `hostId`. Returns { send(text), close(), on: { message, close } }. */
export async function joinRoom(myId, hostId) {
  const peer = await openPeer(myId);
  return new Promise((resolve, reject) => {
    const conn = peer.connect(hostId, { serialization: 'raw', reliable: true });
    const on = { message: () => {}, close: () => {} };
    let open = false;
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      peer.destroy();
      if (open) on.close();
    };
    const blocked = () => {
      clearTimeout(timer);
      end();
      reject(fail('blocked', 'Direct connection failed'));
    };
    // The room answered but no direct link formed in time (or the browser gave up).
    const timer = setTimeout(blocked, JOIN_TIMEOUT);
    conn.on('iceStateChanged', (state) => !open && state === 'failed' && blocked());
    peer.on('error', (err) => {
      if (open) return;
      clearTimeout(timer);
      end();
      reject(fail(KIND[err.type] || 'other', err.type || 'error'));
    });
    conn.on('open', () => {
      open = true;
      clearTimeout(timer);
      wire(conn, { onMessage: (text) => on.message(text), onClose: end });
      resolve({ on, send: (text) => conn.open && conn.send(text), close: end });
    });
  });
}
