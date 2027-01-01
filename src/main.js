import { glyph } from "./glyphs";
import { player } from "./player";
import {
  breathGate,
  chargeMeter,
  particleBudget,
  launchInterval,
  full,
} from "./rules";
import { post } from "./post";
import { serpent, bite } from "./story";
import { town, texture, haze } from "./town";
import { morph } from "./morph";
import "./style.css";
import * as T from "three";
import { shell, names, colors } from "./fire";
import * as audio from "./sound";
const $ = (id) => document.getElementById(id),
  canvas = $("world"),
  R = Math.random;
const renderer = new T.WebGLRenderer({ canvas }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(60, 1, 0.1, 550);
const paint = post(renderer, scene, camera);
const [lightTown, soundsReady, dragon, walker] = await Promise.all([
    town(scene),
    audio.preload().catch(() => false),
    serpent(scene),
    player(scene),
  ]),
  smoke = haze(scene);
if (!soundsReady) $("soundStatus").hidden = false;
const moon = new T.Sprite(
  new T.SpriteMaterial({
    fog: false,
    map: texture(512, (g) => {
      const halo = g.createRadialGradient(256, 256, 48, 256, 256, 256);
      halo.addColorStop(0, "#b9dfff77");
      halo.addColorStop(0.42, "#8aafff20");
      halo.addColorStop(0.85, "#859dff02");
      halo.addColorStop(1, "#8aafff00");
      g.fillStyle = halo;
      g.fillRect(0, 0, 512, 512);
      g.beginPath();
      g.arc(256, 256, 67, 0, 7);
      g.fillStyle = "#e5d8ba";
      g.fill();
      g.clip();
      for (let i = 0; i < 280; i++) {
        g.beginPath();
        g.arc(180 + R() * 150, 180 + R() * 150, R() ** 3 * 18, 0, 7);
        g.fillStyle = "#58507620";
        g.fill();
      }
    }),
    depthWrite: false,
    transparent: true,
  }),
);
moon.scale.setScalar(69);
scene.add(moon);
const sky = document.createElement("canvas");
sky.width = 2048;
sky.height = 1200;
const pen = sky.getContext("2d"),
  gradient = pen.createLinearGradient(0, 0, 0, 1200);
["#03061b", "#10194a", "#543867", "#17152e"].forEach((c, i) =>
  gradient.addColorStop([0, 0.43, 0.77, 1][i], c),
);
pen.fillStyle = gradient;
pen.fillRect(0, 0, 2048, 1200);
// Layered low frequency noise, lit by the skyline.
pen.globalCompositeOperation = "screen";
for (const scale of [12, 24, 48, 96, 192]) {
  const layer = document.createElement("canvas");
  layer.width = scale;
  layer.height = scale;
  const g = layer.getContext("2d");
  for (let i = 0; i < scale * scale; i++) {
    g.fillStyle =
      "rgba(109,89,178," + T.MathUtils.seededRandom() ** 3 * 0.108 + ")";
    g.fillRect(i % scale, Math.floor(i / scale), 1, 1);
  }
  pen.drawImage(layer, 0, 0, 2048, 1150);
}
pen.globalCompositeOperation = "source-over";
for (let i = 0; i < 2500; i++) {
  pen.fillStyle = "rgba(212,229,255," + R() * 0.76 + ")";
  pen.beginPath();
  pen.arc(R() * 2048, R() * 950, 0.25 + R() ** 5 * 1.55, 0, 7);
  pen.fill();
}
scene.background = new T.CanvasTexture(sky);
scene.background.colorSpace = T.SRGBColorSpace;
camera.position.set(0, 3, 20);
camera.rotation.order = "YXZ";
camera.rotation.x = 0.27;
let now = 0,
  mode = "play",
  started = false,
  lastDecoration = -1,
  auto = false,
  choice = 0,
  points = 0,
  last = -1,
  next = 0,
  held = null,
  orbit = false,
  yaw = 0;
const moonHeight = 0.39;
const sight = new T.Vector4(0.5, 1 - moonHeight, 1 - moonHeight, 0);
const scope = $("scope");
scope.style.top = moonHeight * 100 + "%";
let dragStart = null;
let eclipseSpeed = 1,
  finish = 0,
  eclipse = -1,
  escape = -1;
const story = $("story");
const shots = [],
  pointers = new Map();
const reduced = $("reduce");
reduced.checked = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(pointer:coarse)").matches;
if (mobile)
  $("hint").textContent = "Drag to walk · Tap the sky or enable the mic";
const initial = mobile ? 1 : navigator.hardwareConcurrency >= 8 ? 2 : 1;
let quality = initial,
  frames = 0,
  since = 0,
  kick = 0,
  prev = 0;
const prefs = $("quality"),
  panel = $("panel");
function resize() {
  if (!started || mode === "end") {
    shots.forEach((s) => remove(s.mesh));
    shots.length = 0;
    next = 0;
    last = -1;
  }
  prefs.options[0].textContent = "Auto · " + ["Low", "Medium", "High"][quality];
  scene.background.repeat.set(Math.min(1, innerWidth / innerHeight / 1.7), 1);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      [1, 1.25, 1.6][quality],
      Math.sqrt(
        [850000, 1450000, 2800000][quality] / (innerWidth * innerHeight),
      ),
    ),
  );
  renderer.setSize(innerWidth, innerHeight, false);
}
onresize = resize;
resize();
function point(x, y, d = 66) {
  return new T.Vector3(
    (2 * x - 1) * d * 0.577 * camera.aspect,
    (1 - 2 * y) * d * 0.577,
    -d,
  )
    .applyQuaternion(camera.quaternion)
    .add(camera.position);
}
function burst(k, pos, size) {
  if (k >= 0 && !reduced.checked) kick = 0.57;
  const budget = particleBudget(quality);
  const count = Math.floor(budget / (reduced.checked ? 12 : 7));
  smoke.emit(pos, k === -2 ? 0xff4455 : colors[k] || colors[0], now);
  const mesh = shell(k, count, size);
  mesh.position.copy(pos);
  scene.add(mesh);
  mesh.rotation.y = camera.rotation.y;
  mesh.rotation.x = 0.16;
  shots.push({ mesh, start: now, k, color: colors[k] || colors[0] });
  if (k >= 0)
    audio.boom(
      k,
      pos
        .clone()
        .sub(camera.position)
        .applyQuaternion(camera.quaternion.clone().invert()),
    );
}
function remove(mesh) {
  scene.remove(mesh);
  if (mesh.material.isPointsMaterial) mesh.geometry.dispose();
  mesh.material.dispose();
}
// Each earned point travels from its burst into the corresponding lunar marker.
const threads = [];
function collect(pos, index) {
  const mesh = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      size: 0.235,
      color: 0xffcf67,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.geometry.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(480 * 3), 3),
  );
  mesh.frustumCulled = false;
  scene.add(mesh);
  threads.push({ mesh, pos, index, start: now });
}
function weave() {
  for (let i = threads.length - 1; i >= 0; i--) {
    const { mesh, pos, index, start } = threads[i];
    const time = (now - start - 0.17) / 0.82;
    if (time >= 1 || reduced.checked)
      $("marks").children[index].classList.add("lit");
    if (time > 1.38 || reduced.checked) {
      remove(mesh);
      threads.splice(i, 1);
      continue;
    }
    mesh.visible = time >= 0;
    if (time < 0) continue;
    const angle = (index * Math.PI) / 4;
    const r = 0.44 * Math.min(0.16, 0.33 * camera.aspect);
    const dst = point(
      0.5 + (Math.sin(angle) * r) / camera.aspect,
      0.23 - Math.cos(angle) * r,
    );
    const buf = mesh.geometry.attributes.position;
    for (let j = 0; j < buf.count; j++) {
      const trail = (j / buf.count) ** 1.5;
      const u = Math.min(1, Math.max(0, time - trail * 0.38)),
        v = 1 - u;
      const spread = trail * (0.18 + 2.3 * v);
      buf.setXYZ(
        j,
        pos.x * v + dst.x * u + Math.sin(j * 65) * spread + u * v * 12,
        pos.y * v + dst.y * u + Math.cos(j * 27) * spread + u * v * 23,
        pos.z * v + dst.z * u,
      );
    }
    mesh.material.opacity = Math.min(1, (1.38 - time) * 2.65);
    buf.needsUpdate = true;
  }
}
const exhaust = texture(64, (g) => {
  const light = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.24, "#ffdf93bd");
  light.addColorStop(1, "#e85c1300");
  g.fillStyle = light;
  g.fillRect(0, 0, 64, 64);
});
function fire(x, y, q) {
  const k = choice;
  if (mic) gate = breathGate();
  const depth = auto ? 66 : 49 + 32 * q;
  const margin = Math.min(0.32, 0.24 / camera.aspect);
  const pos =
    k === 7
      ? point(sight.x, 1 - sight.y)
      : point(
          margin + T.MathUtils.clamp(x, 0, 1) * (1 - 2 * margin),
          0.267 + 0.215 * T.MathUtils.clamp(y, 0, 1) - 0.052 * q,
          depth,
        );
  const mesh = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      color: 0xffce8a,
      map: exhaust,
      transparent: true,
      depthWrite: false,
      size: 0.24,
      blending: T.AdditiveBlending,
    }),
  );
  const coords = new Float32Array(300 * 3);
  mesh.geometry.setAttribute("position", new T.BufferAttribute(coords, 3));
  mesh.frustumCulled = false;
  scene.add(mesh);
  const before = Math.floor(points);
  const repeated = last === k;
  points = chargeMeter(points, last, k);
  shots.push({
    flight: walker.launch(now, auto, camera),
    award: Math.floor(points) > before ? before : null,
    mesh,
    k,
    start: now,
    pos,
    size:
      (k === 7 ? 1 : depth / 66) *
      (12 + q * 7) *
      Math.min(1, camera.aspect * 1.3),
  });
  audio.launch(k);
  last = k;
  $("meter").value = points;
  $("count").textContent = Math.floor(points) + " / 8";

  if (points < full)
    $("hint").textContent = mic
      ? "Blow again · Tap mic to stop"
      : repeated
        ? "Switch shells to charge faster"
        : "";
  if (points === full) $("show").hidden = true;

  if (k === 7) {
    stopMic();
    escape = now + 0.95;
    mode = "rescue";
    finish = now + 3.6;
    $("hud").hidden = true;
  } else if (points === full) {
    stopMic();
    eclipseSpeed = reduced.checked ? 2 : 1;
    eclipse = now + 2.35;
    mode = "eclipse";
    $("bar").parentElement.hidden = true;
    select(7);
    $("hint").textContent = "Drag to aim · Release to fire the Crown";
  }
  next = now + (auto ? 3.4 : launchInterval);
}
function select(k) {
  if (
    k < 0 ||
    k >= names.length ||
    (k === 7 && points < full) ||
    (points === full && k !== 7)
  )
    return;
  choice = k;
  $("selected").textContent = names[k];
  Array.from($("bar").children).forEach((b, i) => {
    b.classList.toggle("on", i === k);
    b.setAttribute("aria-pressed", i === k);
    b.disabled = points === full ? i !== 7 : i === 7;
  });
}
names.forEach((n, k) => {
  let b = document.createElement("button");
  b.disabled = k === 7;
  b.innerHTML = glyph(k);
  b.title = n + " · " + (k + 1);
  b.setAttribute("aria-label", n);
  b.onclick = (event) => {
    select(k);
    if (event.detail) b.blur();
  };
  $("bar").append(b);
});
$("marks").innerHTML = Array.from(
  { length: 8 },
  (_, i) =>
    '<path transform="rotate(' +
    i * 45 +
    ' 50 50)" d="M50 2 52.3 6 50 10 47.7 6Z"/>',
).join("");
select(0);
setEffects();
$("mute").onclick = () => audio.mute($("mute").classList.toggle("on"));
function mix() {
  audio.mix(+$("music").value / 100, +$("effects").value / 100);
}
$("music").oninput = $("effects").oninput = mix;
function setEffects() {
  document.body.classList.toggle("reduced", reduced.checked);
  if (reduced.checked) clearDecorations();
  $("less").textContent = reduced.checked ? "Full effects" : "Reduce effects";
}
function clearDecorations() {
  for (let i = shots.length - 1; i >= 0; i--) {
    if (shots[i].k < 0) {
      remove(shots[i].mesh);
      shots.splice(i, 1);
    }
  }
}
const breath = $("breath");
let mic,
  gate,
  request = 0,
  space = false;
function stopMic() {
  request++;
  mic?.stop();
  mic = null;
  breath.style.removeProperty("--level");
  breath.setAttribute("aria-pressed", "false");
  breath.setAttribute("aria-label", "Enable microphone to blow a firework");
  breath.title = "Enable microphone to blow a firework";
  if (mode === "play" && points < full) $("hint").textContent = "";
}
breath.onclick = async () => {
  if (breath.getAttribute("aria-pressed") === "true") {
    stopMic();
    return;
  }
  if (auto || mode !== "play") return;
  begin();
  const id = ++request;
  breath.setAttribute("aria-pressed", "true");
  breath.setAttribute("aria-label", "Turn microphone off");
  breath.title = "Turn microphone off";
  $("hint").textContent = "Allow microphone access to blow · Audio stays local";
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    if (id !== request) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    mic = audio.microphone(stream);
    gate = breathGate();
    stream.getAudioTracks()[0].onended = () => {
      if (id === request) stopMic();
    };
    $("hint").textContent = "Blow briefly to launch · Tap mic to stop";
  } catch {
    stream?.getTracks().forEach((track) => track.stop());
    if (id === request) {
      stopMic();
      $("hint").textContent = "Mic unavailable · Tap the sky to launch";
    }
  }
};
window.addEventListener("pagehide", stopMic);

function begin() {
  audio.unlock();
  mix();
  if (!started) {
    started = true;
    next = now;
    clearDecorations();
    document.querySelector("footer").hidden = true;
    $("hint").textContent = "";
  }
}
$("less").onclick = () => {
  reduced.checked = !reduced.checked;
  setEffects();
};
reduced.onchange = setEffects;
$("settings").onclick = () => panel.showModal();
$("home").onclick = $("again").onclick = () => location.reload();
$("show").onclick = () => {
  if (mode !== "play") return;
  begin();
  stopMic();
  canvas.onpointercancel();
  auto = !auto;
  document.body.classList.toggle("showing", auto);
  $("show").querySelector("span").textContent = auto
    ? "Take control"
    : "Watch show";
  $("show").setAttribute(
    "aria-label",
    auto ? "Take control" : "Watch the Show",
  );
  $("show").title = auto ? "Take control" : "Watch the Show";
  $("show")
    .querySelector("path")
    .setAttribute("d", auto ? "M7 5v14M17 5v14" : "M6 4L20 12 6 20Z");
  next = auto ? Math.max(now, next) : Math.min(next, now + launchInterval);
};
prefs.onchange = () => {
  quality = prefs.selectedIndex ? prefs.selectedIndex - 1 : initial;
  resize();
  since = now;
  frames = 0;
};
function toggle() {
  if (mic || breath.getAttribute("aria-pressed") === "true") stopMic();
  document.body.classList.toggle("clean");
}

$("hide").onclick = toggle;
let tapped = -1;
document.addEventListener(
  "pointerdown",
  (e) => {
    if (
      !document.body.classList.contains("clean") ||
      Math.min(e.clientX, innerWidth - e.clientX) > 82 ||
      Math.min(e.clientY, innerHeight - e.clientY) > 82
    )
      return;
    e.stopPropagation();
    if (now - tapped < 0.5) toggle();
    tapped = now;
  },
  true,
);
onkeyup = (e) => {
  if (e.code !== "Space" || !space) return;
  space = false;
  if (held !== null && mode === "play" && !panel.open && !auto && now >= next)
    fire(...aim, Math.min(1, now - held));
  held = null;
};
onkeydown = (e) => {
  if (
    e.code === "Space" &&
    !panel.open &&
    !auto &&
    mode === "play" &&
    !e.target.closest("button,input,select")
  ) {
    e.preventDefault();
    if (!e.repeat && held === null) {
      begin();
      space = true;
      held = now;
    }
  }
  if (!panel.open && e.key.toLowerCase() === "h") toggle();
  if (+e.key && !panel.open && !auto) select(+e.key - 1);
};
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  if (mode !== "play" || auto || space) return;
  if (e.button !== 2) begin();
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e.clientX);
  orbit = e.button === 2 || pointers.size > 1;
  held = orbit ? null : now;
  if (choice === 7 && !orbit) dragStart = [e.clientX, e.clientY];
  canvas.onpointermove(e);
};
let aim = [0.5, 0.35];
canvas.onpointermove = (e) => {
  if (orbit && pointers.has(e.pointerId)) {
    yaw = T.MathUtils.clamp(
      yaw - ((e.clientX - pointers.get(e.pointerId)) * 0.004) / pointers.size,
      -0.195,
      0.195,
    );
    pointers.set(e.pointerId, e.clientX);
  } else if (choice === 7 && dragStart && pointers.has(e.pointerId)) {
    const range = Math.min(0.1, camera.aspect * 0.21);
    sight.x =
      0.5 +
      T.MathUtils.clamp(
        ((e.clientX - dragStart[0]) * 0.55) / innerHeight,
        -range,
        0.055,
      ) /
        camera.aspect;
    sight.y =
      1 -
      moonHeight +
      T.MathUtils.clamp(
        ((dragStart[1] - e.clientY) * 0.55) / innerHeight,
        -0.046,
        0.055,
      );
  } else aim = [e.clientX / innerWidth, e.clientY / innerHeight];
};
canvas.onpointerup = (e) => {
  if (!pointers.delete(e.pointerId)) return;
  if (held !== null && mode === "play" && now >= next)
    fire(...aim, Math.min(1, now - held));
  held = null;
  if (!pointers.size) orbit = false;
};
canvas.onpointercancel = () => {
  space = false;
  dragStart = null;
  pointers.clear();
  held = null;
  orbit = false;
};
window.addEventListener("blur", canvas.onpointercancel);
document.addEventListener("visibilitychange", () => {
  prev = 0;
  if (document.hidden) stopMic();
  audio.pause(document.hidden);
});
function frame(ms) {
  const dt = prev ? Math.min(0.25, (ms - prev) / 1000) : 0;
  prev = ms;
  now += dt;
  if (!since) since = now;
  frames++;
  if (now - since > 3) {
    if (
      !prefs.selectedIndex &&
      quality > 0 &&
      frames / (now - since) < (mobile ? 28 : 49)
    ) {
      quality--;
      resize();
    }
    frames = 0;
    since = now;
  }
  kick *= Math.exp(-dt * 6);
  if (started) audio.score();
  const free = escape < 0 ? -1 : now - escape;
  const swallowed = eclipse < 0 ? -1 : (now - eclipse) * eclipseSpeed;
  const center =
    T.MathUtils.smoothstep(swallowed, 0, 4.6) *
    (1 - T.MathUtils.smoothstep(free, 0.55, 2.45));
  if (mode === "eclipse" && now >= eclipse) $("hud").hidden = true;
  if (mode === "eclipse" && swallowed >= bite + 1) {
    $("orbit").hidden = true;
    $("bar").parentElement.hidden = false;
    mode = "play";
    $("hud").hidden = auto;
    next = now + (auto ? 1.4 : 0);
  }
  let message = "";
  if (mode === "eclipse" && swallowed > bite + 0.25)
    message = "The serpent has swallowed the moon!";
  if (auto && mode === "play" && points === full)
    message = "Crown · Free the moon";
  if (message !== story.textContent) {
    story.hidden = !message;
    story.textContent = message;
  }
  const narrow = T.MathUtils.smoothstep(1 - camera.aspect, 0, 0.5);
  const drift = reduced.checked ? 0 : 0.053 * Math.sin(now * 0.19);
  const angle = yaw + drift;
  const push = reduced.checked ? 0 : center;
  camera.rotation.x = 0.326 + 0.112 * push;
  scene.backgroundIntensity = 1 - 0.62 * center;

  camera.rotation.y = angle;
  camera.position.set(
    18 * Math.sin(angle) - narrow * 1.3,
    2.88 + narrow * 0.86,
    20 - 3.5 * push + narrow * 10 + 18 * (Math.cos(angle) - 1),
  );
  const manual = mode === "play" && !auto && !panel.open;
  walker.walk(camera, dt, manual, reduced.checked, center);
  walker.hold(
    camera,
    now,
    choice,
    held === null ? 0 : Math.min(1, now - held),
    mode === "play" && !auto && !document.body.classList.contains("clean"),
    reduced.checked,
  );
  if (mic && manual) {
    const level = mic.level();
    if (!reduced.checked)
      breath.style.setProperty("--level", Math.min(12, level * 135) + "px");
    if (held === null && now >= next && gate(level, dt)) fire(...aim, 0.94);
  }
  // One distant gold shell lights the profile without awarding another marker.
  if (
    mode === "eclipse" &&
    !reduced.checked &&
    swallowed >= 4.17 &&
    swallowed - dt * eclipseSpeed < 4.17
  ) {
    burst(
      0,
      point(0.8, 0.235 + 0.33 * narrow, 83),
      Math.min(17, camera.aspect * 16),
    );
  }
  if (mode === "rescue" && now >= finish) {
    mode = "name";
    $("menu").style.visibility = "hidden";
    $("menu").hidden = false;
    morph(reduced.checked, () => {
      mode = "end";
      $("menu").style.visibility = "";
      next = now;
    });
  }
  if ((!started || mode === "end") && now >= next && !reduced.checked) {
    if (!shots.length) {
      burst(
        -1,
        point(mode === "end" ? 0.16 : 0.245, 0.327),
        Math.min(20, camera.aspect * 19),
      );
      shots.at(-1).start -= 0.64;
    }
    const side = lastDecoration === -2 ? -1 : 1;
    lastDecoration = side === 1 ? -2 : -1;
    burst(
      lastDecoration,
      point(
        0.5 + side * (mode === "end" ? 0.36 : 0.237 + R() * 0.07),
        0.245 + R() * 0.19 + narrow * 0.12,
      ),
      Math.min(15 + R() * 4, camera.aspect * 17),
    );
    next = now + 1.26;
  }
  if (mode === "play" && auto && now >= next) {
    select(points === full ? 7 : (last + 1) % 7);
    fire(0.22 + 0.56 * R(), 0.55, 0.85);
  }
  const scoped =
    manual && choice === 7 && !document.body.classList.contains("clean");
  scope.classList.toggle("active", scoped);
  sight.w = scoped ? Math.min(0.3, 0.42 * camera.aspect) : 0;
  if (scoped) {
    scope.style.width = 2 * sight.w * innerHeight + "px";
    $("lock").style.strokeDashoffset =
      held === null ? 1 : 1 - Math.min(1, now - held);
    if (held === null) {
      sight.x = 0.5;
      sight.y = 1 - moonHeight;
    }
  }
  $("target").hidden = held === null || scoped;
  if (held !== null)
    $("target").style.cssText =
      "left:" +
      aim[0] * 100 +
      "%;top:" +
      aim[1] * 100 +
      "%;transform:translate(-50%,-50%) scale(" +
      (1 + Math.min(1, now - held)) +
      ")";
  for (let i = shots.length - 1; i >= 0; i--) {
    const { mesh, k, start, pos, size, award, flight } = shots[i],
      t = now - start;
    if (t > (pos ? 0.91 : 3.7)) {
      remove(mesh);
      shots.splice(i, 1);
      if (pos) {
        flight.remove();
        burst(k, pos, size);
        if (award !== null) collect(pos, award);
      }
    } else if (pos) {
      const buf = mesh.geometry.attributes.position,
        origin = flight.start;
      // Accelerate away from the socket before the climb levels out.
      const progress = (v) => v * v * (2 - v);
      flight.update(progress(t / 0.91), pos);
      mesh.material.size = 0.014 + 0.38 * t;
      for (let j = 0; j < buf.count; j++) {
        const v = Math.max(0, (t - j * 0.00084) / 0.91),
          u = progress(v),
          r = ((0.09 + 1.12 * u) * j) / buf.count;
        buf.setXYZ(
          j,
          origin.x + (pos.x - origin.x) * u + r * (R() - 0.5),
          origin.y +
            (pos.y - origin.y) * u +
            Math.sin(u * Math.PI) * 6 +
            r * (R() - 0.5),
          origin.z + (pos.z - origin.z) * u + r * (R() - 0.5),
        );
      }
      mesh.geometry.setDrawRange(
        0,
        Math.min(buf.count, Math.ceil(t / 0.00084)),
      );
      buf.needsUpdate = true;
    } else {
      mesh.material.uniforms.age.value = t;
      mesh.material.uniforms.px.value =
        renderer.getPixelRatio() * (innerWidth < 600 ? 0.7 : 1);
    }
  }
  weave();
  const mx = 0.5,
    my = T.MathUtils.lerp(0.23, moonHeight, center);
  moon.position.copy(point(mx, my, 183));
  moon.visible = swallowed < bite + 0.32 || free > 0.18;
  const size =
    free >= 0
      ? T.MathUtils.smoothstep(free, 0.18, 0.54)
      : 1 - T.MathUtils.smoothstep(swallowed, bite - 0.19, bite + 0.32);
  moon.scale.setScalar((69 + 9 * center) * size);
  dragon(swallowed, free, camera, point(mx, my, 108), reduced.checked);
  smoke.update(now, reduced.checked, center, point(mx, my, 88), swallowed);
  lightTown(shots, now, reduced.checked, quality, center);
  if (!reduced.checked) camera.rotation.z = kick * 0.006 * Math.sin(62 * now);
  else camera.rotation.z = 0;
  paint(now, quality, kick, reduced.checked, sight);
  requestAnimationFrame(frame);
}
$("loading").querySelector("progress").value = 80;
document.fonts
  .load("400 36px Cinzel")
  .then(() => document.fonts.ready)
  .finally(() => {
    $("loading").querySelector("progress").value = 100;
    requestAnimationFrame(() => {
      if ($("loading").querySelector("progress"))
        $("loading").style.display = "none";
    });
  });
requestAnimationFrame(frame);
