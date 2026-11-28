# Deteksi Uang untuk Tunanetra: web

Web statis: deteksi uang kertas rupiah lewat kamera HP dengan suara bahasa Indonesia.
Model MobileNetV2 berjalan langsung di browser (TensorFlow.js), tanpa server.

## Isi folder
```
index.html, style.css, app.js, announcer.js   ← kode web
model/                                         ← isi dari hasil konversi (model.json + *.bin)
```

## Menjalankan
- Di komputer: `python -m http.server 8000` di folder ini, lalu buka http://localhost:8000
- Online: seret folder ini ke https://app.netlify.com/drop, atau push ke GitHub lalu import di Vercel.
  Harus HTTPS agar kamera HP bisa dibuka.

## Tes logika suara
`node --test announcer.test.mjs`

## Kredit
Dibuat oleh Fatihul Choir.
Dataset pelatihan: Roboflow Universe (CC BY 4.0) dan repo weniariska/rupiah-currency-image-recognition-system.
