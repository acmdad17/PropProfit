# PropProfit — Setup Guide

## What you need
- MacBook with Node.js (you already have v24 ✓)
- iPhone with **Expo Go** installed (App Store, free)
- Both devices on the same WiFi network

---

## Step 1 — Install Expo Go on your iPhone
Open the App Store, search **"Expo Go"**, install it.

---

## Step 2 — Set up the backend (Terminal window 1)

Open Terminal on your Mac and run these commands one at a time:

```bash
cd ~/Desktop/PropProfit/backend
npm install
node server.js
```

You should see:
```
🏠 PropProfit backend running on http://localhost:3001
```

Test it by opening this in your browser:
http://localhost:3001/zip/72653

---

## Step 3 — Find your Mac's local IP address

In a new Terminal tab, run:
```bash
ipconfig getifaddr en0
```

You'll get something like `192.168.1.42` — copy that number.

---

## Step 4 — Update the app with your IP

Open `App.js` and find line 10:
```js
const API_URL = 'http://localhost:3001';
```

Change it to your IP:
```js
const API_URL = 'http://192.168.1.42:3001';
```
(use YOUR actual IP from Step 3)

---

## Step 5 — Start the app (Terminal window 2)

```bash
cd ~/Desktop/PropProfit
npm install
npx expo start
```

A QR code will appear in the terminal.

---

## Step 6 — Open on iPhone

Open the **Camera app** on your iPhone, point it at the QR code.
Tap the notification that appears → PropProfit opens in Expo Go.

---

## Using the app

1. Enter a ZIP code and tap **Import Data**
2. Rates, tax, rent, insurance auto-fill for that state
3. Enter a purchase price and adjust any fields
4. Tap **Analyze Investment** to see full ROI analysis

---

## Data sources
| Field | Source |
|-------|--------|
| Mortgage rate | Freddie Mac PMMS |
| Property tax | Tax Foundation 2024 state effective rates |
| Median rent | HUD Fair Market Rents 2024 |
| Vacancy | Census ACS estimates |
| Insurance | Steadily 2024 state averages |

---

## Troubleshooting
- **"Could not fetch data"** — Make sure backend is running (Step 2) and IP is correct (Step 4)
- **QR code doesn't work** — Make sure iPhone and Mac are on the same WiFi
- **App won't load** — Try shaking your phone in Expo Go and tapping "Reload"
