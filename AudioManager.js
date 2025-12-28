/**
 * AudioManager - Manages microphone access and audio streams
 * 
 * Responsibilities:
 * - Request and manage microphone permissions
 * - Handle mute/unmute functionality
 * - Manage local audio stream
 * - Track microphone state
 */
class AudioManager {
  constructor() {
    this.localStream = null;
    this.isMuted = false;
    this.audioTracks = [];
    this.isActive = false;
    this.audioContext = null;
    this.analyser = null;
    this.dataArray = null;
    this.onActivityChange = null;
    this.activityThreshold = 30;
  }

  /**
   * Request microphone access and get audio stream
   * @returns {Promise<MediaStream>} The local audio stream
   * @throws {Error} If microphone access is denied or unavailable
   */
  async getMicrophoneStream() {
    try {
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('getUserMedia is not supported in this browser');
      }

      // Request microphone access
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });

      // Store audio tracks for later manipulation
      this.audioTracks = this.localStream.getAudioTracks();

      console.log('[AudioManager] Microphone stream acquired');
      return this.localStream;

    } catch (error) {
      console.error('[AudioManager] Error getting microphone stream:', error);

      // Provide specific error messages
      if (error.name === 'NotAllowedError') {
        throw new Error('Microphone permission denied. Please enable microphone access in your browser settings.');
      } else if (error.name === 'NotFoundError') {
        throw new Error('No microphone device found. Please connect a microphone.');
      } else if (error.name === 'NotReadableError') {
        throw new Error('Microphone is already in use by another application.');
      } else {
        throw new Error('Failed to access microphone: ' + error.message);
      }
    }
  }

  /**
   * Initialize audio activity detector
   */
  initActivityDetector() {
    try {
      if (!this.localStream) {
        console.warn('[AudioManager] Cannot init detector: no active stream');
        return;
      }

      // Create audio context
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.audioContext = new AudioContext();

      // Create analyser
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;

      // Create source from stream
      const source = this.audioContext.createMediaStreamSource(this.localStream);
      source.connect(this.analyser);

      // Initialize data array
      const bufferLength = this.analyser.frequencyBinCount;
      this.dataArray = new Uint8Array(bufferLength);

      // Start monitoring
      this.monitorActivity();

      console.log('[AudioManager] Activity detector initialized');
    } catch (error) {
      console.error('[AudioManager] Error initializing activity detector:', error);
    }
  }

  /**
   * Monitor audio activity
   */
  monitorActivity() {
    if (!this.analyser || !this.dataArray) return;

    const checkActivity = () => {
      this.analyser.getByteFrequencyData(this.dataArray);

      // Calculate average frequency
      let sum = 0;
      for (let i = 0; i < this.dataArray.length; i++) {
        sum += this.dataArray[i];
      }
      const average = sum / this.dataArray.length;

      // Determine if active
      const wasActive = this.isActive;
      this.isActive = average > this.activityThreshold && !this.isMuted;

      // Notify if state changed
      if (wasActive !== this.isActive && this.onActivityChange) {
        this.onActivityChange(this.isActive);
      }

      requestAnimationFrame(checkActivity);
    };

    checkActivity();
  }

  /**
   * Set activity change callback
   */
  setOnActivityChange(callback) {
    this.onActivityChange = callback;
  }

  /**
   * Get current activity state
   */
  getActivityState() {
    return this.isActive;
  }
  mute() {
    if (!this.localStream) {
      console.warn('[AudioManager] Cannot mute: no active stream');
      return;
    }

    this.audioTracks.forEach(track => {
      track.enabled = false;
    });

    this.isMuted = true;
    console.log('[AudioManager] Microphone muted');
  }

  /**
   * Unmute the local microphone
   */
  unmute() {
    if (!this.localStream) {
      console.warn('[AudioManager] Cannot unmute: no active stream');
      return;
    }

    this.audioTracks.forEach(track => {
      track.enabled = true;
    });

    this.isMuted = false;
    console.log('[AudioManager] Microphone unmuted');
  }

  /**
   * Check if microphone is muted
   * @returns {boolean} True if muted
   */
  isMuted() {
    return this.isMuted;
  }

  /**
   * Get the local audio stream
   * @returns {MediaStream|null} The local stream or null if not initialized
   */
  getLocalStream() {
    return this.localStream;
  }

  /**
   * Stop all audio tracks and release microphone
   */
  stopStream() {
    if (!this.localStream) {
      console.warn('[AudioManager] No active stream to stop');
      return;
    }

    this.audioTracks.forEach(track => {
      track.stop();
    });

    this.localStream = null;
    this.audioTracks = [];
    this.isMuted = false;

    console.log('[AudioManager] Audio stream stopped and microphone released');
  }

  /**
   * Get audio track state
   * @returns {Object} Object with track states
   */
  getTrackState() {
    return {
      enabled: this.audioTracks.length > 0 && this.audioTracks[0].enabled,
      muted: this.isMuted,
      trackCount: this.audioTracks.length
    };
  }
}
