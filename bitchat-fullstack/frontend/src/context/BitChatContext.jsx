import { createContext, useContext } from 'react';

const BitChatContext = createContext(null);

export const useBitChat = () => {
  const context = useContext(BitChatContext);
  if (!context) {
    throw new Error('useBitChat must be used within a BitChatProvider');
  }
  return context;
};

export default BitChatContext;
