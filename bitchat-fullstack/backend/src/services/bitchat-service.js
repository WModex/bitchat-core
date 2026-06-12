import BLETransport from '../adapters/ble-transport.js';
import crypto from '../utils/crypto.js';

/**
 * BitChat Core Service
 * Manages messaging, encryption, and communication between devices
 */
class BitChatService {
  constructor(bleTransport) {
    this.ble = bleTransport;
    this.messages = new Map(); // Store messages by conversation
    this.peers = new Map(); // Store peer information
    this.deviceId = this.ble.deviceId;
    
    // Generate identity keys
    const keyPair = crypto.generateKeyPair();
    this.publicKey = keyPair.publicKey;
    this.privateKey = keyPair.privateKey;
    
    this.setupEventListeners();
  }

  setupEventListeners() {
    // Listen for incoming BLE messages
    this.ble.on('messageReceived', (data) => {
      this.handleIncomingMessage(data);
    });

    this.ble.on('deviceFound', (device) => {
      this.handleDeviceDiscovered(device);
    });

    this.ble.on('connected', (deviceId) => {
      this.handleDeviceConnected(deviceId);
    });

    this.ble.on('disconnected', (deviceId) => {
      this.handleDeviceDisconnected(deviceId);
    });
  }

  /**
   * Send a message to a connected peer
   * @param {string} deviceId - Target device ID
   * @param {string} content - Message content
   * @returns {Object} Sent message object
   */
  async sendMessage(deviceId, content) {
    const message = {
      id: crypto.generateSessionId(),
      sender: this.deviceId,
      recipient: deviceId,
      content,
      timestamp: Date.now(),
      encrypted: false
    };

    try {
      // Encrypt the message content
      const peer = this.peers.get(deviceId);
      if (peer && peer.sharedSecret) {
        const encryptedContent = crypto.encrypt(content, peer.sharedSecret);
        message.content = encryptedContent;
        message.encrypted = true;
      }

      await this.ble.sendMessage(deviceId, message);
      
      // Store sent message
      this.storeMessage(message);
      
      return message;
    } catch (error) {
      console.error('[BitChat] Error sending message:', error);
      throw error;
    }
  }

  /**
   * Handle incoming message from BLE transport
   * @param {Object} data - Encrypted message data
   */
  handleIncomingMessage(data) {
    const { sender, payload, timestamp } = data;
    
    try {
      let decryptedContent = payload;
      
      // Decrypt if we have a shared secret with the sender
      const peer = this.peers.get(sender);
      if (peer && peer.sharedSecret) {
        decryptedContent = crypto.decrypt(payload, peer.sharedSecret);
      }

      const message = {
        id: crypto.generateSessionId(),
        sender,
        recipient: this.deviceId,
        content: decryptedContent,
        timestamp: parseInt(timestamp) || Date.now(),
        encrypted: peer?.sharedSecret ? true : false
      };

      this.storeMessage(message);
      this.emit('message', message);
    } catch (error) {
      console.error('[BitChat] Error processing incoming message:', error);
    }
  }

  /**
   * Handle discovered device
   * @param {Object} device - Discovered device info
   */
  handleDeviceDiscovered(device) {
    console.log(`[BitChat] Device discovered: ${device.id}`);
    this.emit('peerDiscovered', device);
  }

  /**
   * Handle device connection
   * @param {string} deviceId - Connected device ID
   */
  handleDeviceConnected(deviceId) {
    console.log(`[BitChat] Device connected: ${deviceId}`);
    
    // Initialize peer entry
    if (!this.peers.has(deviceId)) {
      this.peers.set(deviceId, {
        id: deviceId,
        connectedAt: Date.now(),
        status: 'connected'
      });
    } else {
      const peer = this.peers.get(deviceId);
      peer.status = 'connected';
      peer.connectedAt = Date.now();
    }
    
    this.emit('peerConnected', deviceId);
  }

  /**
   * Handle device disconnection
   * @param {string} deviceId - Disconnected device ID
   */
  handleDeviceDisconnected(deviceId) {
    console.log(`[BitChat] Device disconnected: ${deviceId}`);
    
    const peer = this.peers.get(deviceId);
    if (peer) {
      peer.status = 'disconnected';
    }
    
    this.emit('peerDisconnected', deviceId);
  }

  /**
   * Store message in local storage
   * @param {Object} message - Message to store
   */
  storeMessage(message) {
    const conversationId = this.getConversationId(message.sender, message.recipient);
    
    if (!this.messages.has(conversationId)) {
      this.messages.set(conversationId, []);
    }
    
    const conversation = this.messages.get(conversationId);
    conversation.push(message);
    
    // Keep only last 100 messages per conversation
    if (conversation.length > 100) {
      conversation.shift();
    }
  }

  /**
   * Get conversation ID for two participants
   * @param {string} id1 - First participant ID
   * @param {string} id2 - Second participant ID
   * @returns {string} Conversation ID
   */
  getConversationId(id1, id2) {
    return [id1, id2].sort().join('-');
  }

  /**
   * Get messages for a conversation
   * @param {string} deviceId - Peer device ID
   * @returns {Array} Messages array
   */
  getConversationMessages(deviceId) {
    const conversationId = this.getConversationId(this.deviceId, deviceId);
    return this.messages.get(conversationId) || [];
  }

  /**
   * Get all peers
   * @returns {Map} Peers map
   */
  getPeers() {
    return this.peers;
  }

  /**
   * Get device ID
   * @returns {string} Device ID
   */
  getDeviceId() {
    return this.deviceId;
  }

  /**
   * Get public key
   * @returns {string} Public key
   */
  getPublicKey() {
    return this.publicKey;
  }

  /**
   * Event emitter wrapper
   */
  on(event, callback) {
    this.ble.on(event, callback);
  }

  emit(event, data) {
    this.ble.emit(event, data);
  }
}

export default BitChatService;
