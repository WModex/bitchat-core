import { WebSocketServer } from 'ws';

/**
 * WebSocket Server for real-time BitChat communication
 */
class WebSocketService {
  constructor(server, bitchatService, bleTransport) {
    this.wss = new WebSocketServer({ server });
    this.bitchatService = bitchatService;
    this.bleTransport = bleTransport;
    this.clients = new Set();
    
    this.setupWebSocketServer();
    this.setupEventForwarding();
  }

  setupWebSocketServer() {
    this.wss.on('connection', (ws) => {
      console.log('[WS] Client connected');
      this.clients.add(ws);

      // Send initial state
      this.sendInitialState(ws);

      ws.on('message', (message) => {
        this.handleMessage(ws, message);
      });

      ws.on('close', () => {
        console.log('[WS] Client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('[WS] Client error:', error);
        this.clients.delete(ws);
      });
    });
  }

  setupEventForwarding() {
    // Forward BLE events to WebSocket clients
    this.bleTransport.on('deviceFound', (device) => {
      this.broadcast({
        type: 'deviceFound',
        data: device
      });
    });

    this.bleTransport.on('connected', (deviceId) => {
      this.broadcast({
        type: 'connected',
        data: { deviceId }
      });
    });

    this.bleTransport.on('disconnected', (deviceId) => {
      this.broadcast({
        type: 'disconnected',
        data: { deviceId }
      });
    });

    this.bleTransport.on('scanning', (isScanning) => {
      this.broadcast({
        type: 'scanning',
        data: { isScanning }
      });
    });

    // Forward BitChat events
    this.bitchatService.on('message', (message) => {
      this.broadcast({
        type: 'message',
        data: message
      });
    });

    this.bitchatService.on('peerDiscovered', (peer) => {
      this.broadcast({
        type: 'peerDiscovered',
        data: peer
      });
    });

    this.bitchatService.on('peerConnected', (deviceId) => {
      this.broadcast({
        type: 'peerConnected',
        data: { deviceId }
      });
    });

    this.bitchatService.on('peerDisconnected', (deviceId) => {
      this.broadcast({
        type: 'peerDisconnected',
        data: { deviceId }
      });
    });
  }

  sendInitialState(ws) {
    try {
      const status = this.bleTransport.getConnectionStatus();
      const deviceInfo = {
        deviceId: this.bitchatService.getDeviceId(),
        publicKey: this.bitchatService.getPublicKey()
      };

      ws.send(JSON.stringify({
        type: 'init',
        data: {
          status,
          deviceInfo
        }
      }));
    } catch (error) {
      console.error('[WS] Error sending initial state:', error);
    }
  }

  handleMessage(ws, message) {
    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'sendMessage':
          this.handleSendMessage(ws, data.payload);
          break;
        case 'connectDevice':
          this.handleConnectDevice(ws, data.payload);
          break;
        case 'disconnectDevice':
          this.handleDisconnectDevice(ws, data.payload);
          break;
        case 'startScan':
          this.bleTransport.startScanning();
          break;
        case 'stopScan':
          this.bleTransport.stopScanning();
          break;
        default:
          console.warn('[WS] Unknown message type:', data.type);
      }
    } catch (error) {
      console.error('[WS] Error handling message:', error);
      ws.send(JSON.stringify({
        type: 'error',
        data: { message: error.message }
      }));
    }
  }

  async handleSendMessage(ws, payload) {
    const { deviceId, content } = payload;
    
    try {
      const message = await this.bitchatService.sendMessage(deviceId, content);
      ws.send(JSON.stringify({
        type: 'messageSent',
        data: { message }
      }));
    } catch (error) {
      ws.send(JSON.stringify({
        type: 'error',
        data: { 
          message: error.message,
          action: 'sendMessage'
        }
      }));
    }
  }

  async handleConnectDevice(ws, payload) {
    const { deviceId } = payload;
    
    try {
      await this.bleTransport.connectToDevice(deviceId);
      ws.send(JSON.stringify({
        type: 'connecting',
        data: { deviceId }
      }));
    } catch (error) {
      ws.send(JSON.stringify({
        type: 'error',
        data: { 
          message: error.message,
          action: 'connectDevice'
        }
      }));
    }
  }

  handleDisconnectDevice(ws, payload) {
    const { deviceId } = payload;
    
    this.bleTransport.disconnect(deviceId);
    ws.send(JSON.stringify({
      type: 'disconnecting',
      data: { deviceId }
    }));
  }

  broadcast(message) {
    const data = JSON.stringify(message);
    
    for (const client of this.clients) {
      if (client.readyState === 1) { // WebSocket.OPEN
        client.send(data);
      }
    }
  }

  getClientCount() {
    return this.clients.size;
  }
}

export default WebSocketService;
