import express from 'express';
import http from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import BLETransport from './adapters/ble-transport.js';
import BitChatService from './services/bitchat-service.js';
import WebSocketService from './services/websocket-service.js';
import apiRoutes from './routes/api.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const DEVICE_ROLE = process.env.DEVICE_ROLE || 'peripheral';

// Middleware
app.use(cors());
app.use(express.json());

// Create HTTP server
const server = http.createServer(app);

// Initialize services
console.log('[Server] Initializing BitChat services...');
console.log(`[Server] Device role: ${DEVICE_ROLE}`);

const bleTransport = new BLETransport(DEVICE_ROLE);
const bitchatService = new BitChatService(bleTransport);
const websocketService = new WebSocketService(server, bitchatService, bleTransport);

// Attach services to app for use in routes
app.locals.bleTransport = bleTransport;
app.locals.bitchatService = bitchatService;

// Mount API routes
app.use('/api', apiRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    uptime: process.uptime(),
    timestamp: Date.now()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[Server] Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`[Server] Server running on port ${PORT}`);
  console.log(`[Server] WebSocket server ready`);
  console.log(`[Server] API available at http://localhost:${PORT}/api`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received, shutting down gracefully...');
  
  bleTransport.disconnectAll();
  bleTransport.stopScanning();
  
  server.close(() => {
    console.log('[Server] Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('[Server] SIGINT received, shutting down gracefully...');
  
  bleTransport.disconnectAll();
  bleTransport.stopScanning();
  
  server.close(() => {
    console.log('[Server] Server closed');
    process.exit(0);
  });
});

export default app;
