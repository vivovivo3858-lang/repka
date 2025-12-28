/**
 * AudioManager Tests
 * Tests for microphone management and audio stream handling
 */

describe('AudioManager', () => {
  let audioManager;
  let mockStream;
  let mockAudioTrack;

  beforeEach(() => {
    audioManager = new AudioManager();

    // Mock MediaStream and audio track
    mockAudioTrack = {
      enabled: true,
      stop: jest.fn()
    };

    mockStream = {
      getAudioTracks: jest.fn(() => [mockAudioTrack]),
      getTracks: jest.fn(() => [mockAudioTrack])
    };

    // Mock navigator.mediaDevices.getUserMedia
    global.navigator.mediaDevices = {
      getUserMedia: jest.fn()
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Unit Tests', () => {
    test('should initialize with no stream', () => {
      expect(audioManager.localStream).toBeNull();
      expect(audioManager.isMuted).toBe(false);
      expect(audioManager.audioTracks).toEqual([]);
    });

    test('should get microphone stream successfully', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);

      const stream = await audioManager.getMicrophoneStream();

      expect(stream).toBe(mockStream);
      expect(audioManager.localStream).toBe(mockStream);
      expect(audioManager.audioTracks).toEqual([mockAudioTrack]);
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });
    });

    test('should handle permission denied error', async () => {
      const error = new Error('Permission denied');
      error.name = 'NotAllowedError';
      navigator.mediaDevices.getUserMedia.mockRejectedValue(error);

      await expect(audioManager.getMicrophoneStream()).rejects.toThrow(
        'Microphone permission denied'
      );
    });

    test('should handle device not found error', async () => {
      const error = new Error('Device not found');
      error.name = 'NotFoundError';
      navigator.mediaDevices.getUserMedia.mockRejectedValue(error);

      await expect(audioManager.getMicrophoneStream()).rejects.toThrow(
        'No microphone device found'
      );
    });

    test('should mute microphone', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);
      await audioManager.getMicrophoneStream();

      audioManager.mute();

      expect(mockAudioTrack.enabled).toBe(false);
      expect(audioManager.isMuted).toBe(true);
    });

    test('should unmute microphone', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);
      await audioManager.getMicrophoneStream();

      audioManager.mute();
      expect(audioManager.isMuted).toBe(true);

      audioManager.unmute();

      expect(mockAudioTrack.enabled).toBe(true);
      expect(audioManager.isMuted).toBe(false);
    });

    test('should stop stream and release microphone', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);
      await audioManager.getMicrophoneStream();

      audioManager.stopStream();

      expect(mockAudioTrack.stop).toHaveBeenCalled();
      expect(audioManager.localStream).toBeNull();
      expect(audioManager.audioTracks).toEqual([]);
      expect(audioManager.isMuted).toBe(false);
    });

    test('should get local stream', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);
      await audioManager.getMicrophoneStream();

      const stream = audioManager.getLocalStream();

      expect(stream).toBe(mockStream);
    });

    test('should return null for local stream when not initialized', () => {
      const stream = audioManager.getLocalStream();

      expect(stream).toBeNull();
    });

    test('should handle mute without active stream', () => {
      // Should not throw
      expect(() => audioManager.mute()).not.toThrow();
      expect(audioManager.isMuted).toBe(false);
    });

    test('should handle unmute without active stream', () => {
      // Should not throw
      expect(() => audioManager.unmute()).not.toThrow();
      expect(audioManager.isMuted).toBe(false);
    });
  });

  describe('Property-Based Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 10: Mute stops audio transmission
     * Validates: Requirements 4.3
     */
    test('Property 10: Mute stops audio transmission', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);

      // Get microphone stream
      await audioManager.getMicrophoneStream();
      expect(mockAudioTrack.enabled).toBe(true);

      // Mute should disable audio track
      audioManager.mute();
      expect(mockAudioTrack.enabled).toBe(false);
      expect(audioManager.isMuted).toBe(true);
    });

    /**
     * Feature: talky-voice-chat, Property 11: Unmute resumes audio transmission
     * Validates: Requirements 4.4
     */
    test('Property 11: Unmute resumes audio transmission', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);

      // Get microphone stream and mute
      await audioManager.getMicrophoneStream();
      audioManager.mute();
      expect(mockAudioTrack.enabled).toBe(false);

      // Unmute should enable audio track
      audioManager.unmute();
      expect(mockAudioTrack.enabled).toBe(true);
      expect(audioManager.isMuted).toBe(false);
    });

    /**
     * Feature: talky-voice-chat, Property 20: Leave releases microphone
     * Validates: Requirements 6.4
     */
    test('Property 20: Leave releases microphone', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);

      // Get microphone stream
      await audioManager.getMicrophoneStream();
      expect(audioManager.localStream).not.toBeNull();

      // Stop stream (simulating leave)
      audioManager.stopStream();

      // Microphone should be released
      expect(audioManager.localStream).toBeNull();
      expect(audioManager.audioTracks).toEqual([]);
      expect(mockAudioTrack.stop).toHaveBeenCalled();
    });

    /**
     * Additional property: Mute state consistency
     * For any sequence of mute/unmute operations, final state should match last operation
     */
    test('Property: Mute state consistency', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);
      await audioManager.getMicrophoneStream();

      // Test sequence: mute -> unmute -> mute
      audioManager.mute();
      expect(audioManager.isMuted).toBe(true);
      expect(mockAudioTrack.enabled).toBe(false);

      audioManager.unmute();
      expect(audioManager.isMuted).toBe(false);
      expect(mockAudioTrack.enabled).toBe(true);

      audioManager.mute();
      expect(audioManager.isMuted).toBe(true);
      expect(mockAudioTrack.enabled).toBe(false);

      // Final state should be muted
      expect(audioManager.isMuted).toBe(true);
    });

    /**
     * Additional property: Multiple mute/unmute operations
     * Calling mute multiple times should keep audio disabled
     * Calling unmute multiple times should keep audio enabled
     */
    test('Property: Idempotent mute/unmute operations', async () => {
      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);
      await audioManager.getMicrophoneStream();

      // Multiple mutes should result in disabled audio
      audioManager.mute();
      audioManager.mute();
      audioManager.mute();
      expect(mockAudioTrack.enabled).toBe(false);
      expect(audioManager.isMuted).toBe(true);

      // Multiple unmutes should result in enabled audio
      audioManager.unmute();
      audioManager.unmute();
      audioManager.unmute();
      expect(mockAudioTrack.enabled).toBe(true);
      expect(audioManager.isMuted).toBe(false);
    });
  });
});
