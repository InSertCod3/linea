## How to run
`node server.js`# 📐 DIY Wheel Alignment Dashboard

A browser-based wheel alignment tool that uses **smartphones as wheel-mounted sensors** to measure **camber and toe** in real time.  
Designed for garage use, track prep, and DIY alignment without expensive equipment.

---

## 🚗 What This Does

- Uses **two phones** mounted to left and right wheels
- Streams gyroscope data over **WebSockets**
- Displays live:
  - **Camber (°)**
  - **Toe (°)**
- Handles:
  - Sensor jitter
  - 0° / 360° wraparound
  - Real-time smoothing
- Provides **audio feedback** when toe is within spec

---

## 🧠 How It Works

1. Each phone runs a web page that:
   - Reads `DeviceOrientation` (alpha, beta, gamma)
   - Sends data via WebSocket
   - Identifies as `left` or `right`

2. The dashboard:
   - Receives sensor data
   - Smooths and unwraps angles
   - Calculates camber and toe
   - Visualizes wheel angle
   - Beeps when alignment is “green”

---

## 📱 Requirements

### Hardware
- 2 smartphones with:
  - Gyroscope
  - Modern browser (Safari / Chrome)
- Phone mounts (magnetic or clamp style)
- Flat, level surface

### Software
- Node.js (18+ recommended)
- Modern browser
- Local network (phones + dashboard on same LAN)

---

## 🛠️ Installation

```bash
git clone https://github.com/yourname/wheel-alignment-dashboard
cd wheel-alignment-dashboard
npm install
node server.js
