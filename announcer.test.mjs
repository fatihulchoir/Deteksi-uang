import test from "node:test";
import assert from "node:assert/strict";
import { Announcer, BG, DETECTING_TEXT, HINT_TEXT } from "./announcer.js";

const feed = (a, seq, t0 = 0, dt = 0.3) => seq.map(([l, c], i) => a.update(l, c, t0 + i * dt));
const fresh = () => { const a = new Announcer(); a.reset(0); return a; };
const rep = (x, n) => Array(n).fill(x);
const count = (xs, s) => xs.filter((x) => x === s).length;
const TEN = "Sepuluh ribu rupiah", HINT = HINT_TEXT, DET = DETECTING_TEXT;

test("bicara setelah 3 frame stabil", () =>
  assert.deepEqual(feed(fresh(), rep(["10000", .9], 3)), [DET, null, TEN]));
test("tidak diulang dalam cooldown", () => assert.equal(count(feed(fresh(), rep(["10000", .9], 10)), TEN), 1));
test("diulang setelah cooldown", () => assert.equal(count(feed(fresh(), rep(["10000", .9], 25)), TEN), 2));
test("diucapkan lagi setelah uang dicabut", () =>
  assert.equal(count(feed(fresh(), [...rep(["10000", .9], 3), [BG, .95], ...rep(["10000", .9], 3)]), TEN), 2));
test("frame ragu mereset hitungan", () =>
  assert.deepEqual(feed(fresh(), [["5000", .9], ["5000", .9], ["5000", .8], ["5000", .9], ["5000", .9]]), [DET, null, null, null, null]));
test("label berganti-ganti tidak menyebut nominal", () => {
  const out = feed(fresh(), rep(null, 5).flatMap(() => [["5000", .9], ["2000", .9]]));
  assert.deepEqual(out.filter(Boolean), [DET]);
});
test("kalimat mengenali hanya sekali per uang", () => {
  const out = feed(fresh(), [...rep(["5000", .6], 4), [BG, .9], ...rep(["5000", .6], 2)]);
  assert.equal(count(out, DET), 2);
});
test("tidak bilang mengenali jika keyakinan sangat rendah", () =>
  assert.equal(count(feed(fresh(), rep(["5000", .3], 5)), DET), 0));
test("tidak bilang mengenali lagi setelah nominal disebut", () => {
  const out = feed(fresh(), rep(["10000", .9], 6));
  assert.equal(count(out, DET), 1);
});
test("petunjuk setelah 8 detik", () => {
  const a = fresh();
  assert.equal(a.update(BG, .99, 7.9), null);
  assert.equal(a.update(BG, .99, 8.0), HINT);
});
test("petunjuk maksimal tiap 8 detik", () => assert.equal(count(feed(fresh(), rep([BG, .99], 60)), HINT), 2));
test("pengumuman mereset timer petunjuk", () => {
  const a = fresh();
  feed(a, rep(["1000", .9], 3), 6.0);
  assert.equal(a.update(BG, .99, 10.0), null);
});
