let ctx, out, fx, music;
let beat = 0,
  clock = 0;
const samples = {};
const files = [
  "lift",
  "whistle",
  "thunder",
  "snap",
  "peony",
  "volley",
  "sparks",
  "valley",
];
export async function preload() {
  const decoder = new OfflineAudioContext(1, 1, 44100);
  const results = await Promise.allSettled(
    files.map(async (name) => {
      const response = await fetch("./audio/" + name + ".mp3", {
        signal: AbortSignal.timeout(7500),
      });
      if (!response.ok) throw Error("Missing sound " + name);
      samples[name] = await decoder.decodeAudioData(
        await response.arrayBuffer(),
      );
    }),
  );
  return results.every((r) => r.status === "fulfilled");
}
export function unlock() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  ctx = new AudioContext();
  fx = ctx.createGain();
  out = ctx.createGain();
  music = ctx.createGain();
  fx.connect(out);
  music.connect(out);
  music.gain.value = 0;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 6;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.21;
  out.connect(limiter).connect(ctx.destination);
  ctx.resume();
}
export function mute(on) {
  unlock();
  out.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.015);
}
export function mix(m, s) {
  if (ctx) {
    music.gain.setTargetAtTime(m, ctx.currentTime, 0.015);
    fx.gain.setTargetAtTime(s, ctx.currentTime, 0.015);
  }
}
function clip(name, time, volume, rate, bus = fx) {
  if (!samples[name]) return;
  const src = ctx.createBufferSource(),
    gain = ctx.createGain();
  src.buffer = samples[name];
  src.playbackRate.value = rate;
  gain.gain.value = volume;
  src.connect(gain).connect(bus);
  src.start(time);
}
export function launch(k) {
  const t = ctx.currentTime;
  if (k === 2 || k === 5) clip("whistle", t, 0.85, 1.02);
  else
    clip(
      "lift",
      t,
      k === 0 ? 0.66 : 0.43,
      [1, 0.86, 1, 1.25, 1.1, 1, 0.76, 0.9][k] + Math.random() * 0.06,
    );
  if (k === 0 || k === 4 || k === 7)
    clip("whistle", t, 0.7, 1.04 + Math.random() * 0.09);
}
// Attack, rolling report, after-crackle and pitch for each shell.
const shells = [
  ["volley", 0.56, 0.94, 1.05],
  ["snap", 0.79, 0.47, 0.93],
  ["peony", 0.48, 0.73, 1.06],
  ["snap", 0.84, 0.42, 0.86],
  ["peony", 1, 0.27, 0.79],
  ["volley", 0.44, 0.79, 1.12],
  ["volley", 0.89, 1, 0.82],
  ["snap", 1.11, 0.9, 0.73],
];
export function boom(k, pos) {
  const t = ctx.currentTime + Math.min(1.2, pos.length() / 343);
  const pan = ctx.createPanner();
  pan.positionX.value = pos.x;
  pan.positionY.value = pos.y;
  pan.positionZ.value = pos.z;
  pan.refDistance = 65;
  pan.connect(fx);
  const [hit, weight, tail, pitch] = shells[k],
    v = pitch * (0.947 + Math.random() * 0.106);
  clip(hit, t, 0.94, v, pan);
  clip("thunder", t + 0.023, weight, v * 0.82, pan);
  clip("sparks", t + 0.18, tail, 0.93 + Math.random() * 0.2, pan);
  clip("valley", t + 0.29, 0.25, 0.76, pan);
  if (k === 3 || k === 7) clip("peony", t + 0.37, 0.85, 0.81, pan);
  if (k === 7) clip("volley", t + 0.81, 0.76, 0.9, pan);
}
function note(type, f, end, d, v, time, bus) {
  const a = ctx.currentTime + time,
    g = ctx.createGain(),
    src = ctx.createOscillator();
  src.type = type;
  src.frequency.setValueAtTime(f, a);
  src.frequency.exponentialRampToValueAtTime(end, a + d);
  src.connect(g);
  g.gain.setValueAtTime(0.0001, a);
  g.gain.linearRampToValueAtTime(v, a + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, a + d);
  g.connect(bus);
  src.start(a);
  src.stop(a + d + 0.01);
}
export function score() {
  if (!ctx || ctx.state !== "running" || music.gain.value < 0.001) return;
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
  clock += 0.163;
  beat++;
}
export function pause(hidden) {
  if (ctx) {
    if (hidden) ctx.suspend();
    else ctx.resume();
  }
}

// This graph has no output connection and never records samples.
export function microphone(stream) {
  const source = ctx.createMediaStreamSource(stream),
    analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  source.connect(analyser);
  const data = new Float32Array(analyser.fftSize);
  return {
    level() {
      analyser.getFloatTimeDomainData(data);
      let power = 0;
      for (const v of data) power += v * v;
      return Math.sqrt(power / data.length);
    },
    stop() {
      source.disconnect();
      stream.getTracks().forEach((track) => track.stop());
    },
  };
}
