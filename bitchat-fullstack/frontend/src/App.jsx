import { useBitChat } from './hooks/useBitChat.js';
import DeviceList from './components/DeviceList.jsx';
import ChatWindow from './components/ChatWindow.jsx';

/**
 * Main App Component
 */
function App() {
  const {
    isConnected,
    isScanning,
    devices,
    connectedDevice,
    messages,
    deviceInfo,
    error,
    startScan,
    stopScan,
    connectToDevice,
    disconnectFromDevice,
    sendMessage,
    clearError
  } = useBitChat();

  return (
    <div className="app">
      <header className="header">
        <h1>🔐 BitChat</h1>
        <div className="status-indicator">
          <span 
            className={`status-dot ${isConnected ? 'connected' : ''} ${isScanning ? 'scanning' : ''}`}
          />
          <span>{isConnected ? 'Connected to Server' : 'Disconnected'}</span>
          {deviceInfo && (
            <span style={{ marginLeft: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              ID: {deviceInfo.deviceId?.slice(0, 8)}...
            </span>
          )}
        </div>
      </header>

      <main className="main-content">
        <aside>
          <DeviceList
            devices={devices}
            isScanning={isScanning}
            connectedDevice={connectedDevice}
            onScan={startScan}
            onStopScan={stopScan}
            onConnect={connectToDevice}
            onDisconnect={disconnectFromDevice}
          />
          
          {error && (
            <div className="card" style={{ marginTop: '1rem' }}>
              <div className="card-header" style={{ color: 'var(--error-color)' }}>
                Error
              </div>
              <div className="card-body">
                <p>{error}</p>
                <button className="btn btn-secondary" onClick={clearError} style={{ marginTop: '0.5rem' }}>
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </aside>

        <section>
          <ChatWindow
            connectedDevice={connectedDevice}
            messages={messages}
            onSendMessage={sendMessage}
          />
        </section>
      </main>
    </div>
  );
}

export default App;
