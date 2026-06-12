/**
 * API Service for REST communication with backend
 */
const API_BASE_URL = '/api';

class ApiService {
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Request failed');
      }

      return data;
    } catch (error) {
      console.error('[API] Error:', error);
      throw error;
    }
  }

  // Device/BLE endpoints
  async getDevices() {
    return this.request('/ble/devices');
  }

  async startScan() {
    return this.request('/ble/scan/start', { method: 'POST' });
  }

  async stopScan() {
    return this.request('/ble/scan/stop', { method: 'POST' });
  }

  async connectDevice(deviceId) {
    return this.request(`/ble/connect/${deviceId}`, { method: 'POST' });
  }

  async disconnectDevice(deviceId) {
    return this.request(`/ble/disconnect/${deviceId}`, { method: 'POST' });
  }

  async getStatus() {
    return this.request('/ble/status');
  }

  // Chat endpoints
  async getMessages(deviceId) {
    return this.request(`/chat/messages/${deviceId}`);
  }

  async sendMessage(deviceId, content) {
    return this.request('/chat/send', {
      method: 'POST',
      body: JSON.stringify({ deviceId, content })
    });
  }

  // Device info
  async getDeviceInfo() {
    return this.request('/device/info');
  }

  async getPeers() {
    return this.request('/peers');
  }

  // Health check
  async healthCheck() {
    return this.request('/health');
  }
}

export default new ApiService();
