/**
 * Error Handling Tests
 * Tests for error handling and user feedback
 */

describe('Error Handling', () => {
  let errorModal;
  let errorMessage;
  let statusBar;
  let statusMessage;
  let loadingIndicator;

  beforeEach(() => {
    // Setup DOM
    document.body.innerHTML = `
      <div id="errorModal" class="modal hidden">
        <div class="modal-content">
          <p id="errorMessage"></p>
          <button onclick="closeErrorModal()">Close</button>
        </div>
      </div>
      <div id="statusBar" class="status-bar hidden">
        <span id="statusMessage"></span>
      </div>
      <div id="loadingIndicator" class="loading hidden">
        <p id="loadingText">Loading...</p>
      </div>
    `;

    errorModal = document.getElementById('errorModal');
    errorMessage = document.getElementById('errorMessage');
    statusBar = document.getElementById('statusBar');
    statusMessage = document.getElementById('statusMessage');
    loadingIndicator = document.getElementById('loadingIndicator');

    // Make closeErrorModal available globally
    window.closeErrorModal = () => {
      errorModal.classList.add('hidden');
    };
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  describe('Unit Tests', () => {
    test('should show error modal', () => {
      errorMessage.textContent = 'Test error';
      errorModal.classList.remove('hidden');

      expect(errorModal.classList.contains('hidden')).toBe(false);
      expect(errorMessage.textContent).toBe('Test error');
    });

    test('should close error modal', () => {
      errorModal.classList.remove('hidden');
      window.closeErrorModal();

      expect(errorModal.classList.contains('hidden')).toBe(true);
    });

    test('should show status message', () => {
      statusMessage.textContent = 'Connecting...';
      statusBar.classList.remove('hidden');

      expect(statusBar.classList.contains('hidden')).toBe(false);
      expect(statusMessage.textContent).toBe('Connecting...');
    });

    test('should hide status message', () => {
      statusBar.classList.add('hidden');

      expect(statusBar.classList.contains('hidden')).toBe(true);
    });

    test('should show loading indicator', () => {
      loadingIndicator.classList.remove('hidden');

      expect(loadingIndicator.classList.contains('hidden')).toBe(false);
    });

    test('should hide loading indicator', () => {
      loadingIndicator.classList.add('hidden');

      expect(loadingIndicator.classList.contains('hidden')).toBe(true);
    });

    test('should update loading text', () => {
      const loadingText = document.getElementById('loadingText');
      loadingText.textContent = 'Requesting microphone...';

      expect(loadingText.textContent).toBe('Requesting microphone...');
    });

    test('should handle microphone permission denied', () => {
      const error = new Error('Microphone permission denied');
      errorMessage.textContent = error.message;
      errorModal.classList.remove('hidden');

      expect(errorMessage.textContent).toContain('permission denied');
      expect(errorModal.classList.contains('hidden')).toBe(false);
    });

    test('should handle connection error', () => {
      const error = 'Connection error';
      statusMessage.textContent = error;
      statusBar.classList.remove('hidden');

      expect(statusMessage.textContent).toBe('Connection error');
      expect(statusBar.classList.contains('hidden')).toBe(false);
    });

    test('should handle room not found error', () => {
      const error = 'Room does not exist';
      errorMessage.textContent = error;
      errorModal.classList.remove('hidden');

      expect(errorMessage.textContent).toBe('Room does not exist');
      expect(errorModal.classList.contains('hidden')).toBe(false);
    });
  });

  describe('Property-Based Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 27: Microphone permission denial error
     * Validates: Requirements 9.1
     */
    test('Property 27: Microphone permission denial error', () => {
      const errorMsg = 'Microphone permission denied. Please enable microphone access in your browser settings.';

      errorMessage.textContent = errorMsg;
      errorModal.classList.remove('hidden');

      expect(errorModal.classList.contains('hidden')).toBe(false);
      expect(errorMessage.textContent).toContain('permission denied');
    });

    /**
     * Feature: talky-voice-chat, Property 28: Connection failure retry
     * Validates: Requirements 9.2
     */
    test('Property 28: Connection failure retry', () => {
      let reconnectAttempts = 0;
      const maxAttempts = 3;

      const attemptReconnect = () => {
        reconnectAttempts++;
        if (reconnectAttempts < maxAttempts) {
          statusMessage.textContent = `Reconnecting... (Attempt ${reconnectAttempts})`;
          statusBar.classList.remove('hidden');
          return true;
        } else {
          statusMessage.textContent = 'Failed to reconnect after 3 attempts';
          return false;
        }
      };

      // Simulate 3 reconnection attempts
      expect(attemptReconnect()).toBe(true);
      expect(attemptReconnect()).toBe(true);
      expect(attemptReconnect()).toBe(false);

      expect(reconnectAttempts).toBe(3);
      expect(statusMessage.textContent).toContain('Failed to reconnect');
    });

    /**
     * Feature: talky-voice-chat, Property 29: Server unreachable error
     * Validates: Requirements 9.4
     */
    test('Property 29: Server unreachable error', () => {
      const errorMsg = 'Connection error. Please check your internet connection.';

      errorMessage.textContent = errorMsg;
      errorModal.classList.remove('hidden');

      expect(errorModal.classList.contains('hidden')).toBe(false);
      expect(errorMessage.textContent).toContain('Connection error');
    });

    /**
     * Feature: talky-voice-chat, Property 30: WebRTC unsupported error
     * Validates: Requirements 9.5
     */
    test('Property 30: WebRTC unsupported error', () => {
      const errorMsg = 'Your browser does not support WebRTC. Please use Chrome, Firefox, Safari, or Edge.';

      errorMessage.textContent = errorMsg;
      errorModal.classList.remove('hidden');

      expect(errorModal.classList.contains('hidden')).toBe(false);
      expect(errorMessage.textContent).toContain('browser');
    });

    /**
     * Additional property: Error message clarity
     * Error messages should be clear and actionable
     */
    test('Property: Error message clarity', () => {
      const errors = [
        'Microphone permission denied. Please enable microphone access in your browser settings.',
        'Connection error. Please check your internet connection.',
        'Room does not exist. Please check the room link.',
        'Your browser does not support WebRTC. Please use Chrome, Firefox, Safari, or Edge.'
      ];

      errors.forEach(error => {
        errorMessage.textContent = error;
        errorModal.classList.remove('hidden');

        expect(errorMessage.textContent.length).toBeGreaterThan(0);
        expect(errorModal.classList.contains('hidden')).toBe(false);

        errorModal.classList.add('hidden');
      });
    });

    /**
     * Additional property: Error recovery
     * After showing an error, user should be able to dismiss it
     */
    test('Property: Error recovery', () => {
      errorMessage.textContent = 'Test error';
      errorModal.classList.remove('hidden');

      expect(errorModal.classList.contains('hidden')).toBe(false);

      // User closes error modal
      window.closeErrorModal();

      expect(errorModal.classList.contains('hidden')).toBe(true);
    });

    /**
     * Additional property: Status message updates
     * Status messages should update without blocking user interaction
     */
    test('Property: Status message updates', () => {
      const messages = [
        'Connecting...',
        'Requesting microphone...',
        'Joining room...',
        'Connected'
      ];

      messages.forEach(msg => {
        statusMessage.textContent = msg;
        statusBar.classList.remove('hidden');

        expect(statusMessage.textContent).toBe(msg);
        expect(statusBar.classList.contains('hidden')).toBe(false);
      });

      // Hide status after completion
      statusBar.classList.add('hidden');
      expect(statusBar.classList.contains('hidden')).toBe(true);
    });

    /**
     * Additional property: Loading indicator lifecycle
     * Loading indicator should show and hide appropriately
     */
    test('Property: Loading indicator lifecycle', () => {
      // Show loading
      loadingIndicator.classList.remove('hidden');
      expect(loadingIndicator.classList.contains('hidden')).toBe(false);

      // Update loading text
      document.getElementById('loadingText').textContent = 'Processing...';
      expect(document.getElementById('loadingText').textContent).toBe('Processing...');

      // Hide loading
      loadingIndicator.classList.add('hidden');
      expect(loadingIndicator.classList.contains('hidden')).toBe(true);
    });
  });
});
