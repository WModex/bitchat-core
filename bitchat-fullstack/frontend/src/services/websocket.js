/**
 * WebSocket Service for real-time communication with backend
 */
class WebSocketService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.listeners = new Map();
    this.isConnected = false;
  }

  connect(url = 'ws://localhost:3001') {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
          console.log('[WS] Connected to server');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.emit('connected');
          resolve();
        };

        this.ws.onclose = () => {
          console.log('[WS] Disconnected from server');
          this.isConnected = false;
          this.emit('disconnected');
          this.attemptReconnect(url);
        };

        this.ws.onerror = (error) => {
          console.error('[WS] Error:', error);
          this.emit('error', error);
          reject(error);
        };

        this.ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            this.handleMessage(data);
          } catch (error) {
            console.error('[WS] Error parsing message:', error);
          }
        };
      } catch (error) {
        reject(error);
      }
    });
  }

  handleMessage(data) {
    const { type, data: payload } = data;
    
    if (type === 'init') {
      this.emit('init', payload);
    } else if (type === 'deviceFound') {
      this.emit('deviceFound', payload);
    } else if (type === 'connected') {
      this.emit('connected', payload);
    } else if (type === 'disconnected') {
      this.emit('disconnected', payload);
    } else if (type === 'scanning') {
      this.emit('scanning', payload);
    } else if (type === 'message') {
      this.emit('message', payload);
    } else if (type === 'peerDiscovered') {
      this.emit('peerDiscovered', payload);
    } else if (type === 'peerConnected') {
      this.emit('peerConnected', payload);
    } else if (type === 'peerDisconnected') {
      this.emit('peerDisconnected', payload);
    } else if (type === 'error') {
      this.emit('error', payload);
    }
  }

  attemptReconnect(url) {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
      
      console.log(`[WS] Attempting reconnect ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`);
      
      setTimeout(() => {
        this.connect(url).catch(console.error);
      }, delay);
    } else {
      console.error('[WS] Max reconnect attempts reached');
      this.emit('maxReconnectAttemptsReached');
    }
  }

  send(type, payload = {}) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error('[WS] Cannot send message: not connected');
      return false;
    }

    const message = JSON.stringify({ type, payload });
    this.ws.send(message);
    return true;
  }

  sendMessage(deviceId, content) {
    return this.send('sendMessage', { deviceId, content });
  }

  connectDevice(deviceId) {
    return this.send('connectDevice', { deviceId });
  }

  disconnectDevice(deviceId) {
    return this.send('disconnectDevice', { deviceId });
  }

  startScan() {
    return this.send('startScan');
  }

  stopScan() {
    return this.send('stopScan');
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (!this.listeners.has(event)) return;
    
    const callbacks = this.listeners.get(event);
    const index = callbacks.indexOf(callback);
    if (index > -1) {
      callbacks.splice(index, 1);
    }
  }

  emit(event, data) {
    if (!this.listeners.has(event)) return;
    
    this.listeners.get(event).forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`[WS] Error in listener for ${event}:`, error);
      }
    });
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
  }
}

export default new WebSocketService();
