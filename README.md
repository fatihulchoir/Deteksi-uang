# Rupiah Banknote Detection for the Visually Impaired

A web app that helps visually impaired people identify Indonesian rupiah banknotes. Point the phone camera at a banknote and the app announces its denomination out loud in Indonesian.

## Features
- Live banknote detection from the phone camera, with a front/back camera switch
- Spoken denomination in Indonesian, with voice guidance
- Recognizes 7 banknote denominations, from Rp1,000 to Rp100,000
- Can also recognize banknotes from uploaded photos
- The model runs entirely in the browser, no server needed

## Tech Stack
HTML, CSS, JavaScript, TensorFlow.js, Web Speech API, TensorFlow / Keras (MobileNetV2), Google Colab

## How to Run
1. Download or clone this repository
2. Start a local server in the project folder: `python -m http.server 8000`
3. Open http://localhost:8000 in your browser, tap **Mulai** (Start), and allow camera access


## Credits
Designed & developed by Fatihul Choir. Training data from [Roboflow Universe](https://universe.roboflow.com) (CC BY 4.0)
