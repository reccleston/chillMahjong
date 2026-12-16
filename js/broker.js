// The smallest MQTT client that does the job: subscribe to one topic, publish to others, notice a dead line.
// The public brokers it talks to are free relays. Everything sent through them is already encrypted (see net.js).

const te = new TextEncoder(), td = new TextDecoder();
const str = (s) => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(head, body) {
  const len = [];
  let n = body.length;
  do { const x = n % 128; n = Math.floor(n / 128); len.push(n ? x | 128 : x); } while (n);
  const out = new Uint8Array(1 + len.length + body.length);
  out[0] = head; out.set(len, 1); out.set(body, 1 + len.length);
  return out;
}

/** Keeps a line to a broker open, reconnecting by itself. { up, send(topic, text), check(), close() } */
export function openBroker(url, topic, onText, onChange = () => {}) {
  let ws = null, heard = 0, opened = 0, closed = false, retry = null, buf = new Uint8Array(0), probe = null;
  const line = {
    up: false,
    send(to, text) {
      if (!line.up || ws.readyState !== 1) return false;
      const head = str(to), data = te.encode(text), body = new Uint8Array(head.length + data.length);
      body.set(head); body.set(data, head.length);
      ws.send(packet(0x30, body));
      return true;
    },
    /** Something looks wrong: if the broker doesn't answer within 3 seconds, start a new line. */
    check() {
      if (closed || probe) return;
      if (!line.up) { if (Date.now() - opened > 4000) connect(); return; }
      const asked = Date.now();
      try { ws.send(packet(0xc0, [])); } catch { /* dead already */ }
      probe = setTimeout(() => { probe = null; if (heard < asked) connect(); }, 3000);
    },
    close() { closed = true; clearInterval(beat); clearTimeout(retry); clearTimeout(probe); drop(); },
  };
  function drop() {
    if (ws) { ws.onopen = ws.onmessage = ws.onclose = null; try { ws.close(); } catch { /* ignore */ } ws = null; }
    if (line.up) { line.up = false; onChange(); }
  }
  function connect() {
    if (closed) return;
    clearTimeout(retry); clearTimeout(probe); probe = null;
    drop();
    opened = Date.now(); buf = new Uint8Array(0);
    ws = new WebSocket(url, 'mqtt');
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str(`cm${Math.random().toString(36).slice(2, 14)}`)]));
    ws.onclose = () => { drop(); if (!closed) retry = setTimeout(connect, 2500); };
    ws.onmessage = (e) => {
      heard = Date.now();
      const add = new Uint8Array(e.data), all = new Uint8Array(buf.length + add.length);
      all.set(buf); all.set(add, buf.length); buf = all;
      for (;;) {
        let i = 1, len = 0, mul = 1, b;
        do { if (i >= buf.length) return; b = buf[i++]; len += (b & 127) * mul; mul *= 128; } while (b & 128);
        if (len > 300000) { connect(); return; }
        if (buf.length < i + len) return;
        const kind = buf[0] >> 4, body = buf.slice(i, i + len);
        buf = buf.slice(i + len);
        if (kind === 2) ws.send(packet(0x82, [0, 1, ...str(topic), 0]));
        if (kind === 9) { line.up = true; onChange(); }
        if (kind === 3) onText(td.decode(body.slice(2 + (body[0] << 8) + body[1])));
      }
    };
  }
  const beat = setInterval(() => {
    if (line.up && Date.now() - heard > 8000) line.check();
    else if (!line.up && Date.now() - opened > 9000) connect();
  }, 4000);
  connect();
  return line;
}
