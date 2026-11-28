export const BG = "bukan_uang";
export const CLASSES = ["1000", "2000", "5000", "10000", "20000", "50000", "100000", BG];
export const SPEECH = {
  "1000": "Seribu rupiah",
  "2000": "Dua ribu rupiah",
  "5000": "Lima ribu rupiah",
  "10000": "Sepuluh ribu rupiah",
  "20000": "Dua puluh ribu rupiah",
  "50000": "Lima puluh ribu rupiah",
  "100000": "Seratus ribu rupiah",
};
export const START_TEXT = "Silakan pegang uang kertas di depan kamera. Pastikan pencahayaan cukup dan uang tidak terlipat. Sistem akan segera mendeteksi nominal uang Anda.";
export const HINT_TEXT = "Uang belum terdeteksi. Silakan arahkan uang kertas ke depan kamera hingga seluruh bagian uang terlihat.";
export const DETECTING_TEXT = "Kami sedang mengenali nominal uang Anda.";

export class Announcer {
  constructor({ threshold = 0.85, detectFloor = 0.5, stableFrames = 3, cooldownS = 5, hintAfterS = 8 } = {}) {
    Object.assign(this, { threshold, detectFloor, stableFrames, cooldownS, hintAfterS });
    this.reset(null);
  }

  reset(now) {
    this.streakLabel = null;
    this.streak = 0;
    this.lastLabel = null;
    this.lastLabelTime = null;
    this.lastUtterTime = now;
    this.detectingSaid = false;
  }

  _say(text, now) {
    this.lastUtterTime = now;
    return text;
  }

  update(label, conf, now) {
    if (this.lastUtterTime === null) this.lastUtterTime = now;

    if (label === BG) {
      this.streakLabel = null; this.streak = 0; this.lastLabel = null; this.detectingSaid = false;
    } else if (conf >= this.threshold) {
      if (label === this.streakLabel) this.streak += 1;
      else { this.streakLabel = label; this.streak = 1; }
    } else {
      this.streakLabel = null; this.streak = 0;
    }

    if (this.streak >= this.stableFrames) {
      const fresh = label !== this.lastLabel;
      if (fresh || now - this.lastLabelTime >= this.cooldownS) {
        this.lastLabel = label; this.lastLabelTime = now;
        return this._say(SPEECH[label], now);
      }
    }
    if (label !== BG && conf >= this.detectFloor && !this.detectingSaid && this.lastLabel === null) {
      this.detectingSaid = true;
      return this._say(DETECTING_TEXT, now);
    }
    if (now - this.lastUtterTime >= this.hintAfterS) return this._say(HINT_TEXT, now);
    return null;
  }
}
