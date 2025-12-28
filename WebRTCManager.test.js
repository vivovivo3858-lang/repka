/**
 * WebRTCManager Tests
 * Tests for WebRTC peer connection management
 */

describe('WebRTCManager', () => {
  let webRTCManager;
  let mockSocketManager;
  let mockLocalStream;
  let mockPeerConnection;

  beforeEach(() => {
    // Mock SocketManager
    mockSocketManager = {
      sendOffer: jest.fn(),
      sendAnswer: jest.fn(),
      sendIceCandidate: jest.fn(),
      onReceiveOffer: jest.fn(),
      onReceiveAnswer: jest.fn(),
      onReceiveIceCandidate: jest.fn()
    };

    // Mock MediaStream
    mockLocalStream = {
      getTracks: jest.fn(() => []),
      getAudioTracks: jest.fn(() => [])
    };

    // Mock RTCPeerConnection
    mockPeerConnection = {
      addTrack: jest.fn(),
      createOffer: jest.fn(),
      createAnswer: jest.fn(),
      setLocalDescription: jest.fn(),
      setRemoteDescription: jest.fn(),
      addIceCandidate: jest.fn(),
      close: jest.fn(),
      onicecandidate: null,
      ontrack: null,
      onconnectionstatechange: null,
      oniceconnectionstatechange: null,
      connectionState: 'connected',
      iceConnectionState: 'connected'
    };

    // Mock RTCPeerConnection constructor
    global.RTCPeerConnection = jest.fn(() => mockPeerConnection);
    global.RTCSessionDescription = jest.fn((desc) => desc);
    global.RTCIceCandidate = jest.fn((candidate) => candidate);

    webRTCManager = new WebRTCManager(mockLocalStream, mockSocketManager);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Unit Tests', () => {
    test('should initialize with local stream and socket manager', () => {
      expect(webRTCManager.localStream).toBe(mockLocalStream);
      expect(webRTCManager.socketManager).toBe(mockSocketManager);
      expect(webRTCManager.peerConnections.size).toBe(0);
      expect(webRTCManager.remoteStreams.size).toBe(0);
    });

    test('should create peer connection', () => {
      const peerId = 'peer-1';
      const peerConnection = webRTCManager.createPeerConnection(peerId);

      expect(peerConnection).toBe(mockPeerConnection);
      expect(webRTCManager.peerConnections.has(peerId)).toBe(true);
      expect(global.RTCPeerConnection).toHaveBeenCalled();
    });

    test('should not create duplicate peer connection', () => {
      const peerId = 'peer-1';
      
      const pc1 = webRTCManager.createPeerConnection(peerId);
      const pc2 = webRTCManager.createPeerConnection(peerId);

      expect(pc1).toBe(pc2);
      expect(global.RTCPeerConnection).toHaveBeenCalledTimes(1);
    });

    test('should close peer connection', () => {
      const peerId = 'peer-1';
      webRTCManager.createPeerConnection(peerId);

      webRTCManager.closePeerConnection(peerId);

      expect(mockPeerConnection.close).toHaveBeenCalled();
      expect(webRTCManager.peerConnections.has(peerId)).toBe(false);
    });

    test('should close all peer connections', () => {
      webRTCManager.createPeerConnection('peer-1');
      webRTCManager.createPeerConnection('peer-2');
      webRTCManager.createPeerConnection('peer-3');

      webRTCManager.closeAllConnections();

      expect(webRTCManager.peerConnections.size).toBe(0);
      expect(mockPeerConnection.close).toHaveBeenCalledTimes(3);
    });

    test('should get peer connections', () => {
      webRTCManager.createPeerConnection('peer-1');
      webRTCManager.createPeerConnection('peer-2');

      const connections = webRTCManager.getPeerConnections();

      expect(connections.size).toBe(2);
      expect(connections.has('peer-1')).toBe(true);
      expect(connections.has('peer-2')).toBe(true);
    });

    test('should handle offer', async () => {
      const peerId = 'peer-1';
      const mockOffer = { type: 'offer', sdp: 'mock-sdp' };

      mockPeerConnection.createAnswer.mockResolvedValue({ type: 'answer', sdp: 'mock-answer' });

      await webRTCManager.handleOffer(peerId, mockOffer);

      expect(webRTCManager.peerConnections.has(peerId)).toBe(true);
      expect(mockPeerConnection.setRemoteDescription).toHaveBeenCalled();
      expect(mockPeerConnection.createAnswer).toHaveBeenCalled();
      expect(mockPeerConnection.setLocalDescription).toHaveBeenCalled();
      expect(mockSocketManager.sendAnswer).toHaveBeenCalled();
    });

    test('should handle answer', async () => {
      const peerId = 'peer-1';
      const mockAnswer = { type: 'answer', sdp: 'mock-answer' };

      // Create peer connection first
      webRTCManager.createPeerConnection(peerId);

      await webRTCManager.handleAnswer(peerId, mockAnswer);

      expect(mockPeerConnection.setRemoteDescription).toHaveBeenCalled();
    });

    test('should handle ICE candidate', async () => {
      const peerId = 'peer-1';
      const mockCandidate = { candidate: 'mock-candidate' };

      webRTCManager.createPeerConnection(peerId);

      await webRTCManager.handleIceCandidate(peerId, mockCandidate);

      expect(mockPeerConnection.addIceCandidate).toHaveBeenCalled();
    });

    test('should create and send offer', async () => {
      const peerId = 'peer-1';
      const mockOffer = { type: 'offer', sdp: 'mock-sdp' };

      mockPeerConnection.createOffer.mockResolvedValue(mockOffer);

      await webRTCManager.createAndSendOffer(peerId);

      expect(mockPeerConnection.createOffer).toHaveBeenCalled();
      expect(mockPeerConnection.setLocalDescription).toHaveBeenCalled();
      expect(mockSocketManager.sendOffer).toHaveBeenCalledWith(peerId, mockOffer);
    });

    test('should get connection state', () => {
      const peerId = 'peer-1';
      webRTCManager.createPeerConnection(peerId);

      const state = webRTCManager.getConnectionState(peerId);

      expect(state).toBe('connected');
    });

    test('should get ICE connection state', () => {
      const peerId = 'peer-1';
      webRTCManager.createPeerConnection(peerId);

      const state = webRTCManager.getIceConnectionState(peerId);

      expect(state).toBe('connected');
    });
  });

  describe('Property-Based Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 7: Joining establishes peer connections
     * Validates: Requirements 3.1
     */
    test('Property 7: Joining establishes peer connections', () => {
      const existingPeers = ['peer-1', 'peer-2', 'peer-3'];

      // Create connections for each existing peer
      existingPeers.forEach(peerId => {
        webRTCManager.createPeerConnection(peerId);
      });

      // Verify exactly N connections were created
      expect(webRTCManager.peerConnections.size).toBe(existingPeers.length);

      // Verify each peer has a connection
      existingPeers.forEach(peerId => {
        expect(webRTCManager.peerConnections.has(peerId)).toBe(true);
      });
    });

    /**
     * Feature: talky-voice-chat, Property 17: Leave closes all connections
     * Validates: Requirements 6.1
     */
    test('Property 17: Leave closes all connections', () => {
      const peers = ['peer-1', 'peer-2', 'peer-3', 'peer-4', 'peer-5'];

      // Create connections
      peers.forEach(peerId => {
        webRTCManager.createPeerConnection(peerId);
      });

      expect(webRTCManager.peerConnections.size).toBe(peers.length);

      // Close all connections (simulating leave)
      webRTCManager.closeAllConnections();

      // Verify all connections are closed
      expect(webRTCManager.peerConnections.size).toBe(0);
      expect(mockPeerConnection.close).toHaveBeenCalledTimes(peers.length);
    });

    /**
     * Additional property: Connection cleanup on state change
     * When connection state becomes 'failed' or 'disconnected', connection should be closed
     */
    test('Property: Connection cleanup on failed state', () => {
      const peerId = 'peer-1';
      webRTCManager.createPeerConnection(peerId);

      expect(webRTCManager.peerConnections.has(peerId)).toBe(true);

      // Simulate connection failure
      mockPeerConnection.connectionState = 'failed';
      if (mockPeerConnection.onconnectionstatechange) {
        mockPeerConnection.onconnectionstatechange();
      }

      // Connection should be closed
      expect(mockPeerConnection.close).toHaveBeenCalled();
      expect(webRTCManager.peerConnections.has(peerId)).toBe(false);
    });

    /**
     * Additional property: Multiple peer connections independence
     * Creating multiple peer connections should not affect each other
     */
    test('Property: Multiple peer connections are independent', () => {
      const peers = ['peer-1', 'peer-2', 'peer-3'];

      // Create connections
      peers.forEach(peerId => {
        webRTCManager.createPeerConnection(peerId);
      });

      // Close one connection
      webRTCManager.closePeerConnection('peer-2');

      // Other connections should still exist
      expect(webRTCManager.peerConnections.has('peer-1')).toBe(true);
      expect(webRTCManager.peerConnections.has('peer-2')).toBe(false);
      expect(webRTCManager.peerConnections.has('peer-3')).toBe(true);
      expect(webRTCManager.peerConnections.size).toBe(2);
    });

    /**
     * Additional property: Offer/Answer round trip
     * Creating an offer and handling an answer should establish connection
     */
    test('Property: Offer/Answer round trip establishes connection', async () => {
      const peerId = 'peer-1';
      const mockOffer = { type: 'offer', sdp: 'mock-sdp' };
      const mockAnswer = { type: 'answer', sdp: 'mock-answer' };

      mockPeerConnection.createOffer.mockResolvedValue(mockOffer);
      mockPeerConnection.createAnswer.mockResolvedValue(mockAnswer);

      // Create offer
      await webRTCManager.createAndSendOffer(peerId);
      expect(mockSocketManager.sendOffer).toHaveBeenCalledWith(peerId, mockOffer);

      // Handle answer
      await webRTCManager.handleAnswer(peerId, mockAnswer);
      expect(mockPeerConnection.setRemoteDescription).toHaveBeenCalled();

      // Connection should exist
      expect(webRTCManager.peerConnections.has(peerId)).toBe(true);
    });
  });
});
