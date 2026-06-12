import { useState } from 'react';

/**
 * DeviceList Component
 * Displays discovered Bluetooth devices and allows connection
 */
function DeviceList({ devices, isScanning, connectedDevice, onScan, onStopScan, onConnect, onDisconnect }) {
  return (
    <div className="card">
      <div className="card-header">
        <span>Nearby Devices</span>
        <button 
          className={`btn ${isScanning ? 'btn-secondary' : 'btn-primary'}`}
          onClick={isScanning ? onStopScan : onScan}
          disabled={!onScan && !onStopScan}
        >
          {isScanning ? 'Stop Scan' : 'Scan'}
        </button>
      </div>
      
      <div className="card-body" style={{ padding: 0 }}>
        {devices.length === 0 ? (
          <div className="empty-state" style={{ padding: '2rem', minHeight: '200px' }}>
            <div className="empty-state-icon">📡</div>
            <p>{isScanning ? 'Scanning for devices...' : 'No devices found'}</p>
            {!isScanning && <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>Click "Scan" to discover nearby devices</p>}
          </div>
        ) : (
          <ul className="device-list">
            {devices.map(device => (
              <li 
                key={device.id} 
                className="device-item"
                onClick={() => connectedDevice?.id !== device.id && onConnect?.(device.id)}
                style={{ 
                  opacity: connectedDevice?.id === device.id ? 0.6 : 1,
                  cursor: connectedDevice?.id === device.id ? 'default' : 'pointer'
                }}
              >
                <div className="device-info">
                  <div className="device-name">{device.name || 'Unknown Device'}</div>
                  <div className="device-meta">ID: {device.id.slice(0, 8)}...</div>
                </div>
                <div className="rssi-badge">
                  {device.rssi ? `${device.rssi} dBm` : '--'}
                </div>
                {connectedDevice?.id === device.id && (
                  <button 
                    className="btn btn-secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDisconnect?.(device.id);
                    }}
                    style={{ marginLeft: '0.5rem' }}
                  >
                    Disconnect
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default DeviceList;
