import { Announcer, BG, CLASSES, HINT_TEXT, SPEECH, START_TEXT } from "./announcer.js";
import { centerBoxes, guideBox, pickBest } from "./vision.js";

const tf = window.tf;
const $ = (id) => document.getElementById(id);
const SIZE = 224;
const FRAME_MS = 300;

let modelPromise = null;
function loadModel() {
  if (!modelPromise) {
    modelPromise = tf.loadGraphModel("model/model.json").then((m) => {
      tf.tidy(() => m.predict(tf.zeros([1, SIZE, SIZE, 3])));
      return m;
    });
  }
  return modelPromise;
}

const DEBUG = location.hash === "#debug";

function predict(model, source, boxes) {
  const probs = tf.tidy(() => {
    const img = tf.browser.fromPixels(source).toFloat().expandDims(0);
    const crops = tf.image.cropAndResize(img, boxes, new Array(boxes.length).fill(0), [SIZE, SIZE]);
    return model.predict(crops).arraySync();
  });
  const results = probs.map((p) => {
    const order = p.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);
    return { label: CLASSES[order[0][1]], conf: order[0][0], top: order.slice(0, 3).map(([v, i]) => `${CLASSES[i]} ${Math.round(v * 100)}%`) };
  });
  const best = pickBest(results, BG);
  if (DEBUG) console.log(results.map((r) => r.top.join(", ")).join(" | "));
  return best;
}

function liveBoxes() {
  const w = video.clientWidth, h = video.clientHeight;
  return [guideBox(w, h, video.videoWidth, video.videoHeight), guideBox(w, h, video.videoWidth, video.videoHeight, 0.08)];
}

let idVoice = null;
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  idVoice = voices.find((v) => v.lang.toLowerCase().startsWith("id")) || null;
  $("voice-status").textContent = idVoice
    ? `Suara: ${idVoice.name}`
    : voices.length
      ? "Browser ini tidak punya suara bahasa Indonesia. Coba Chrome di Android, atau pasang suara Indonesia di pengaturan Text-to-Speech HP."
      : "Memeriksa suara bahasa Indonesia…";
}
speechSynthesis.onvoiceschanged = pickVoice;
pickVoice();

let lastSpoken = null;
function speak(text, queue = false) {
  if (!queue || lastSpoken === HINT_TEXT) speechSynthesis.cancel();
  lastSpoken = text;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "id-ID";
  u.rate = 0.95;
  if (idVoice) u.voice = idVoice;
  speechSynthesis.speak(u);
}
$("test-voice").onclick = () => speak("Sepuluh ribu rupiah");

function show(el, label, conf, idleText, idleSub) {
  const found = label && label !== BG && conf >= 0.85;
  el.className = "hasil " + (found ? "found" : "idle");
  el.querySelector(".nominal").textContent = found ? SPEECH[label] : idleText;
  el.querySelector(".sub").textContent = found ? `Keyakinan ${Math.round(conf * 100)}%` : idleSub;
}

const video = $("video");
const startBtn = $("start");
const liveResult = $("live-result");
const switchBtn = $("switch-cam");
const announcer = new Announcer();
let stream = null, timer = null, busy = false;
let facing = "environment";
const CAM_NAME = { environment: "kamera belakang", user: "kamera depan" };

async function openCamera(mode) {
  try {
    return await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: mode } }, audio: false });
  } catch (err) {
    if (err.name !== "OverconstrainedError" && err.name !== "NotFoundError") throw err;
    return navigator.mediaDevices.getUserMedia({ video: true, audio: false });
  }
}

async function attach(s) {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = s;
  const actual = s.getVideoTracks()[0]?.getSettings().facingMode;
  if (actual === "user" || actual === "environment") facing = actual;
  video.classList.toggle("mirror", facing === "user");
  video.srcObject = stream;
  await video.play();
  const cams = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput");
  switchBtn.hidden = cams.length < 2;
  switchBtn.textContent = facing === "user" ? "Ganti ke kamera belakang" : "Ganti ke kamera depan";
}

async function switchCamera() {
  const want = facing === "user" ? "environment" : "user";
  switchBtn.disabled = true;
  try {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    await attach(await openCamera(want));
    speak(facing === want ? CAM_NAME[facing] : "Kamera lain tidak tersedia");
    announcer.reset(performance.now() / 1000);
  } catch (err) {
    console.error(err);
    speak("Gagal mengganti kamera");
    try { await attach(await openCamera(facing)); } catch (e) { stop(); }
  } finally {
    switchBtn.disabled = false;
  }
}
switchBtn.onclick = switchCamera;

async function start() {
  speak(START_TEXT);
  startBtn.disabled = true;
  startBtn.textContent = "Menyiapkan…";
  try {
    const [s, model] = await Promise.all([openCamera(facing), loadModel()]);
    await attach(s);
    announcer.reset(performance.now() / 1000);
    timer = setInterval(() => step(model), FRAME_MS);
    startBtn.textContent = "Berhenti";
    startBtn.classList.add("running");
  } catch (err) {
    console.error(err);
    stop();
    const msg = err.name === "NotAllowedError"
      ? "Izin kamera ditolak. Izinkan kamera di pengaturan browser."
      : "Kamera atau model gagal dimuat.";
    show(liveResult, null, 0, "Tidak bisa mulai", msg);
    speak(msg);
  } finally {
    startBtn.disabled = false;
  }
}

function step(model) {
  if (busy || video.readyState < 2) return;
  busy = true;
  try {
    const best = predict(model, video, liveBoxes());
    const { label, conf } = best;
    show(liveResult, label, conf, "Belum ada uang", DEBUG ? best.top.join(" · ") : "Arahkan uang ke kamera");
    const said = announcer.update(label, conf, performance.now() / 1000);
    if (said) speak(said, true);
  } finally {
    busy = false;
  }
}

function stop() {
  clearInterval(timer);
  timer = null;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  switchBtn.hidden = true;
  startBtn.textContent = "Mulai";
  startBtn.classList.remove("running");
}

startBtn.onclick = () => (stream ? (stop(), speak("Berhenti")) : start());
document.addEventListener("visibilitychange", () => { if (document.hidden && stream) stop(); });

const preview = $("preview");
const uploadResult = $("upload-result");
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  show(uploadResult, null, 0, "Mengenali…", "Tunggu sebentar");
  await preview.decode();
  const best = predict(await loadModel(), preview, centerBoxes([1, 0.85, 0.7, 0.55]));
  const { label, conf } = best;
  show(uploadResult, label, conf, "Tidak yakin", DEBUG ? best.top.join(" · ") : "Uang tidak terlihat jelas. Coba foto lain.");
  speak(label !== BG && conf >= 0.85 ? SPEECH[label] : "Tidak yakin. Coba foto lain.");
};

const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute("aria-selected", on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute("aria-controls")).hidden = !on;
  });
  if (tab.id !== "tab-live" && stream) stop();
}
tabs.forEach((t, i) => {
  t.onclick = () => selectTab(t);
  t.onkeydown = (e) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; selectTab(n); n.focus(); }
  };
});
selectTab(tabs[0]);
