import { useState, useEffect, useCallback } from 'react';
import websocketService from '../services/websocket';
import apiService from '../services/api';

/**
 * Custom hook for managing BitChat state and operations
 */
export function useBitChat() {
  const [isConnected, setIsConnected] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState([]);
  const [connectedDevice, setConnectedDevice] = useState(null);
  const [messages, setMessages] = useState([]);
  const [deviceInfo, setDeviceInfo] = useState(null);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);

  // Initialize WebSocket connection
  useEffect(() => {
    const initializeConnection = async () => {
      try {
        await websocketService.connect();
        setIsConnected(true);
        
        // Fetch initial data
        const [deviceData, statusData] = await Promise.all([
          apiService.getDeviceInfo().catch(() => null),
          apiService.getStatus().catch(() => null)
        ]);

        if (deviceData?.success) {
          setDeviceInfo(deviceData.info);
        }
        if (statusData?.success) {
          setStatus(statusData.status);
        }
      } catch (err) {
        setError('Failed to connect to server');
        console.error('[Hook] Connection error:', err);
      }
    };

    initializeConnection();

    return () => {
      websocketService.disconnect();
    };
  }, []);

  // Set up event listeners
  useEffect(() => {
    const handleDeviceFound = (device) => {
      setDevices(prev => {
        const exists = prev.find(d => d.id === device.id);
        if (!exists) {
          return [...prev, device];
        }
        return prev.map(d => d.id === device.id ? { ...d, rssi: device.rssi } : d);
      });
    };

    const handleScanning = ({ isScanning }) => {
      setIsScanning(isScanning);
    };

    const handleMessage = (message) => {
      setMessages(prev => [...prev, message]);
    };

    const handlePeerConnected = ({ deviceId }) => {
      setConnectedDevice({ id: deviceId });
    };

    const handlePeerDisconnected = ({ deviceId }) => {
      if (connectedDevice?.id === deviceId) {
        setConnectedDevice(null);
      }
    };

    const handleError = (errorData) => {
      setError(errorData.message || 'An error occurred');
    };

    websocketService.on('deviceFound', handleDeviceFound);
    websocketService.on('scanning', handleScanning);
    websocketService.on('message', handleMessage);
    websocketService.on('peerConnected', handlePeerConnected);
    websocketService.on('peerDisconnected', handlePeerDisconnected);
    websocketService.on('error', handleError);

    return () => {
      websocketService.off('deviceFound', handleDeviceFound);
      websocketService.off('scanning', handleScanning);
      websocketService.off('message', handleMessage);
      websocketService.off('peerConnected', handlePeerConnected);
      websocketService.off('peerDisconnected', handlePeerDisconnected);
      websocketService.off('error', handleError);
    };
  }, [connectedDevice]);

  // Actions
  const startScan = useCallback(async () => {
    try {
      setError(null);
      setDevices([]);
      await apiService.startScan();
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const stopScan = useCallback(async () => {
    try {
      await apiService.stopScan();
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const connectToDevice = useCallback(async (deviceId) => {
    try {
      setError(null);
      await apiService.connectDevice(deviceId);
      setConnectedDevice({ id: deviceId });
      
      // Load messages for this device
      const messagesData = await apiService.getMessages(deviceId);
      if (messagesData?.success) {
        setMessages(messagesData.messages);
      }
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const disconnectFromDevice = useCallback(async (deviceId) => {
    try {
      await apiService.disconnectDevice(deviceId);
      setConnectedDevice(null);
      setMessages([]);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const sendMessage = useCallback(async (content) => {
    if (!connectedDevice || !content.trim()) return;

    try {
      setError(null);
      const tempMessage = {
        id: Date.now().toString(),
        sender: deviceInfo?.deviceId || 'me',
        content,
        timestamp: Date.now(),
        isSent: true
      };
      
      // Optimistically add message to UI
      setMessages(prev => [...prev, tempMessage]);
      
      await apiService.sendMessage(connectedDevice.id, content);
    } catch (err) {
      setError(err.message);
    }
  }, [connectedDevice, deviceInfo]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // State
    isConnected,
    isScanning,
    devices,
    connectedDevice,
    messages,
    deviceInfo,
    status,
    error,
    
    // Actions
    startScan,
    stopScan,
    connectToDevice,
    disconnectFromDevice,
    sendMessage,
    clearError
  };
}

export default useBitChat;
