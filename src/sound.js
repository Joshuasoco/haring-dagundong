let ctx, out, fx, noise;
export function unlock() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  out = ctx.createGain();
  fx = ctx.createGain();
  music = ctx.createGain();
  music.connect(out);
  out.gain.value = 0.68;
  music.gain.value = 0.65;
  const compressor = ctx.createDynamicsCompressor();
  fx.connect(out).connect(compressor).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
}
export function mute(on) {
  unlock();
  out.gain.value = on ? 0 : 0.68;
}
function note(type, f, end, d, v, time, bus = fx) {
  const a = ctx.currentTime + time,
    g = ctx.createGain();
  let src;
  if (type === "noise") {
    src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = f;
    src.connect(filter).connect(g);
  } else {
    src = ctx.createOscillator();
    src.type = type;
    src.frequency.setValueAtTime(f, a);
    src.frequency.exponentialRampToValueAtTime(end, a + d);
    src.connect(g);
  }
  g.gain.setValueAtTime(0.0001, a);
  g.gain.linearRampToValueAtTime(v, a + Math.min(0.018, d / 6));
  g.gain.exponentialRampToValueAtTime(0.0001, a + d);
  g.connect(bus);
  src.start(a);
  src.stop(a + d + 0.01);
}
export function launch(k) {
  note("noise", 1400, 0, 0.65, 0.55, 0);
  note(
    "sine",
    510 + 50 * k,
    k === 0 ? 2800 : 1500,
    1,
    k === 0 ? 0.12 : 0.06,
    0.04,
  );
}
export function boom(k, pos) {
  const t = Math.min(1.2, pos.length() / 343);
  const pan = ctx.createPanner();
  pan.positionX.value = pos.x;
  pan.positionY.value = pos.y;
  pan.positionZ.value = pos.z;
  pan.refDistance = 65;
  pan.connect(fx);
  for (const [delay, vol] of [
    [t, 1],
    [t + 0.31, 0.21],
    [t + 0.58, 0.08],
  ]) {
    note("sine", 121, 32, 1.6, 0.8 * vol, delay, pan);
    note("noise", 460, 0, 1.4, 1.3 * vol, delay, pan);
  }
  for (let i = 0; i < 30; i++)
    note("noise", 5800, 0, 0.09, 0.11, t + 0.25 + Math.random() * 1.5, pan);
  signature(k, t, pan);
  if (!k)
    for (let i = 0; i < 5; i++)
      note("noise", 1650, 0, 0.36, 0.48, t + 0.18 * i, pan);
  if (k === 1)
    for (let i = 0; i < 5; i++)
      note("sine", 880 + i * 220, 870 + i * 220, 0.8, 0.07, t + i * 0.1, pan);
}
function signature(k, delay, pan) {
  const n = (wave, f, end, d, v, t) => note(wave, f, end, d, v, t + delay, pan);
  if (k === 2)
    for (let i = 0; i < 9; i++)
      n("sine", 1450 - i * 96, 1350 - i * 96, 1, 0.06, i * 0.12);
  if (k === 3)
    for (const t of [0.33, 0.65])
      for (const f of [330, 415]) n("sawtooth", f, f * 0.97, 0.31, 0.085, t);
  if (k === 4)
    for (let j = 0; j < 3; j++) n("noise", 1100, 0, 0.72, 0.55, j * 0.48);
  if (k === 5)
    for (let i = 0; i < 9; i++)
      n("triangle", 460 + i * 100, 290, 0.25, 0.16, 0.08 * i);
  if (k === 6)
    for (let j = 0; j < 7; j++) n("noise", 720, 0, 1, 0.66, j * 0.23);
  if (k === 7)
    for (const f of [196, 294, 392, 494, 587, 784])
      n("triangle", f, f, 2, 0.19, (f - 196) / 560);
}
let music,
  beat = 0,
  clock = 0;
export function mix(m, s) {
  if (ctx) {
    music.gain.value = m;
    fx.gain.value = s;
  }
}
export function fuse() {
  for (let i = 0; i < 16; i++) note("noise", 6700, 0, 0.76, 0.052, i * 0.18);
  for (let i = 0; i < 62; i++)
    note("noise", 8500, 0, 0.07, 0.075, Math.random() * 3);
}
export function score() {
  if (!ctx || ctx.state !== "running") return;
  const time = ctx.currentTime;
  if (clock > time + 0.1) return;
  clock = Math.max(time, clock);
  const j = beat % 32,
    root = [50, 55, 47, 45][Math.floor(j / 8)];
  function pluck(key, v, len) {
    const f = 440 * 2 ** ((key - 69) / 12);
    for (const [multiple, level] of [
      [1, 1],
      [1.005, 0.53],
      [2, 0.29],
      [3, 0.13],
    ])
      note(
        "sine",
        f * multiple,
        f * multiple * 0.998,
        len,
        v * level,
        clock - time,
        music,
      );
  }
  if (j % 4 === 0) pluck(root - 12, 0.093, 0.78);
  if (j % 4 === 2)
    for (const n of [0, root === 47 ? 3 : 4, 7]) pluck(root + n, 0.036, 0.41);
  const line = [
    74, 78, 81, 78, 76, 74, 69, 73, 71, 74, 79, 78, 76, 71, 69, 67, 66, 71, 74,
    78, 81, 83, 78, 74, 73, 76, 81, 79, 76, 73, 69, 76,
  ];
  if (j % 8 !== 5) pluck(line[j], 0.05, 0.61);
  if (j % 16 === 0) note("noise", 3600, 0, 1.9, 0.032, clock - time);
  if (j % 8 === 3) note("sine", 3810, 3690, 0.14, 0.013, clock - time);
  clock += 0.163;
  beat++;
}
export function crowd() {
  for (let i = 0; i < 32; i++) {
    const f = 260 + Math.random() * 400,
      t = Math.random() * 0.85;
    note("triangle", f, f * 1.55, 1.65, 0.025, t);
    note("noise", 1700, 0, 2, 0.055, t);
  }
  for (const t of [0.18, 0.55, 1.25])
    for (const f of [395, 523]) note("sawtooth", f * 0.93, f, 0.45, 0.044, t);
}

export function pause(hidden) {
  if (ctx) {
    if (hidden) ctx.suspend();
    else ctx.resume();
  }
}
