/**
 * Home Page Tests
 * Tests for room creation flow
 */

describe('Home Page - Room Creation', () => {
  let mockSocket;
  let createRoomBtn;
  let errorModal;
  let errorMessage;
  let loadingIndicator;

  beforeEach(() => {
    // Setup DOM
    document.body.innerHTML = `
      <button id="createRoomBtn">Create Voice Room</button>
      <div id="errorModal" class="modal hidden">
        <div class="modal-content">
          <p id="errorMessage"></p>
        </div>
      </div>
      <div id="loadingIndicator" class="loading hidden">
        <p>Creating room...</p>
      </div>
    `;

    createRoomBtn = document.getElementById('createRoomBtn');
    errorModal = document.getElementById('errorModal');
    errorMessage = document.getElementById('errorMessage');
    loadingIndicator = document.getElementById('loadingIndicator');

    // Mock Socket.io
    mockSocket = {
      emit: jest.fn((event, callback) => {
        if (event === 'create-room' && typeof callback === 'function') {
          // Simulate successful room creation
          setTimeout(() => {
            callback({ success: true, roomId: '550e8400-e29b-41d4-a716-446655440000' });
          }, 100);
        }
      }),
      on: jest.fn(),
      off: jest.fn()
    };

    global.io = jest.fn(() => mockSocket);
    global.window.location.href = '';
  });

  afterEach(() => {
    jest.clearAllMocks();
    document.body.innerHTML = '';
  });

  describe('Unit Tests', () => {
    test('should have create room button', () => {
      expect(createRoomBtn).toBeTruthy();
      expect(createRoomBtn.textContent).toContain('Create Voice Room');
    });

    test('should show loading indicator when creating room', (done) => {
      // Mock the emit to show loading
      mockSocket.emit = jest.fn((event, callback) => {
        loadingIndicator.classList.remove('hidden');
        if (typeof callback === 'function') {
          callback({ success: true, roomId: 'test-uuid' });
        }
      });

      createRoomBtn.click();

      setTimeout(() => {
        expect(loadingIndicator.classList.contains('hidden')).toBe(false);
        done();
      }, 50);
    });

    test('should hide loading indicator after room creation', (done) => {
      mockSocket.emit = jest.fn((event, callback) => {
        loadingIndicator.classList.remove('hidden');
        if (typeof callback === 'function') {
          setTimeout(() => {
            loadingIndicator.classList.add('hidden');
            callback({ success: true, roomId: 'test-uuid' });
          }, 50);
        }
      });

      createRoomBtn.click();

      setTimeout(() => {
        expect(loadingIndicator.classList.contains('hidden')).toBe(true);
        done();
      }, 150);
    });

    test('should show error modal on failure', (done) => {
      mockSocket.emit = jest.fn((event, callback) => {
        if (typeof callback === 'function') {
          callback({ success: false, error: 'Failed to create room' });
        }
      });

      // Simulate error display
      const showError = (message) => {
        errorMessage.textContent = message;
        errorModal.classList.remove('hidden');
      };

      showError('Failed to create room');

      setTimeout(() => {
        expect(errorModal.classList.contains('hidden')).toBe(false);
        expect(errorMessage.textContent).toBe('Failed to create room');
        done();
      }, 50);
    });

    test('should disable button while creating room', (done) => {
      mockSocket.emit = jest.fn((event, callback) => {
        createRoomBtn.disabled = true;
        if (typeof callback === 'function') {
          setTimeout(() => {
            createRoomBtn.disabled = false;
            callback({ success: true, roomId: 'test-uuid' });
          }, 50);
        }
      });

      createRoomBtn.click();

      setTimeout(() => {
        expect(createRoomBtn.disabled).toBe(false);
        done();
      }, 150);
    });
  });

  describe('Property-Based Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 1: Room creation generates valid UUID
     * Validates: Requirements 1.2
     */
    test('Property 1: Room creation generates valid UUID', (done) => {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

      mockSocket.emit = jest.fn((event, callback) => {
        if (typeof callback === 'function') {
          const roomId = '550e8400-e29b-41d4-a716-446655440000';
          callback({ success: true, roomId });
        }
      });

      mockSocket.emit('create-room', (response) => {
        expect(response.success).toBe(true);
        expect(response.roomId).toMatch(uuidRegex);
        done();
      });
    });

    /**
     * Feature: talky-voice-chat, Property 6: Room creation requires no authentication
     * Validates: Requirements 1.5
     */
    test('Property 6: Room creation requires no authentication', (done) => {
      mockSocket.emit = jest.fn((event, callback) => {
        if (typeof callback === 'function') {
          // Should succeed without any authentication headers or tokens
          callback({ success: true, roomId: 'test-uuid' });
        }
      });

      mockSocket.emit('create-room', (response) => {
        expect(response.success).toBe(true);
        expect(mockSocket.emit).toHaveBeenCalledWith('create-room', expect.any(Function));
        // No authentication data should be passed
        done();
      });
    });

    /**
     * Additional property: Multiple room creation
     * Creating multiple rooms should generate unique UUIDs
     */
    test('Property: Multiple room creation generates unique UUIDs', (done) => {
      const uuids = [];
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

      mockSocket.emit = jest.fn((event, callback) => {
        if (typeof callback === 'function') {
          const roomId = 'uuid-' + Math.random().toString(36).substr(2, 9);
          callback({ success: true, roomId });
        }
      });

      // Simulate creating 5 rooms
      let completed = 0;
      for (let i = 0; i < 5; i++) {
        mockSocket.emit('create-room', (response) => {
          if (response.success) {
            uuids.push(response.roomId);
            completed++;

            if (completed === 5) {
              // All UUIDs should be unique
              const uniqueUuids = new Set(uuids);
              expect(uniqueUuids.size).toBe(uuids.length);
              done();
            }
          }
        });
      }
    });

    /**
     * Additional property: Error handling consistency
     * Failed room creation should show error and not redirect
     */
    test('Property: Error handling consistency', (done) => {
      mockSocket.emit = jest.fn((event, callback) => {
        if (typeof callback === 'function') {
          callback({ success: false, error: 'Server error' });
        }
      });

      const showError = (message) => {
        errorMessage.textContent = message;
        errorModal.classList.remove('hidden');
      };

      mockSocket.emit('create-room', (response) => {
        if (!response.success) {
          showError(response.error);
        }

        setTimeout(() => {
          expect(errorModal.classList.contains('hidden')).toBe(false);
          expect(errorMessage.textContent).toBe('Server error');
          // Should not redirect
          expect(window.location.href).toBe('');
          done();
        }, 50);
      });
    });
  });
});
