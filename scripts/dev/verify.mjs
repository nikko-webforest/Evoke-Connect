#!/usr/bin/env node
// Functional checks against the running development server: authentication, channels,
// direct messages, file uploads and real-time message delivery.
//
// Creates its own test data and removes it again, so it can run against a development
// database at any time. Credentials come from the environment, never from this file:
// RC_DEV_ADMIN_USER and RC_DEV_ADMIN_PASSWORD (see docs/dev-environment.md).
//
// Run it with: scripts/dev/dev.sh verify
import { randomBytes } from 'node:crypto';

const BASE = process.env.RC_DEV_BASE_URL || 'http://127.0.0.1:3000';
const USER = process.env.RC_DEV_ADMIN_USER;
const PASS = process.env.RC_DEV_ADMIN_PASSWORD;
const run = Date.now().toString(36);

if (!USER || !PASS) {
  console.error('RC_DEV_ADMIN_USER and RC_DEV_ADMIN_PASSWORD must be set. See docs/dev-environment.md.');
  process.exit(2);
}

let token;
let userId;
const results = [];

const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};

const api = async (path, { method = 'GET', body, form } = {}) => {
  const headers = {};
  if (token) {
    headers['X-Auth-Token'] = token;
    headers['X-User-Id'] = userId;
  }
  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${BASE}/api/v1/${path}`, { method, headers, body: payload });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
};

// Real-time delivery over DDP: subscribes to a room's message stream, posts a message over
// REST and resolves when the message arrives through the subscription.
const waitForRealtimeMessage = async (rid, text) =>
  new Promise((resolve, reject) => {
    const ws = new WebSocket('ws://127.0.0.1:3000/websocket');
    const timer = setTimeout(() => {
      ws.close();
      reject(new Error('no real-time event within 20s'));
    }, 20000);
    const send = (message) => ws.send(JSON.stringify(message));

    const done = (error, message) => {
      clearTimeout(timer);
      ws.close();
      return error ? reject(error) : resolve(message);
    };

    ws.addEventListener('open', () => send({ msg: 'connect', version: '1', support: ['1'] }));
    ws.addEventListener('error', () => done(new Error('websocket connection failed')));
    ws.addEventListener('message', async (event) => {
      const data = JSON.parse(event.data);
      if (data.msg === 'ping') {
        send({ msg: 'pong' });
      } else if (data.msg === 'connected') {
        send({ msg: 'method', id: 'login', method: 'login', params: [{ resume: token }] });
      } else if (data.msg === 'result' && data.id === 'login') {
        if (data.error) return done(new Error(`DDP login failed: ${data.error.reason}`));
        send({ msg: 'sub', id: 'sub1', name: 'stream-room-messages', params: [rid, false] });
      } else if (data.msg === 'ready' && data.subs?.includes('sub1')) {
        await api('chat.postMessage', { method: 'POST', body: { roomId: rid, text } });
      } else if (data.msg === 'changed' && data.collection === 'stream-room-messages') {
        // The streamer sends the message as the last element of args.
        const message = data.fields.args.at(-1);
        if (message?.msg === text) return done(null, message);
      }
    });
  });

const created = { messages: [], userId: null, roomId: null };

const cleanup = async () => {
  for (const { roomId, msgId } of created.messages) {
    await api('chat.delete', { method: 'POST', body: { roomId, msgId } }).catch(() => {});
  }
  if (created.roomId) {
    await api('rooms.delete', { method: 'POST', body: { roomId: created.roomId } }).catch(() => {});
  }
  if (created.userId) {
    await api('users.delete', { method: 'POST', body: { userId: created.userId } }).catch(() => {});
  }
};

try {
  // 1: the API answers without authentication
  const info = await fetch(`${BASE}/api/info`);
  check('REST API answers', info.ok, `status ${info.status}`);

  // 2: authentication
  const login = await api('login', { method: 'POST', body: { user: USER, password: PASS } });
  token = login.json?.data?.authToken;
  userId = login.json?.data?.userId;
  check('admin signs in', Boolean(token && userId), token ? `user ${USER}` : `status ${login.status}`);

  // 3: channels
  const channels = await api('channels.list');
  const general = channels.json?.channels?.find((channel) => channel.name === 'general');
  check('#general is listed', Boolean(general), general ? `room ${general._id}` : 'not found');
  if (!general) throw new Error('cannot continue without #general');

  // 4: posting a channel message
  const channelText = `verify channel ${run}`;
  const posted = await api('chat.postMessage', { method: 'POST', body: { roomId: general._id, text: channelText } });
  if (posted.json?.message?._id) created.messages.push({ roomId: general._id, msgId: posted.json.message._id });
  const history = await api(`channels.history?roomId=${general._id}&count=10`);
  const inHistory = history.json?.messages?.some((message) => message._id === posted.json?.message?._id);
  check('message reaches the channel', posted.status === 200 && inHistory === true, `status ${posted.status}`);

  // 5: direct messages
  const testUser = `verify.${run}`;
  const testPassword = randomBytes(18).toString('base64url');
  const user = await api('users.create', {
    method: 'POST',
    body: {
      name: `Verify ${run}`,
      email: `${testUser}@evoke.local`,
      username: testUser,
      password: testPassword,
      roles: ['user'],
      requirePasswordChange: false,
      sendWelcomeEmail: false,
    },
  });
  created.userId = user.json?.user?._id ?? null;
  const dm = await api('dm.create', { method: 'POST', body: { username: testUser } });
  created.roomId = dm.json?.room?._id ?? null;
  const dmText = `verify dm ${run}`;
  const dmPosted = await api('chat.postMessage', { method: 'POST', body: { roomId: created.roomId, text: dmText } });
  if (dmPosted.json?.message?._id) created.messages.push({ roomId: created.roomId, msgId: dmPosted.json.message._id });
  const dmHistory = await api(`im.history?roomId=${created.roomId}&count=10`);
  const dmInHistory = dmHistory.json?.messages?.some((message) => message.msg === dmText);
  check('direct message is delivered', Boolean(created.roomId) && dmInHistory === true, created.roomId ? `room ${created.roomId}` : `status ${dm.status}`);

  // 6: file upload
  const form = new FormData();
  form.append('file', new Blob([`verification upload ${run}\n`], { type: 'text/plain' }), `verify-${run}.txt`);
  const upload = await api(`rooms.media/${general._id}`, { method: 'POST', form });
  const fileId = upload.json?.file?._id;
  const confirm = fileId
    ? await api(`rooms.mediaConfirm/${general._id}/${fileId}`, { method: 'POST', body: { msg: `verify upload ${run}` } })
    : { status: 0, json: {} };
  if (confirm.json?.message?._id) created.messages.push({ roomId: general._id, msgId: confirm.json.message._id });
  const uploaded = Boolean(confirm.json?.message?.file?._id);
  check('file upload is stored and posted', uploaded, uploaded ? `file ${confirm.json.message.file._id}` : `status ${upload.status}/${confirm.status}`);

  // 7: real-time delivery
  const realtimeText = `verify realtime ${run}`;
  const realtime = await waitForRealtimeMessage(general._id, realtimeText);
  if (realtime?._id) created.messages.push({ roomId: general._id, msgId: realtime._id });
  check('message arrives over the real-time stream', Boolean(realtime?._id), realtime ? `message ${realtime._id}` : 'not received');
} catch (error) {
  check('verification run completed', false, error.message);
} finally {
  await cleanup();
}

const failed = results.filter((result) => !result.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
