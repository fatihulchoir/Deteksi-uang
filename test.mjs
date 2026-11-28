import test from "node:test";
import assert from "node:assert/strict";
import { centerBoxes, guideBox, pickBest } from "./vision.js";

const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-6, `${a} vs ${b}`));

test("tampilan dan video sama ukuran: kotak = posisi panduan", () =>
  near(guideBox(400, 300, 400, 300), [0.22, 0.12, 0.78, 0.88]));

test("video lebih lebar dari tampilan (sisi kiri-kanan terpotong)", () => {
  const [y1, x1, y2, x2] = guideBox(300, 300, 400, 300);
  near([y1, y2], [0.22, 0.78]);
  assert.ok(x1 > 0.12 && x2 < 0.88);
  assert.ok(Math.abs(x1 - (1 - x2)) < 1e-9);
});

test("video potret di bingkai 4:3", () => {
  const [y1, x1, y2, x2] = guideBox(400, 300, 720, 1280);
  near([x1, x2], [0.12, 0.88]);
  assert.ok(y1 > 0.22 && y2 < 0.78);
});

test("padding memperbesar kotak tapi tetap di dalam 0..1", () => {
  const b = guideBox(400, 300, 400, 300, 0.5);
  b.forEach((v) => assert.ok(v >= 0 && v <= 1));
  near(b, [0, 0, 1, 1]);
});

test("potongan tengah", () => near(centerBoxes([1, 0.6]).flat(), [0, 0, 1, 1, 0.2, 0.2, 0.8, 0.8]));

test("pilih uang dengan keyakinan tertinggi, abaikan bukan_uang", () =>
  assert.deepEqual(pickBest([{ label: "bukan_uang", conf: 0.99 }, { label: "10000", conf: 0.7 }, { label: "5000", conf: 0.9 }], "bukan_uang"),
    { label: "5000", conf: 0.9 }));

test("semua bukan_uang: kembalikan bukan_uang", () =>
  assert.equal(pickBest([{ label: "bukan_uang", conf: 0.6 }, { label: "bukan_uang", conf: 0.9 }], "bukan_uang").conf, 0.9));
