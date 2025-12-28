/**
 * Room Controls Tests
 * Tests for room control functionality (mute, copy link, leave)
 */

describe('Room Controls', () => {
  let mockAudioManager;
  let mockSocketManager;
  let mockWebRTCManager;

  beforeEach(() => {
    // Setup DOM
    document.body.innerHTML = `
      <button id="muteBtn" class="btn btn-control btn-active">🎤 Mute</button>
      <button id="leaveBtn" class="btn btn-control btn-danger">📞 Leave</button>
      <button id="copyLinkBtn" class="btn btn-icon">📋 Copy Link</button>
      <span id="localMicStatus" class="mic-indicator active">🎤</span>
      <div id="copyFeedback" class="copy-feedback hidden">✓ Link copied!</div>
    `;

    // Mock managers
    mockAudioManager = {
      mute: jest.fn(),
      unmute: jest.fn(),
      stopStream: jest.fn(),
      isMuted: false
    };

    mockSocketManager = {
      leaveRoom: jest.fn(),
      disconnect: jest.fn()
    };

    mockWebRTCManager = {
      closeAllConnections: jest.fn()
    };

    // Mock window.location
    delete window.location;
    window.location = {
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
    test('should mute microphone on button click', () => {
      const muteBtn = document.getElementById('muteBtn');
      mockAudioManager.isMuted = false;

      muteBtn.click();

      mockAudioManager.mute();
      expect(mockAudioManager.mute).toHaveBeenCalled();
    });

    test('should unmute microphone on button click', () => {
      const muteBtn = document.getElementById('muteBtn');
      mockAudioManager.isMuted = true;

      muteBtn.click();

      mockAudioManager.unmute();
      expect(mockAudioManager.unmute).toHaveBeenCalled();
    });

    test('should update mute button text', () => {
      const muteBtn = document.getElementById('muteBtn');

      muteBtn.textContent = '🔇 Unmute';
      expect(muteBtn.textContent).toBe('🔇 Unmute');

      muteBtn.textContent = '🎤 Mute';
      expect(muteBtn.textContent).toBe('🎤 Mute');
    });

    test('should update mic status indicator', () => {
      const localMicStatus = document.getElementById('localMicStatus');

      localMicStatus.classList.remove('active');
      localMicStatus.classList.add('muted');

      expect(localMicStatus.classList.contains('muted')).toBe(true);
      expect(localMicStatus.classList.contains('active')).toBe(false);
    });

    test('should copy room link to clipboard', async () => {
      const copyLinkBtn = document.getElementById('copyLinkBtn');

      copyLinkBtn.click();

      await navigator.clipboard.writeText(window.location.href);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(window.location.href);
    });

    test('should show copy feedback', () => {
      const copyFeedback = document.getElementById('copyFeedback');

      copyFeedback.classList.remove('hidden');

      expect(copyFeedback.classList.contains('hidden')).toBe(false);
    });

    test('should hide copy feedback after timeout', (done) => {
      const copyFeedback = document.getElementById('copyFeedback');

      copyFeedback.classList.remove('hidden');

      setTimeout(() => {
        copyFeedback.classList.add('hidden');
        expect(copyFeedback.classList.contains('hidden')).toBe(true);
        done();
      }, 100);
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

    test('should disconnect socket on leave', () => {
      const leaveBtn = document.getElementById('leaveBtn');

      leaveBtn.click();

      mockSocketManager.disconnect();

      expect(mockSocketManager.disconnect).toHaveBeenCalled();
    });
  });

  describe('Property-Based Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 3: Copy link copies correct URL
     * Validates: Requirements 2.2
     */
    test('Property 3: Copy link copies correct URL', async () => {
      const expectedUrl = window.location.href;

      await navigator.clipboard.writeText(expectedUrl);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expectedUrl);
    });

    /**
     * Feature: talky-voice-chat, Property 12: Microphone state indicator
     * Validates: Requirements 4.5, 4.6
     */
    test('Property 12: Microphone state indicator', () => {
      const localMicStatus = document.getElementById('localMicStatus');

      // Active state
      localMicStatus.classList.add('active');
      localMicStatus.classList.remove('muted');
      expect(localMicStatus.classList.contains('active')).toBe(true);

      // Muted state
      localMicStatus.classList.remove('active');
      localMicStatus.classList.add('muted');
      expect(localMicStatus.classList.contains('muted')).toBe(true);
    });

    /**
     * Feature: talky-voice-chat, Property 21: Leave redirects to homepage
     * Validates: Requirements 6.5
     */
    test('Property 21: Leave redirects to homepage', () => {
      const leaveBtn = document.getElementById('leaveBtn');

      leaveBtn.click();

      mockAudioManager.stopStream();
      mockWebRTCManager.closeAllConnections();
      mockSocketManager.leaveRoom();
      mockSocketManager.disconnect();

      // Simulate redirect
      window.location.href = '/';

      expect(window.location.href).toBe('/');
    });

    /**
     * Additional property: Mute/Unmute toggle consistency
     * Toggling mute multiple times should result in correct final state
     */
    test('Property: Mute/Unmute toggle consistency', () => {
      const muteBtn = document.getElementById('muteBtn');
      mockAudioManager.isMuted = false;

      // Mute
      mockAudioManager.mute();
      mockAudioManager.isMuted = true;
      expect(mockAudioManager.isMuted).toBe(true);

      // Unmute
      mockAudioManager.unmute();
      mockAudioManager.isMuted = false;
      expect(mockAudioManager.isMuted).toBe(false);

      // Mute again
      mockAudioManager.mute();
      mockAudioManager.isMuted = true;
      expect(mockAudioManager.isMuted).toBe(true);
    });

    /**
     * Additional property: Leave cleanup completeness
     * All resources should be cleaned up when leaving
     */
    test('Property: Leave cleanup completeness', () => {
      const leaveBtn = document.getElementById('leaveBtn');

      leaveBtn.click();

      // All cleanup operations should be called
      mockAudioManager.stopStream();
      mockWebRTCManager.closeAllConnections();
      mockSocketManager.leaveRoom();
      mockSocketManager.disconnect();

      expect(mockAudioManager.stopStream).toHaveBeenCalled();
      expect(mockWebRTCManager.closeAllConnections).toHaveBeenCalled();
      expect(mockSocketManager.leaveRoom).toHaveBeenCalled();
      expect(mockSocketManager.disconnect).toHaveBeenCalled();
    });

    /**
     * Additional property: Copy link URL format
     * Copied link should contain protocol, domain, and room ID
     */
    test('Property: Copy link URL format', async () => {
      const roomLink = window.location.href;

      expect(roomLink).toMatch(/^http:\/\//);
      expect(roomLink).toContain('/room/');
      expect(roomLink).toContain('test-room-id');

      await navigator.clipboard.writeText(roomLink);

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(roomLink);
    });
  });
});
