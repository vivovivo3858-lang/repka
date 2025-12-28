/**
 * SocketManager - Manages Socket.io connection and WebRTC signaling
 * 
 * Responsibilities:
 * - Establish and maintain Socket.io connection
 * - Handle room join/leave operations
 * - Forward WebRTC signaling messages (offer, answer, ICE candidates)
 * - Manage event listeners for room events
 * - Handle reconnection with exponential backoff
 */
class SocketManager {
  constructor(serverUrl = window.location.origin) {
    this.socket = null;
    this.serverUrl = serverUrl;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 3;
    this.reconnectDelay = 1000; // Start with 1 second
    this.maxReconnectDelay = 8000; // Max 8 seconds
    
    // Event callbacks
    this.callbacks = {
      onUserJoined: null,
      onUserLeft: null,
      onReceiveOffer: null,
      onReceiveAnswer: null,
      onReceiveIceCandidate: null,
      onRoomError: null,
      onConnect: null,
      onDisconnect: null,
      onReconnecting: null
    };
  }

  /**
   * Connect to Socket.io server
   */
  connect() {
    if (this.socket && this.socket.connected) {
      console.log('[SocketManager] Already connected');
      return;
    }

    console.log('[SocketManager] Connecting to server...');

    this.socket = io(this.serverUrl, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      transports: ['websocket', 'polling']
    });

    this.setupEventListeners();
  }

  /**
   * Setup Socket.io event listeners
   */
  setupEventListeners() {
    // Connection events
    this.socket.on('connect', () => {
      console.log('[SocketManager] Connected to server');
      this.reconnectAttempts = 0;
      if (this.callbacks.onConnect) {
        this.callbacks.onConnect();
      }
    });

    this.socket.on('disconnect', () => {
      console.log('[SocketManager] Disconnected from server');
      if (this.callbacks.onDisconnect) {
        this.callbacks.onDisconnect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('[SocketManager] Connection error:', error);
    });

    // Room events
    this.socket.on('room-joined', (data) => {
      console.log('[SocketManager] Joined room:', data);
    });

    this.socket.on('user-joined', (data) => {
      console.log('[SocketManager] User joined:', data);
      if (this.callbacks.onUserJoined) {
        this.callbacks.onUserJoined(data);
      }
    });

    this.socket.on('user-left', (data) => {
      console.log('[SocketManager] User left:', data);
      if (this.callbacks.onUserLeft) {
        this.callbacks.onUserLeft(data);
      }
    });

    this.socket.on('room-error', (data) => {
      console.error('[SocketManager] Room error:', data);
      if (this.callbacks.onRoomError) {
        this.callbacks.onRoomError(data);
      }
    });

    // WebRTC signaling events
    this.socket.on('offer', (data) => {
      console.log('[SocketManager] Received offer from:', data.from);
      if (this.callbacks.onReceiveOffer) {
        this.callbacks.onReceiveOffer(data);
      }
    });

    this.socket.on('answer', (data) => {
      console.log('[SocketManager] Received answer from:', data.from);
      if (this.callbacks.onReceiveAnswer) {
        this.callbacks.onReceiveAnswer(data);
      }
    });

    this.socket.on('ice-candidate', (data) => {
      console.log('[SocketManager] Received ICE candidate from:', data.from);
      if (this.callbacks.onReceiveIceCandidate) {
        this.callbacks.onReceiveIceCandidate(data);
      }
    });
  }

  /**
   * Join a room
   * @param {string} roomId - The room UUID
   * @param {Function} callback - Callback with response
   */
  joinRoom(roomId, callback) {
    if (!this.socket || !this.socket.connected) {
      console.error('[SocketManager] Socket not connected');
      if (callback) {
        callback({ success: false, error: 'Socket not connected' });
      }
      return;
    }

    console.log('[SocketManager] Joining room:', roomId);

    this.socket.emit('join-room', { roomId }, (response) => {
      if (response && response.success) {
        console.log('[SocketManager] Successfully joined room');
      } else {
        console.error('[SocketManager] Failed to join room:', response?.error);
      }

      if (callback) {
        callback(response);
      }
    });
  }

  /**
   * Send WebRTC offer to peer
   * @param {string} peerId - The peer's socket ID
   * @param {RTCSessionDescription} offer - The WebRTC offer
   */
  sendOffer(peerId, offer) {
    if (!this.socket || !this.socket.connected) {
      console.error('[SocketManager] Socket not connected');
      return;
    }

    console.log('[SocketManager] Sending offer to:', peerId);

    this.socket.emit('offer', {
      to: peerId,
      offer: offer
    });
  }

  /**
   * Send WebRTC answer to peer
   * @param {string} peerId - The peer's socket ID
   * @param {RTCSessionDescription} answer - The WebRTC answer
   */
  sendAnswer(peerId, answer) {
    if (!this.socket || !this.socket.connected) {
      console.error('[SocketManager] Socket not connected');
      return;
    }

    console.log('[SocketManager] Sending answer to:', peerId);

    this.socket.emit('answer', {
      to: peerId,
      answer: answer
    });
  }

  /**
   * Send ICE candidate to peer
   * @param {string} peerId - The peer's socket ID
   * @param {RTCIceCandidate} candidate - The ICE candidate
   */
  sendIceCandidate(peerId, candidate) {
    if (!this.socket || !this.socket.connected) {
      console.error('[SocketManager] Socket not connected');
      return;
    }

    this.socket.emit('ice-candidate', {
      to: peerId,
      candidate: candidate
    });
  }

  /**
   * Leave the current room
   */
  leaveRoom() {
    if (!this.socket || !this.socket.connected) {
      console.error('[SocketManager] Socket not connected');
      return;
    }

    console.log('[SocketManager] Leaving room');

    this.socket.emit('leave-room');
  }

  /**
   * Register callback for user joined event
   * @param {Function} callback - Callback function
   */
  onUserJoined(callback) {
    this.callbacks.onUserJoined = callback;
  }

  /**
   * Register callback for user left event
   * @param {Function} callback - Callback function
   */
  onUserLeft(callback) {
    this.callbacks.onUserLeft = callback;
  }

  /**
   * Register callback for receiving offer
   * @param {Function} callback - Callback function
   */
  onReceiveOffer(callback) {
    this.callbacks.onReceiveOffer = callback;
  }

  /**
   * Register callback for receiving answer
   * @param {Function} callback - Callback function
   */
  onReceiveAnswer(callback) {
    this.callbacks.onReceiveAnswer = callback;
  }

  /**
   * Register callback for receiving ICE candidate
   * @param {Function} callback - Callback function
   */
  onReceiveIceCandidate(callback) {
    this.callbacks.onReceiveIceCandidate = callback;
  }

  /**
   * Register callback for room error
   * @param {Function} callback - Callback function
   */
  onRoomError(callback) {
    this.callbacks.onRoomError = callback;
  }

  /**
   * Register callback for connection established
   * @param {Function} callback - Callback function
   */
  onConnect(callback) {
    this.callbacks.onConnect = callback;
  }

  /**
   * Register callback for disconnection
   * @param {Function} callback - Callback function
   */
  onDisconnect(callback) {
    this.callbacks.onDisconnect = callback;
  }

  /**
   * Register callback for reconnecting
   * @param {Function} callback - Callback function
   */
  onReconnecting(callback) {
    this.callbacks.onReconnecting = callback;
  }

  /**
   * Check if socket is connected
   * @returns {boolean} True if connected
   */
  isConnected() {
    return this.socket && this.socket.connected;
  }

  /**
   * Get socket ID
   * @returns {string|null} Socket ID or null if not connected
   */
  getSocketId() {
    return this.socket ? this.socket.id : null;
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      console.log('[SocketManager] Disconnected from server');
    }
  }
}
