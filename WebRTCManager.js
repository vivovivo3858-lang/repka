/**
 * WebRTCManager - Manages WebRTC peer connections
 * 
 * Responsibilities:
 * - Create and manage peer connections
 * - Handle WebRTC offer/answer exchange
 * - Manage ICE candidates
 * - Handle remote audio streams
 * - Close connections gracefully
 */
class WebRTCManager {
  constructor(localStream, socketManager) {
    this.localStream = localStream;
    this.socketManager = socketManager;
    this.peerConnections = new Map(); // Map<peerId, RTCPeerConnection>
    this.remoteStreams = new Map(); // Map<peerId, MediaStream>
    
    // STUN server configuration
    this.iceServers = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' }
    ];

    // Setup Socket.io event listeners for WebRTC signaling
    this.setupSignalingListeners();
  }

  /**
   * Setup Socket.io listeners for WebRTC signaling
   */
  setupSignalingListeners() {
    this.socketManager.onReceiveOffer((data) => {
      this.handleOffer(data.from, data.offer);
    });

    this.socketManager.onReceiveAnswer((data) => {
      this.handleAnswer(data.from, data.answer);
    });

    this.socketManager.onReceiveIceCandidate((data) => {
      this.handleIceCandidate(data.from, data.candidate);
    });
  }

  /**
   * Create a peer connection with another participant
   * @param {string} peerId - The peer's socket ID
   * @returns {RTCPeerConnection} The created peer connection
   */
  createPeerConnection(peerId) {
    console.log('[WebRTCManager] Creating peer connection with:', peerId);

    // Check if connection already exists
    if (this.peerConnections.has(peerId)) {
      console.log('[WebRTCManager] Peer connection already exists with:', peerId);
      return this.peerConnections.get(peerId);
    }

    // Create RTCPeerConnection
    const peerConnection = new RTCPeerConnection({
      iceServers: this.iceServers
    });

    // Add local stream tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, this.localStream);
      });
    }

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log('[WebRTCManager] Sending ICE candidate to:', peerId);
        this.socketManager.sendIceCandidate(peerId, event.candidate);
      }
    };

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      console.log('[WebRTCManager] Received remote track from:', peerId);
      
      if (!this.remoteStreams.has(peerId)) {
        const remoteStream = new MediaStream();
        this.remoteStreams.set(peerId, remoteStream);
      }

      const remoteStream = this.remoteStreams.get(peerId);
      remoteStream.addTrack(event.track);

      // Trigger callback if set
      if (this.onRemoteStream) {
        this.onRemoteStream(peerId, remoteStream);
      }
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      console.log('[WebRTCManager] Connection state with', peerId, ':', peerConnection.connectionState);

      if (peerConnection.connectionState === 'failed' || peerConnection.connectionState === 'disconnected') {
        console.log('[WebRTCManager] Connection failed/disconnected with:', peerId);
        this.closePeerConnection(peerId);
      }
    };

    // Handle ICE connection state changes
    peerConnection.oniceconnectionstatechange = () => {
      console.log('[WebRTCManager] ICE connection state with', peerId, ':', peerConnection.iceConnectionState);
    };

    // Store peer connection
    this.peerConnections.set(peerId, peerConnection);

    return peerConnection;
  }

  /**
   * Handle incoming WebRTC offer
   * @param {string} peerId - The peer's socket ID
   * @param {RTCSessionDescription} offer - The WebRTC offer
   */
  async handleOffer(peerId, offer) {
    try {
      console.log('[WebRTCManager] Handling offer from:', peerId);

      // Create or get peer connection
      const peerConnection = this.createPeerConnection(peerId);

      // Set remote description
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

      // Create answer
      const answer = await peerConnection.createAnswer();

      // Set local description
      await peerConnection.setLocalDescription(answer);

      // Send answer back
      this.socketManager.sendAnswer(peerId, answer);

      console.log('[WebRTCManager] Answer sent to:', peerId);

    } catch (error) {
      console.error('[WebRTCManager] Error handling offer:', error);
    }
  }

  /**
   * Handle incoming WebRTC answer
   * @param {string} peerId - The peer's socket ID
   * @param {RTCSessionDescription} answer - The WebRTC answer
   */
  async handleAnswer(peerId, answer) {
    try {
      console.log('[WebRTCManager] Handling answer from:', peerId);

      const peerConnection = this.peerConnections.get(peerId);

      if (!peerConnection) {
        console.error('[WebRTCManager] No peer connection found for:', peerId);
        return;
      }

      // Set remote description
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));

      console.log('[WebRTCManager] Remote description set for:', peerId);

    } catch (error) {
      console.error('[WebRTCManager] Error handling answer:', error);
    }
  }

  /**
   * Handle incoming ICE candidate
   * @param {string} peerId - The peer's socket ID
   * @param {RTCIceCandidate} candidate - The ICE candidate
   */
  async handleIceCandidate(peerId, candidate) {
    try {
      const peerConnection = this.peerConnections.get(peerId);

      if (!peerConnection) {
        console.error('[WebRTCManager] No peer connection found for:', peerId);
        return;
      }

      // Add ICE candidate
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));

    } catch (error) {
      console.error('[WebRTCManager] Error adding ICE candidate:', error);
    }
  }

  /**
   * Create and send offer to peer
   * @param {string} peerId - The peer's socket ID
   */
  async createAndSendOffer(peerId) {
    try {
      console.log('[WebRTCManager] Creating offer for:', peerId);

      // Create or get peer connection
      const peerConnection = this.createPeerConnection(peerId);

      // Create offer
      const offer = await peerConnection.createOffer();

      // Set local description
      await peerConnection.setLocalDescription(offer);

      // Send offer
      this.socketManager.sendOffer(peerId, offer);

      console.log('[WebRTCManager] Offer sent to:', peerId);

    } catch (error) {
      console.error('[WebRTCManager] Error creating offer:', error);
    }
  }

  /**
   * Close connection with specific peer
   * @param {string} peerId - The peer's socket ID
   */
  closePeerConnection(peerId) {
    const peerConnection = this.peerConnections.get(peerId);

    if (!peerConnection) {
      return;
    }

    console.log('[WebRTCManager] Closing peer connection with:', peerId);

    // Close connection
    peerConnection.close();

    // Remove from map
    this.peerConnections.delete(peerId);

    // Remove remote stream
    this.remoteStreams.delete(peerId);
  }

  /**
   * Close all peer connections
   */
  closeAllConnections() {
    console.log('[WebRTCManager] Closing all peer connections');

    this.peerConnections.forEach((peerConnection, peerId) => {
      peerConnection.close();
    });

    this.peerConnections.clear();
    this.remoteStreams.clear();
  }

  /**
   * Get all peer connections
   * @returns {Map<string, RTCPeerConnection>} Map of peer connections
   */
  getPeerConnections() {
    return this.peerConnections;
  }

  /**
   * Get remote stream for peer
   * @param {string} peerId - The peer's socket ID
   * @returns {MediaStream|null} The remote stream or null
   */
  getRemoteStream(peerId) {
    return this.remoteStreams.get(peerId) || null;
  }

  /**
   * Get all remote streams
   * @returns {Map<string, MediaStream>} Map of remote streams
   */
  getRemoteStreams() {
    return this.remoteStreams;
  }

  /**
   * Set callback for when remote stream is received
   * @param {Function} callback - Callback function(peerId, stream)
   */
  setOnRemoteStream(callback) {
    this.onRemoteStream = callback;
  }

  /**
   * Get connection state with peer
   * @param {string} peerId - The peer's socket ID
   * @returns {string|null} Connection state or null
   */
  getConnectionState(peerId) {
    const peerConnection = this.peerConnections.get(peerId);
    return peerConnection ? peerConnection.connectionState : null;
  }

  /**
   * Get ICE connection state with peer
   * @param {string} peerId - The peer's socket ID
   * @returns {string|null} ICE connection state or null
   */
  getIceConnectionState(peerId) {
    const peerConnection = this.peerConnections.get(peerId);
    return peerConnection ? peerConnection.iceConnectionState : null;
  }
}
