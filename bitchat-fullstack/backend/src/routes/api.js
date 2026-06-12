import express from 'express';
import cors from 'cors';

/**
 * REST API Routes for BitChat
 */
const router = express.Router();

/**
 * GET /api/ble/devices
 * Get list of discovered BLE devices
 */
router.get('/ble/devices', (req, res) => {
  try {
    const { bleTransport } = req.app.locals;
    const devices = bleTransport.getDiscoveredDevices();
    res.json({ success: true, devices });
  } catch (error) {
    console.error('[API] Error getting devices:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/ble/scan/start
 * Start BLE scanning
 */
router.post('/ble/scan/start', (req, res) => {
  try {
    const { bleTransport } = req.app.locals;
    bleTransport.startScanning();
    res.json({ success: true, message: 'Scanning started' });
  } catch (error) {
    console.error('[API] Error starting scan:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/ble/scan/stop
 * Stop BLE scanning
 */
router.post('/ble/scan/stop', (req, res) => {
  try {
    const { bleTransport } = req.app.locals;
    bleTransport.stopScanning();
    res.json({ success: true, message: 'Scanning stopped' });
  } catch (error) {
    console.error('[API] Error stopping scan:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/ble/connect/:deviceId
 * Connect to a BLE device
 */
router.post('/ble/connect/:deviceId', async (req, res) => {
  try {
    const { bleTransport } = req.app.locals;
    const { deviceId } = req.params;
    
    await bleTransport.connectToDevice(deviceId);
    res.json({ success: true, message: `Connected to ${deviceId}` });
  } catch (error) {
    console.error('[API] Error connecting to device:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/ble/disconnect/:deviceId
 * Disconnect from a BLE device
 */
router.post('/ble/disconnect/:deviceId', (req, res) => {
  try {
    const { bleTransport } = req.app.locals;
    const { deviceId } = req.params;
    
    bleTransport.disconnect(deviceId);
    res.json({ success: true, message: `Disconnected from ${deviceId}` });
  } catch (error) {
    console.error('[API] Error disconnecting device:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/ble/status
 * Get BLE connection status
 */
router.get('/ble/status', (req, res) => {
  try {
    const { bleTransport } = req.app.locals;
    const status = bleTransport.getConnectionStatus();
    res.json({ success: true, status });
  } catch (error) {
    console.error('[API] Error getting status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/chat/messages/:deviceId
 * Get messages for a conversation
 */
router.get('/chat/messages/:deviceId', (req, res) => {
  try {
    const { bitchatService } = req.app.locals;
    const { deviceId } = req.params;
    
    const messages = bitchatService.getConversationMessages(deviceId);
    res.json({ success: true, messages });
  } catch (error) {
    console.error('[API] Error getting messages:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/chat/send
 * Send a message to a peer
 */
router.post('/chat/send', async (req, res) => {
  try {
    const { bitchatService } = req.app.locals;
    const { deviceId, content } = req.body;
    
    if (!deviceId || !content) {
      return res.status(400).json({ 
        success: false, 
        error: 'deviceId and content are required' 
      });
    }
    
    const message = await bitchatService.sendMessage(deviceId, content);
    res.json({ success: true, message });
  } catch (error) {
    console.error('[API] Error sending message:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/device/info
 * Get device information
 */
router.get('/device/info', (req, res) => {
  try {
    const { bitchatService } = req.app.locals;
    
    const info = {
      deviceId: bitchatService.getDeviceId(),
      publicKey: bitchatService.getPublicKey(),
      role: process.env.DEVICE_ROLE || 'peripheral'
    };
    
    res.json({ success: true, info });
  } catch (error) {
    console.error('[API] Error getting device info:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/peers
 * Get all known peers
 */
router.get('/peers', (req, res) => {
  try {
    const { bitchatService } = req.app.locals;
    const peers = Array.from(bitchatService.getPeers().values());
    res.json({ success: true, peers });
  } catch (error) {
    console.error('[API] Error getting peers:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
