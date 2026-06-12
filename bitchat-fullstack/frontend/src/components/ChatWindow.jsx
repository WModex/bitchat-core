import { useState, useRef, useEffect } from 'react';

/**
 * ChatWindow Component
 * Displays messages and allows sending new messages
 */
function ChatWindow({ connectedDevice, messages, onSendMessage }) {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputValue.trim() || !onSendMessage) return;
    
    onSendMessage(inputValue);
    setInputValue('');
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!connectedDevice) {
    return (
      <div className="card chat-container">
        <div className="empty-state" style={{ flex: 1 }}>
          <div className="empty-state-icon">💬</div>
          <h3>No Connection</h3>
          <p>Select a device from the list to start chatting</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card chat-container">
      <div className="card-header">
        <span>Chat with {connectedDevice.id.slice(0, 8)}...</span>
        <span style={{ fontSize: '0.8rem', color: 'var(--success-color)' }}>
          ● Connected
        </span>
      </div>

      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-state" style={{ flex: 1 }}>
            <div className="empty-state-icon">👋</div>
            <p>No messages yet</p>
            <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
              Send a message to start the conversation
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const isSent = message.sender === message.recipient;
            return (
              <div
                key={message.id}
                className={`message ${isSent ? 'sent' : 'received'}`}
              >
                <div>{message.content}</div>
                {message.timestamp && (
                  <div className="message-meta">
                    {formatTime(message.timestamp)}
                    {message.encrypted && ' 🔒'}
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="message-input-container" onSubmit={handleSubmit}>
        <input
          type="text"
          className="message-input"
          placeholder="Type a message..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={!onSendMessage}
        />
        <button 
          type="submit" 
          className="btn btn-primary"
          disabled={!inputValue.trim() || !onSendMessage}
        >
          Send
        </button>
      </form>
    </div>
  );
}

export default ChatWindow;
