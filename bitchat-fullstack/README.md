# BitChat Fullstack Application

A fullstack React + Node.js application that integrates BitChat core for direct communication between laptops using Bluetooth LE adapters.

## Features

- **Backend (Node.js/Express)**
  - REST API endpoints for device management and messaging
  - WebSocket server for real-time communication
  - Bluetooth LE transport using `@abandonware/noble`
  - End-to-end encryption using AES-256-GCM
  - Support for both Peripheral and Central roles

- **Frontend (React)**
  - Real-time device scanning and connection
  - Live chat interface with message history
  - Connection status indicators
  - Responsive design with dark theme
  - React hooks for state management

## Architecture

```
┌─────────────────┐         ┌─────────────────┐
│   Frontend      │         │    Frontend     │
│   (React)       │         │    (React)      │
└────────┬────────┘         └────────┬────────┘
         │                           │
         │ WebSocket / REST          │
         │                           │
┌────────▼────────┐         ┌────────▼────────┐
│    Backend      │◄───────►│    Backend      │
│   (Node.js)     │   BLE   │   (Node.js)     │
│                 │         │                 │
│ - Express       │         │ - Express       │
│ - WebSocket     │         │ - WebSocket     │
│ - BLE Transport │         │ - BLE Transport │
│ - BitChat Core  │         │ - BitChat Core  │
└─────────────────┘         └─────────────────┘
```

## Prerequisites

- Node.js 18+ 
- npm or yarn
- Bluetooth LE adapter on your laptop
- Linux with BlueZ (for peripheral mode) or macOS/Windows (central mode)

## Installation

### Install all dependencies

```bash
cd bitchat-fullstack
npm run install:all
```

Or install individually:

```bash
# Backend
cd backend
npm install

# Frontend
cd frontend
npm install
```

## Configuration

Create a `.env` file in the backend directory:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
PORT=3001
BLE_ADAPTER_ID=0
DEVICE_ROLE=peripheral  # or 'central'
NODE_ENV=development
```

## Running the Application

### Development Mode

Run both frontend and backend concurrently:

```bash
npm run dev
```

Or run separately:

```bash
# Terminal 1 - Backend
npm run dev:backend

# Terminal 2 - Frontend
npm run dev:frontend
```

### Production Mode

```bash
npm start
```

## Usage

1. **Start the application** on two laptops
2. **Scan for devices** by clicking the "Scan" button
3. **Connect** to a nearby device by clicking on it
4. **Send messages** using the chat interface
5. Messages are encrypted end-to-end using BitChat core

## API Endpoints

### BLE Operations

- `GET /api/ble/devices` - Get discovered devices
- `POST /api/ble/scan/start` - Start scanning
- `POST /api/ble/scan/stop` - Stop scanning
- `POST /api/ble/connect/:deviceId` - Connect to device
- `POST /api/ble/disconnect/:deviceId` - Disconnect from device
- `GET /api/ble/status` - Get connection status

### Chat Operations

- `GET /api/chat/messages/:deviceId` - Get conversation messages
- `POST /api/chat/send` - Send a message

### Device Info

- `GET /api/device/info` - Get device information
- `GET /api/peers` - Get all known peers

## WebSocket Events

### Client → Server

```json
{
  "type": "sendMessage",
  "payload": { "deviceId": "...", "content": "Hello" }
}
```

### Server → Client

```json
{
  "type": "message",
  "data": { "id": "...", "sender": "...", "content": "Hello", ... }
}
```

## Security

- **End-to-end encryption**: All messages are encrypted using AES-256-GCM
- **Key exchange**: ECDH key exchange for secure session establishment
- **Message authentication**: Authenticated encryption prevents tampering

## Troubleshooting

### Bluetooth not working

1. Ensure Bluetooth is enabled on your laptop
2. Check if your Bluetooth adapter supports BLE (Bluetooth 4.0+)
3. On Linux, ensure BlueZ is installed and running:
   ```bash
   sudo systemctl start bluetooth
   ```

### Permission issues

On Linux, you may need to run with sudo or add your user to the bluetooth group:
```bash
sudo usermod -aG bluetooth $USER
```

### No devices found

1. Make sure both laptops have the application running
2. Ensure devices are within Bluetooth range (~10m)
3. Try restarting the scan

## Project Structure

```
bitchat-fullstack/
├── backend/
│   ├── src/
│   │   ├── adapters/
│   │   │   └── ble-transport.js
│   │   ├── services/
│   │   │   ├── bitchat-service.js
│   │   │   └── websocket-service.js
│   │   ├── routes/
│   │   │   └── api.js
│   │   ├── utils/
│   │   │   └── crypto.js
│   │   └── index.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── DeviceList.jsx
│   │   │   └── ChatWindow.jsx
│   │   ├── hooks/
│   │   │   └── useBitChat.js
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   └── websocket.js
│   │   ├── context/
│   │   │   └── BitChatContext.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── package.json
```

## License

MIT
