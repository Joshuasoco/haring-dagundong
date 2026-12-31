import { chargeMeter, particleBudget, launchInterval, full } from "./rules";
import { post } from "./post";
import { cracker, serpent } from "./story";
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
const lightTown = await town(scene),
  smoke = haze(scene);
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
      g.fillStyle = "#fff5dd";
      g.fill();
      g.clip();
      for (let i = 0; i < 280; i++) {
        g.beginPath();
        g.arc(180 + R() * 150, 180 + R() * 150, R() ** 3 * 18, 0, 7);
        g.fillStyle = "#817b990f";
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
  mode = "menu",
  auto = false,
  choice = 0,
  points = 0,
  last = -1,
  next = 0,
  held = null,
  orbit = false,
  yaw = 0;
let finish = 0,
  began = 0,
  eclipse = -1,
  escape = -1;
const hero = cracker(scene),
  dragon = serpent(scene),
  story = $("story");
document.fonts.load('30px "Noto Sans Tagalog"', "ᜑᜇᜒᜅ᜔");
const shots = [],
  pointers = new Map();
const reduced = $("reduce");
reduced.checked = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(pointer:coarse)").matches;
const initial = mobile ? 1 : navigator.hardwareConcurrency >= 8 ? 2 : 1;
let quality = initial,
  frames = 0,
  since = 0,
  kick = 0,
  prev = 0;
const prefs = $("quality"),
  panel = $("panel");
function resize() {
  if (mode === "menu" || mode === "end") {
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
  if (k >= 0 && !reduced.checked) kick = 1;
  const budget = particleBudget(quality);
  const count = Math.floor(budget / (reduced.checked ? 12 : 7));
  smoke.emit(pos, k === -2 ? 0xff4455 : colors[k] || colors[0], now);
  const mesh = shell(k, count, size);
  mesh.position.copy(pos);
  scene.add(mesh);
  mesh.rotation.y = yaw;
  mesh.rotation.x = 0.16;
  shots.push({ mesh, start: now, k, color: colors[k] || colors[0] });
  if (k >= 0) audio.boom(k, pos.clone().sub(camera.position));
}
function remove(mesh) {
  scene.remove(mesh);
  if (mesh.material.isPointsMaterial) mesh.geometry.dispose();
  mesh.material.dispose();
}
function fire(x, y, q) {
  const k = choice;
  const margin = Math.min(0.32, 0.24 / camera.aspect);
  const pos =
    k === 7
      ? point(0.5, 0.32)
      : point(
          margin + T.MathUtils.clamp(x, 0, 1) * (1 - 2 * margin),
          0.27 + 0.24 * T.MathUtils.clamp(y, 0, 1) - 0.065 * q,
        );
  const mesh = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      color: 0xffca65,
      size: 0.24,
      blending: T.AdditiveBlending,
    }),
  );
  const coords = new Float32Array(300 * 3);
  mesh.geometry.setAttribute("position", new T.BufferAttribute(coords, 3));
  mesh.frustumCulled = false;
  scene.add(mesh);
  shots.push({
    mesh,
    k,
    start: now,
    pos,
    size: (12 + q * 7) * Math.min(1, camera.aspect * 1.3),
  });
  audio.launch(k);
  points = chargeMeter(points, last, k);
  last = k;
  $("meter").value = points;
  if (k === 7) {
    escape = now + 0.95;
    mode = "rescue";
    finish = now + 3.6;
    $("hud").hidden = true;
  } else if (points === full) {
    eclipse = now + 2;
    mode = "eclipse";
    $("hud").hidden = true;
    select(7);
    $("hint").textContent = "Korona unlocked · Launch to rescue the moon";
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
  Array.from($("bar").children).forEach((b, i) => {
    b.classList.toggle("on", i === k);
    b.setAttribute("aria-pressed", i === k);
    b.disabled = points === full ? i !== 7 : i === 7;
  });
}
names.forEach((n, k) => {
  let b = document.createElement("button");
  b.disabled = k === 7;
  b.textContent = n;
  b.onclick = () => select(k);
  $("bar").append(b);
});
select(0);
$("mute").onclick = () => audio.mute($("mute").classList.toggle("on"));
function mix() {
  audio.mix(+$("music").value / 100, +$("effects").value / 100);
}
$("music").oninput = $("effects").oninput = mix;
$("settings").onclick = () => {
  $("less").checked = reduced.checked;
  panel.showModal();
};
$("less").onchange = () => {
  reduced.checked = $("less").checked;
};
$("home").onclick = () => location.reload();
prefs.onchange = () => {
  quality = prefs.selectedIndex ? prefs.selectedIndex - 1 : initial;
  resize();
  since = now;
  frames = 0;
};
function toggle() {
  if (mode === "menu") return;
  document.body.classList.toggle("clean");
}
$("hide").hidden = true;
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
function start(watch) {
  $("hide").hidden = false;
  audio.unlock();
  mix();
  audio.fuse();
  began = now;
  mode = "intro";
  auto = watch;
  last = -1;
  $("menu").hidden = true;
  document.querySelector("footer").hidden = true;
  $("hud").hidden = true;
  next = now;
  shots.forEach((s) => remove(s.mesh));
  shots.length = 0;
}
$("start").onclick = () => start(false);
$("show").onclick = () => start(true);
onkeydown = (e) => {
  if (e.key.toLowerCase() === "h") toggle();
  if (+e.key && !panel.open && !auto) select(+e.key - 1);
};
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  if (mode !== "play" || auto) return;
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e.clientX);
  orbit = e.button === 2 || pointers.size > 1;
  held = orbit ? null : now;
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
  } else aim = [e.clientX / innerWidth, e.clientY / innerHeight];
};
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (held !== null && mode === "play" && now >= next)
    fire(...aim, Math.min(1, now - held));
  held = null;
  if (!pointers.size) orbit = false;
};
canvas.onpointercancel = () => {
  pointers.clear();
  held = null;
  orbit = false;
};
window.addEventListener("blur", canvas.onpointercancel);
document.addEventListener("visibilitychange", () => {
  prev = 0;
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
  const elapsed = now - began;
  if (mode !== "menu") audio.score();
  hero(mode === "intro" ? elapsed : -1, reduced.checked);
  if (mode === "intro" && elapsed >= 3) {
    mode = "reveal";
    burst(0, new T.Vector3(0, 6, 5), 4.8);
    shots.at(-1).slow = true;
  }
  if (mode === "reveal" && elapsed > 6.2) {
    mode = "play";
    $("hud").hidden = auto;
    next = now;
  }
  if (mode === "eclipse" && now >= eclipse + 3.1) {
    mode = "play";
    $("hud").hidden = auto;
    next = now + (auto ? 1.4 : 0);
  }
  if (
    mode === "rescue" &&
    now > escape + 0.22 &&
    now < escape + 1 &&
    !moon.visible
  )
    audio.crowd();
  let message = "";
  if (mode === "intro") message = "Hatinggabi · " + Math.ceil(3 - elapsed);
  if (mode === "reveal") message = "Make noise to save the moon";
  if (mode === "eclipse" && now > eclipse) message = "Bakunawa!";
  if (auto && mode === "play" && points === full)
    message = "Korona · Free the moon";
  if (message !== story.textContent) {
    story.hidden = !message;
    story.textContent = message;
  }
  const pull =
    reduced.checked && elapsed > 3
      ? 1
      : Math.min(1, Math.max(0, (elapsed - 3) / 2.65));
  const progress = pull * pull * (3 - 2 * pull);
  const fly = mode === "menu" && !reduced.checked;
  const narrow = T.MathUtils.smoothstep(1 - camera.aspect, 0, 0.5);
  const orbitAngle = fly
    ? (0.122 - narrow * 0.065) * Math.sin(now * 0.23 + 0.41)
    : yaw;
  const travel = mode === "menu" ? 1 : progress;
  camera.position.y =
    1.39 + (fly ? 1.15 + 0.82 * Math.cos(now * 0.25) : 0.86) * travel;
  camera.rotation.x = (fly ? 0.215 : 0.242) * travel;
  camera.rotation.y = orbitAngle;
  camera.position.x = 18 * Math.sin(orbitAngle) - narrow * travel * 1.3;
  camera.position.z =
    15.58 +
    travel * (4.42 + narrow * 10 + (fly ? 2.3 * Math.cos(now * 0.21) : 0)) +
    18 * (Math.cos(orbitAngle) - 1);
  camera.position.y += narrow * travel * 1.2;
  if (mode === "rescue" && now >= finish) {
    mode = "name";
    $("menu").style.visibility = "hidden";
    $("menu").hidden = false;
    $("actions").innerHTML =
      '<div id="ending">Todo dagundong, walang masasaktan.</div><button id="start">Play again</button>';
    $("start").onclick = () => location.reload();
    morph(reduced.checked, () => {
      yaw = 0;
      next = now;
      mode = "end";
      $("menu").style.visibility = "";
    });
  }
  if ((mode === "menu" || mode === "end") && now >= next) {
    if (!shots.length && !reduced.checked) {
      burst(-1, point(0.135, 0.234), Math.min(18, camera.aspect * 20));
      shots.at(-1).start -= 0.5;
    }
    const side = last === -2 ? -1 : 1;
    last = side === 1 ? -2 : -1;
    burst(
      last,
      point(0.5 + side * 0.36, 0.225 + R() * 0.105),
      Math.min(18, camera.aspect * 20),
    );
    next = now + (reduced.checked ? 4 : 1.05);
  }
  if (mode === "play" && auto && now >= next) {
    select(points === full ? 7 : Math.floor(points) % 7);
    fire(0.22 + 0.56 * R(), 0.55, 0.85);
  }
  $("target").hidden = held === null;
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
    const { mesh, k, start, pos, size } = shots[i],
      t = (now - start) * (shots[i].slow ? 0.46 : 1);
    if (t > (pos ? 0.91 : 3.7)) {
      remove(mesh);
      shots.splice(i, 1);
      if (pos) burst(k, pos, size);
    } else if (pos) {
      const buf = mesh.geometry.attributes.position;
      for (let j = 0; j < buf.count; j++) {
        const u = Math.max(0, (t - j * 0.00084) / 0.91),
          r = (0.23 * j) / buf.count;
        buf.setXYZ(
          j,
          pos.x * u + r * (R() - 0.5),
          1 + (pos.y - 1) * u + Math.sin(u * Math.PI) * 4,
          pos.z * u + r * (R() - 0.5),
        );
      }
      buf.needsUpdate = true;
    } else {
      mesh.material.uniforms.age.value = t;
      mesh.material.uniforms.px.value =
        renderer.getPixelRatio() * (innerWidth < 600 ? 0.7 : 1);
    }
  }
  const swallowed = eclipse < 0 ? -1 : now - eclipse,
    free = escape < 0 ? -1 : now - escape;
  const center =
    Math.min(1, Math.max(0, swallowed / 1.8)) *
    Math.max(0, 1 - Math.max(0, free - 1) * 0.55);
  const mx = 0.71 - 0.21 * center,
    my = 0.155 + 0.146 * center;
  moon.position.copy(point(mx, my, 183));
  moon.visible = swallowed < 2.32 || free > 0.22;
  const scale = Math.min(1, Math.max(0.02, (2.48 - swallowed) * 4), 1);
  moon.scale.setScalar(69 * (free > 0 ? Math.min(1, free * 3) : scale));
  dragon(swallowed, free, camera, point(mx, my, 108));
  smoke.update(now, reduced.checked);
  lightTown(shots, now, reduced.checked, quality);
  if (!reduced.checked) camera.rotation.z = kick * 0.006 * Math.sin(62 * now);
  else camera.rotation.z = 0;
  paint(now, quality, mode === "intro", kick, reduced.checked);
  requestAnimationFrame(frame);
}
$("loading").querySelector("progress").value = 80;
document.fonts
  .load("800 36px Cinzel")
  .then(() => document.fonts.ready)
  .finally(() => {
    $("loading").querySelector("progress").value = 100;
    requestAnimationFrame(() => {
      if ($("loading").querySelector("progress"))
        $("loading").style.display = "none";
    });
  });
requestAnimationFrame(frame);
