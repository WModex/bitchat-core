import crypto from 'crypto';

/**
 * BitChat Core Encryption Module
 * Implements end-to-end encryption using AES-256-GCM
 */
class BitChatCrypto {
  constructor() {
    this.keys = new Map();
  }

  /**
   * Generate a new key pair for a device
   * @returns {Object} Key pair with publicKey and privateKey
   */
  generateKeyPair() {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
      namedCurve: 'prime256v1',
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    });

    return { publicKey, privateKey };
  }

  /**
   * Derive a shared secret from private key and peer's public key
   * @param {string} privateKey - Our private key
   * @param {string} publicKey - Peer's public key
   * @returns {Buffer} Shared secret
   */
  deriveSharedSecret(privateKey, publicKey) {
    const sharedSecret = crypto.diffieHellman({
      privateKey,
      publicKey
    });
    return sharedSecret;
  }

  /**
   * Encrypt a message using AES-256-GCM
   * @param {string} message - Plain text message
   * @param {Buffer} key - Encryption key (32 bytes)
   * @returns {Object} Encrypted data with iv, authTag, and ciphertext
   */
  encrypt(message, key) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    
    let ciphertext = cipher.update(message, 'utf8', 'hex');
    ciphertext += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    return {
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex'),
      ciphertext
    };
  }

  /**
   * Decrypt a message using AES-256-GCM
   * @param {Object} encryptedData - Encrypted data with iv, authTag, and ciphertext
   * @param {Buffer} key - Decryption key (32 bytes)
   * @returns {string} Decrypted message
   */
  decrypt(encryptedData, key) {
    const iv = Buffer.from(encryptedData.iv, 'hex');
    const authTag = Buffer.from(encryptedData.authTag, 'hex');
    const ciphertext = encryptedData.ciphertext;
    
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    
    let plaintext = decipher.update(ciphertext, 'hex', 'utf8');
    plaintext += decipher.final('utf8');
    
    return plaintext;
  }

  /**
   * Hash data using SHA-256
   * @param {string|Buffer} data - Data to hash
   * @returns {string} Hex-encoded hash
   */
  hash(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Generate a random session ID
   * @returns {string} Random session ID
   */
  generateSessionId() {
    return crypto.randomBytes(16).toString('hex');
  }
}

export default new BitChatCrypto();
