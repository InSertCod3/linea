'use client';
import { useState, useEffect, useRef } from 'react';

export default function Phone() {
  const [connected, setConnected] = useState(false);
  const [wheelId, setWheelId] = useState(null);
  const [gyro, setGyro] = useState({ alpha: 0, beta: 0, gamma: 0 });
  const [logs, setLogs] = useState([]);

  const wsRef = useRef(null);
  const wakeLockRef = useRef(null);

  // Helper to append logs
  const log = (msg) => {
    console.log(msg);
    setLogs(prev => [msg, ...prev].slice(0, 50)); // keep last 50 messages
  };

  // Acquire wake lock
  const requestWakeLock = async () => {
    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        log('🔒 Wake lock acquired');
        wakeLockRef.current.addEventListener('release', () => log('🔓 Wake lock released'));
      } catch (err) {
        log('⚠️ Wake lock failed: ' + err);
      }
    } else {
      log('⚠️ Wake Lock API not supported');
    }
  };

  const start = async (id) => {
    setWheelId(id);
    log(`Starting connection for wheel: ${id}`);

    // request permission on iOS
    if (typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const response = await DeviceOrientationEvent.requestPermission();
        if (response !== 'granted') {
          log('❌ Motion permission denied');
          alert('Motion permission denied!');
          return;
        }
      } catch (err) {
        log('⚠️ Motion permission error: ' + err);
        return;
      }
    }

    // WebSocket connection
    const protocol = location.protocol === 'https:' ? 'wss' : 'ws';
    const host = location.hostname;
    const ws = new WebSocket(`${protocol}://${host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      log('✅ WebSocket connected');
      ws.send(JSON.stringify({ type: 'register', id }));
      setConnected(true);
    };
    ws.onclose = () => log('❌ WebSocket disconnected');
    ws.onerror = (e) => log('⚠️ WebSocket error: ' + JSON.stringify(e));

    window.addEventListener('deviceorientation', (e) => {
      const data = { alpha: e.alpha, beta: e.beta, gamma: e.gamma };
      setGyro(data);

      log(`α:${e.alpha.toFixed(2)} β:${e.beta.toFixed(2)} γ:${e.gamma.toFixed(2)}`);

      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'sensor', id, ...data }));
      }
    });

    // request wake lock
    await requestWakeLock();
  };

  // Re-acquire wake lock if visibility changes (some browsers release it)
  useEffect(() => {
    const handleVisibility = async () => {
      if (document.visibilityState === 'visible' && wheelId) {
        await requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [wheelId]);

  return (
    <div style={{ textAlign: 'center', marginTop: 50 }}>
      {!connected && <div style={{ color: 'red', fontWeight: 'bold', marginBottom: 20 }}>⚠️ Not connected</div>}

      {!wheelId && (
        <>
          <h1>Select Wheel</h1>
          <button onClick={() => start('left')} style={buttonStyle}>Left Wheel</button>
          <button onClick={() => start('right')} style={buttonStyle}>Right Wheel</button>
        </>
      )}

      {wheelId && (
        <div>
          <h2>📡 Sending data for <b>{wheelId}</b> wheel</h2>
          <p>Alpha (yaw): {gyro.alpha.toFixed(2)}°</p>
          <p>Beta (pitch): {gyro.beta.toFixed(2)}°</p>
          <p>Gamma (roll): {gyro.gamma.toFixed(2)}°</p>
        </div>
      )}

      <DebugConsole logs={logs} />
    </div>
  );
}

// Debug console component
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
      {logs.length === 0 && <div>No logs yet...</div>}
      {logs.map((l, i) => <div key={i}>{l}</div>)}
    </div>
  );
}

// Button styles
const buttonStyle = {
  margin: '10px',
  padding: '15px 30px',
  fontSize: '18px',
  borderRadius: '8px',
  cursor: 'pointer'
};
