import noble from '@abandonware/noble';
import { EventEmitter } from 'events';
import crypto from '../utils/crypto.js';

const BITCHAT_SERVICE_UUID = 'f0e0d0c0b0a090807060504030201000';
const BITCHAT_MESSAGE_CHARACTERISTIC_UUID = 'f0e0d0c0b0a090807060504030201001';
const BITCHAT_CONTROL_CHARACTERISTIC_UUID = 'f0e0d0c0b0a090807060504030201002';

/**
 * Bluetooth LE Transport Adapter for BitChat
 * Handles scanning, connecting, and data transfer via BLE
 */
class BLETransport extends EventEmitter {
  constructor(role = 'peripheral') {
    super();
    this.role = role; // 'peripheral' or 'central'
    this.noble = noble;
    this.peripherals = new Map();
    this.connectedDevices = new Map();
    this.server = null;
    this.isScanning = false;
    this.deviceId = crypto.generateSessionId();
    
    this.setupNoble();
  }

  setupNoble() {
    this.noble.on('stateChange', (state) => {
      console.log(`[BLE] State changed: ${state}`);
      if (state === 'poweredOn') {
        this.emit('ready');
        if (this.role === 'central') {
          this.startScanning();
        } else {
          this.startAdvertising();
        }
      } else {
        this.stopScanning();
        this.emit('stateChange', state);
      }
    });

    this.noble.on('discover', (peripheral) => {
      this.handlePeripheralDiscovered(peripheral);
    });

    this.noble.on('connect', (peripheral) => {
      console.log(`[BLE] Connected to: ${peripheral.id}`);
      this.emit('connected', peripheral.id);
      peripheral.discoverServices([BITCHAT_SERVICE_UUID]);
    });

    this.noble.on('disconnect', (peripheral) => {
      console.log(`[BLE] Disconnected from: ${peripheral.id}`);
      this.connectedDevices.delete(peripheral.id);
      this.emit('disconnected', peripheral.id);
    });

    if (this.role === 'peripheral') {
      this.setupPeripheralMode();
    }
  }

  setupPeripheralMode() {
    // Note: noble primarily supports central mode. 
    // For peripheral mode on Linux, bluez is required with proper configuration
    console.log('[BLE] Peripheral mode requires bluez with experimental features enabled');
  }

  handlePeripheralDiscovered(peripheral) {
    const rssi = peripheral.rssi;
    const name = peripheral.advertisement.localName || 'Unknown';
    const hasBitChatService = peripheral.advertisement.serviceUuids?.includes(BITCHAT_SERVICE_UUID);

    if (hasBitChatService || name.includes('BitChat')) {
      console.log(`[BLE] Found BitChat device: ${name} (${peripheral.id}) RSSI: ${rssi}`);
      this.peripherals.set(peripheral.id, {
        peripheral,
        name,
        rssi,
        timestamp: Date.now()
      });
      this.emit('deviceFound', {
        id: peripheral.id,
        name,
        rssi,
        advertisement: peripheral.advertisement
      });
    }
  }

  startScanning() {
    if (this.isScanning) return;
    
    console.log('[BLE] Starting scan...');
    this.noble.startScanning([BITCHAT_SERVICE_UUID], true);
    this.isScanning = true;
    this.emit('scanning', true);
  }

  stopScanning() {
    if (!this.isScanning) return;
    
    console.log('[BLE] Stopping scan...');
    this.noble.stopScanning();
    this.isScanning = false;
    this.emit('scanning', false);
  }

  async connectToDevice(deviceId) {
    const deviceInfo = this.peripherals.get(deviceId);
    if (!deviceInfo) {
      throw new Error(`Device ${deviceId} not found`);
    }

    const peripheral = deviceInfo.peripheral;
    
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Connection timeout'));
      }, 10000);

      peripheral.once('connect', () => {
        clearTimeout(timeout);
        this.connectedDevices.set(deviceId, {
          peripheral,
          connectedAt: Date.now()
        });
        resolve(deviceId);
      });

      peripheral.once('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });

      peripheral.connect((error) => {
        if (error) {
          clearTimeout(timeout);
          reject(error);
        }
      });
    });
  }

  async sendMessage(deviceId, message) {
    const deviceInfo = this.connectedDevices.get(deviceId);
    if (!deviceInfo) {
      throw new Error(`Device ${deviceId} not connected`);
    }

    const peripheral = deviceInfo.peripheral;
    
    try {
      const services = await peripheral.discoverServicesAsync([BITCHAT_SERVICE_UUID]);
      if (services.length === 0) {
        throw new Error('BitChat service not found');
      }

      const service = services[0];
      const characteristics = await service.discoverCharacteristicsAsync([
        BITCHAT_MESSAGE_CHARACTERISTIC_UUID
      ]);

      if (characteristics.length === 0) {
        throw new Error('Message characteristic not found');
      }

      const messageChar = characteristics[0];
      
      // Encrypt the message before sending
      const encryptedMessage = this.encryptMessage(message);
      const data = Buffer.from(JSON.stringify(encryptedMessage));

      await messageChar.writeAsync(data, false);
      console.log(`[BLE] Message sent to ${deviceId}`);
      
      this.emit('messageSent', { deviceId, message });
      return true;
    } catch (error) {
      console.error(`[BLE] Error sending message:`, error);
      this.emit('error', { type: 'send', deviceId, error });
      throw error;
    }
  }

  encryptMessage(message) {
    // Generate a session key for this message
    const sessionKey = crypto.randomBytes(32);
    const encrypted = crypto.encrypt(JSON.stringify(message), sessionKey);
    
    return {
      type: 'message',
      payload: encrypted,
      sender: this.deviceId,
      timestamp: Date.now()
    };
  }

  decryptMessage(encryptedData, sessionKey) {
    try {
      const decrypted = crypto.decrypt(encryptedData.payload, sessionKey);
      return JSON.parse(decrypted);
    } catch (error) {
      console.error('[BLE] Error decrypting message:', error);
      return null;
    }
  }

  getDiscoveredDevices() {
    return Array.from(this.peripherals.values()).map(({ id, name, rssi, timestamp }) => ({
      id,
      name,
      rssi,
      timestamp
    }));
  }

  getConnectionStatus() {
    return {
      role: this.role,
      isScanning: this.isScanning,
      connectedDevices: Array.from(this.connectedDevices.keys()),
      discoveredDevices: this.peripherals.size
    };
  }

  disconnect(deviceId) {
    const deviceInfo = this.connectedDevices.get(deviceId);
    if (deviceInfo) {
      deviceInfo.peripheral.disconnect();
      this.connectedDevices.delete(deviceId);
    }
  }

  disconnectAll() {
    for (const deviceId of this.connectedDevices.keys()) {
      this.disconnect(deviceId);
    }
  }
}

export default BLETransport;
