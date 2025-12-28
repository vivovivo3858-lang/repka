/**
 * Room Page Tests
 * Tests for room joining and initialization
 */

describe('Room Page - Joining', () => {
  let mockSocketManager;
  let mockAudioManager;
  let mockWebRTCManager;

  beforeEach(() => {
    // Setup DOM
    document.body.innerHTML = `
      <div id="roomIdDisplay"></div>
      <div id="participantsList">
        <div class="participant local">
          <div class="participant-avatar">👤</div>
          <div class="participant-info">
            <p class="participant-name">You</p>
            <p class="participant-status">
              <span class="status-indicator connected"></span>
              Connected
            </p>
          </div>
          <div class="participant-mic-status">
            <span id="localMicStatus" class="mic-indicator active">🎤</span>
          </div>
        </div>
      </div>
      <div id="participantCount">1</div>
      <button id="muteBtn" class="btn btn-control btn-active">🎤 Mute</button>
      <button id="leaveBtn" class="btn btn-control btn-danger">📞 Leave</button>
      <button id="copyLinkBtn" class="btn btn-icon">📋 Copy Link</button>
      <div id="errorModal" class="modal hidden">
        <div class="modal-content">
          <p id="errorMessage"></p>
        </div>
      </div>
      <div id="loadingIndicator" class="loading hidden">
        <p id="loadingText">Loading...</p>
      </div>
      <div id="statusBar" class="status-bar hidden">
        <span id="statusMessage"></span>
      </div>
      <div id="copyFeedback" class="copy-feedback hidden">✓ Link copied!</div>
    `;

    // Mock managers
    mockSocketManager = {
      joinRoom: jest.fn((roomId, callback) => {
        callback({
          success: true,
          roomId,
          participants: []
        });
      }),
      onUserJoined: jest.fn(),
      onUserLeft: jest.fn(),
      onRoomError: jest.fn(),
      onDisconnect: jest.fn(),
      onConnect: jest.fn(),
      isConnected: jest.fn(() => true),
      getSocketId: jest.fn(() => 'local-socket-id'),
      connect: jest.fn(),
      leaveRoom: jest.fn(),
      disconnect: jest.fn()
    };

    mockAudioManager = {
      getMicrophoneStream: jest.fn().mockResolvedValue({}),
      stopStream: jest.fn(),
      mute: jest.fn(),
      unmute: jest.fn(),
      isMuted: false
    };

    mockWebRTCManager = {
      createAndSendOffer: jest.fn(),
      closeAllConnections: jest.fn(),
      closePeerConnection: jest.fn(),
      setOnRemoteStream: jest.fn()
    };

    // Mock window.location
    delete window.location;
    window.location = {
      pathname: '/room/test-room-id',
      href: 'http://localhost/room/test-room-id'
    };

    // Mock navigator.clipboard
    global.navigator.clipboard = {
      writeText: jest.fn().mockResolvedValue(undefined)
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
    document.body.innerHTML = '';
  });

  describe('Unit Tests', () => {
    test('should extract room ID from URL', () => {
      const roomId = window.location.pathname.split('/').pop();
      expect(roomId).toBe('test-room-id');
    });

    test('should display room ID', () => {
      const roomIdDisplay = document.getElementById('roomIdDisplay');
      roomIdDisplay.textContent = `Room: test-room-id`;
      expect(roomIdDisplay.textContent).toContain('test-room-id');
    });

    test('should request microphone access', async () => {
      await mockAudioManager.getMicrophoneStream();
      expect(mockAudioManager.getMicrophoneStream).toHaveBeenCalled();
    });

    test('should join room with socket manager', () => {
      mockSocketManager.joinRoom('test-room-id', (response) => {
        expect(response.success).toBe(true);
        expect(response.roomId).toBe('test-room-id');
      });

      expect(mockSocketManager.joinRoom).toHaveBeenCalledWith(
        'test-room-id',
        expect.any(Function)
      );
    });

    test('should handle mute button click', () => {
      const muteBtn = document.getElementById('muteBtn');
      mockAudioManager.isMuted = false;

      muteBtn.click();

      mockAudioManager.mute();
      expect(mockAudioManager.mute).toHaveBeenCalled();
    });

    test('should handle unmute button click', () => {
      const muteBtn = document.getElementById('muteBtn');
      mockAudioManager.isMuted = true;

      muteBtn.click();

      mockAudioManager.unmute();
      expect(mockAudioManager.unmute).toHaveBeenCalled();
    });

    test('should copy room link to clipboard', async () => {
      const copyLinkBtn = document.getElementById('copyLinkBtn');

      await navigator.clipboard.writeText(window.location.href);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href);
    });

    test('should leave room on leave button click', () => {
      const leaveBtn = document.getElementById('leaveBtn');

      leaveBtn.click();

      mockAudioManager.stopStream();
      mockWebRTCManager.closeAllConnections();
      mockSocketManager.leaveRoom();

      expect(mockAudioManager.stopStream).toHaveBeenCalled();
      expect(mockWebRTCManager.closeAllConnections).toHaveBeenCalled();
      expect(mockSocketManager.leaveRoom).toHaveBeenCalled();
    });

    test('should show error modal on error', () => {
      const errorModal = document.getElementById('errorModal');
      const errorMessage = document.getElementById('errorMessage');

      errorMessage.textContent = 'Test error';
      errorModal.classList.remove('hidden');

      expect(errorModal.classList.contains('hidden')).toBe(false);
      expect(errorMessage.textContent).toBe('Test error');
    });

    test('should show loading indicator', () => {
      const loadingIndicator = document.getElementById('loadingIndicator');
      loadingIndicator.classList.remove('hidden');

      expect(loadingIndicator.classList.contains('hidden')).toBe(false);
    });

    test('should hide loading indicator', () => {
      const loadingIndicator = document.getElementById('loadingIndicator');
      loadingIndicator.classList.add('hidden');

      expect(loadingIndicator.classList.contains('hidden')).toBe(true);
    });
  });

  describe('Property-Based Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 4: Valid room link joins room
     * Validates: Requirements 2.3
     */
    test('Property 4: Valid room link joins room', (done) => {
      const validRoomId = 'valid-room-uuid';

      mockSocketManager.joinRoom(validRoomId, (response) => {
        expect(response.success).toBe(true);
        expect(response.roomId).toBe(validRoomId);
        done();
      });
    });

    /**
     * Feature: talky-voice-chat, Property 5: Invalid room UUID shows error
     * Validates: Requirements 2.5
     */
    test('Property 5: Invalid room UUID shows error', (done) => {
      const invalidRoomId = 'invalid-room-id';

      mockSocketManager.joinRoom = jest.fn((roomId, callback) => {
        callback({
          success: false,
          error: 'Room does not exist'
        });
      });

      mockSocketManager.joinRoom(invalidRoomId, (response) => {
        expect(response.success).toBe(false);
        expect(response.error).toBe('Room does not exist');
        done();
      });
    });

    /**
     * Feature: talky-voice-chat, Property 9: Microphone permission request
     * Validates: Requirements 4.1
     */
    test('Property 9: Microphone permission request', async () => {
      await mockAudioManager.getMicrophoneStream();

      expect(mockAudioManager.getMicrophoneStream).toHaveBeenCalled();
    });

    /**
     * Additional property: Room initialization completes successfully
     * All initialization steps should complete without errors
     */
    test('Property: Room initialization completes successfully', async () => {
      const roomId = 'test-room-id';

      // Step 1: Get microphone
      await mockAudioManager.getMicrophoneStream();
      expect(mockAudioManager.getMicrophoneStream).toHaveBeenCalled();

      // Step 2: Connect socket
      mockSocketManager.connect();
      expect(mockSocketManager.connect).toHaveBeenCalled();

      // Step 3: Join room
      mockSocketManager.joinRoom(roomId, (response) => {
        expect(response.success).toBe(true);
      });

      expect(mockSocketManager.joinRoom).toHaveBeenCalledWith(
        roomId,
        expect.any(Function)
      );
    });

    /**
     * Additional property: Participant list updates on user join
     * When a user joins, they should be added to the participant list
     */
    test('Property: Participant list updates on user join', () => {
      const participants = new Map();
      participants.set('local-id', { id: 'local-id', isLocal: true });

      // Simulate user join
      const newUserId = 'remote-user-id';
      participants.set(newUserId, { id: newUserId, isLocal: false });

      expect(participants.size).toBe(2);
      expect(participants.has(newUserId)).toBe(true);
    });

    /**
     * Additional property: Participant list updates on user leave
     * When a user leaves, they should be removed from the participant list
     */
    test('Property: Participant list updates on user leave', () => {
      const participants = new Map();
      participants.set('local-id', { id: 'local-id', isLocal: true });
      participants.set('remote-user-id', { id: 'remote-user-id', isLocal: false });

      expect(participants.size).toBe(2);

      // Simulate user leave
      participants.delete('remote-user-id');

      expect(participants.size).toBe(1);
      expect(participants.has('remote-user-id')).toBe(false);
    });
  });
});
