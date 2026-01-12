'use client';
import { useEffect, useState, useRef } from 'react';

const beep = typeof Audio !== 'undefined' ? new Audio('/beep.wav') : null;

export default function Dashboard() {
  const [left, setLeft] = useState({ alpha: 0, gamma: 0 });
  const [right, setRight] = useState({ alpha: 0, gamma: 0 });
  const [zero, setZero] = useState({ left: { alpha: 0, gamma: 0 }, right: { alpha: 0, gamma: 0 } });
  const [toeOffset, setToeOffset] = useState(0);
  const [baseline, setBaseline] = useState(null);
  const [logs, setLogs] = useState([]);
  const [showToeHelp, setShowToeHelp] = useState(false);

  // Refs for smoothing
  const leftAlphaRef = useRef(0);
  const rightAlphaRef = useRef(0);
  const toeRef = useRef(0);
  const smoothingFactor = 0.05; // smaller = smoother

  const log = (msg) => {
    console.log(msg);
    setLogs(prev => [msg, ...prev].slice(0, 50));
  };

  // WebSocket connection
  useEffect(() => {
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    const host = location.hostname;
    const ws = new WebSocket(`${protocol}://${host}/ws`);

    ws.onopen = () => log('Dashboard connected to WebSocket');
    ws.onclose = () => log('Dashboard disconnected');
    ws.onerror = (e) => log('WebSocket error: ' + JSON.stringify(e));

    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);

      // Smooth alpha with wraparound
      const diffAlpha = (a1, a2) => {
        let diff = a1 - a2;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        return diff;
      };

      if (d.id === 'left') {
        const delta = diffAlpha(d.alpha, leftAlphaRef.current);
        leftAlphaRef.current += delta * smoothingFactor;
        setLeft({ alpha: leftAlphaRef.current, gamma: d.gamma });
      }

      if (d.id === 'right') {
        const delta = diffAlpha(d.alpha, rightAlphaRef.current);
        rightAlphaRef.current += delta * smoothingFactor;
        setRight({ alpha: rightAlphaRef.current, gamma: d.gamma });
      }
    };
  }, []);

  // Compute camber
  const camberLeft = left.gamma - zero.left.gamma;
  const camberRight = right.gamma - zero.right.gamma;

  // Compute toe with wraparound
  const diffAlpha = (a1, a2) => {
    let diff = a1 - a2;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff;
  };
  const toeRaw = diffAlpha(right.alpha, zero.right.alpha) - diffAlpha(left.alpha, zero.left.alpha);
  let toe = toeRaw - toeOffset;

  // Smooth toe for display
  toeRef.current += (toe - toeRef.current) * 0.1;
  const smoothedToe = toeRef.current;

  // Beep if green
  const green = (v, min, max) => v >= min && v <= max;
  useEffect(() => {
    if (beep && green(smoothedToe, -0.1, 0.1)) beep.play();
  }, [smoothedToe]);

  return (
    <div style={{ textAlign: 'center', fontFamily: 'sans-serif' }}>
      <h1>Wheel Alignment Dashboard</h1>

      <div style={{ marginBottom: 20 }}>
        <button onClick={() => setZero({ left, right })}>🔘 Calibrate</button>
        <button onClick={() => setToeOffset(toeRaw)}>📐 Center Toe</button>
        <button onClick={() => setBaseline({ camberLeft, camberRight, toe: smoothedToe })}>📊 Save Baseline</button>
        <button onClick={() => setShowToeHelp(true)}>🧭 How to Adjust Toe</button>
        <button onClick={() => beep?.play()}>🔊 Enable Audio</button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: 120 }}>
        <Wheel label="LEFT" camber={camberLeft} toe={smoothedToe / 2} />
        <Wheel label="RIGHT" camber={camberRight} toe={-smoothedToe / 2} />
      </div>

      <h2 style={{ color: green(smoothedToe, -0.1, 0.1) ? 'green' : 'red' }}>
        Toe: {smoothedToe.toFixed(2)}°
      </h2>

      {baseline && (
        <div>
          <h3>Before vs After</h3>
          <p>L Camber {baseline.camberLeft.toFixed(1)} → {camberLeft.toFixed(1)}</p>
          <p>R Camber {baseline.camberRight.toFixed(1)} → {camberRight.toFixed(1)}</p>
          <p>Toe {baseline.toe.toFixed(2)} → {smoothedToe.toFixed(2)}</p>
        </div>
      )}

      <DebugConsole logs={logs} />

      {showToeHelp && <ToeHelpModal onClose={() => setShowToeHelp(false)} />}
    </div>
  );
}

function Wheel({ label, camber, toe }) {
  return (
    <div>
      <div style={{
        width: 140, height: 140, borderRadius: '50%',
        background: '#4CAF50',
        transform: `rotate(${toe}deg) skewX(${camber}deg)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontWeight: 'bold'
      }}>{label}</div>
      <p>Camber {camber.toFixed(1)}°</p>
    </div>
  );
}

function DebugConsole({ logs }) {
  return (
    <div style={{
      marginTop: 30,
      textAlign: 'left',
      maxHeight: 200,
      overflowY: 'auto',
      background: '#111',
      color: '#0f0',
      padding: 10,
      fontFamily: 'monospace',
      borderRadius: 8
    }}>
      <h3>Debug Console</h3>
      {logs.map((l, i) => <div key={i}>{l}</div>)}
    </div>
  );
}

function ToeHelpModal({ onClose }) {
  return (
    <div style={overlay}>
      <div style={modal}>
        <h2>How to Adjust Toe</h2>
        <ol>
          <li>Calibrate wheels straight</li>
          <li>Center toe</li>
          <li>Loosen tie rods</li>
          <li>Adjust slowly</li>
          <li>Stop when green</li>
        </ol>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

const overlay = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' };
const modal = { background: '#fff', padding: 20, borderRadius: 12, maxWidth: 500 };
