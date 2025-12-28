const RoomManager = require('./RoomManager');
const fc = require('fast-check');

describe('RoomManager', () => {
  let roomManager;

  beforeEach(() => {
    roomManager = new RoomManager();
  });

  describe('Unit Tests', () => {
    test('should create a room with valid UUID', () => {
      const roomId = roomManager.createRoom();
      
      // UUID v4 format validation
      expect(roomId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(roomManager.roomExists(roomId)).toBe(true);
    });

    test('should add participant to existing room', () => {
      const roomId = roomManager.createRoom();
      const result = roomManager.addParticipant(roomId, 'socket-1');
      
      expect(result).toBe(true);
      expect(roomManager.getParticipants(roomId)).toContain('socket-1');
    });

    test('should not add participant to non-existent room', () => {
      const result = roomManager.addParticipant('invalid-room-id', 'socket-1');
      
      expect(result).toBe(false);
    });

    test('should remove participant from room', () => {
      const roomId = roomManager.createRoom();
      roomManager.addParticipant(roomId, 'socket-1');
      roomManager.removeParticipant(roomId, 'socket-1');
      
      expect(roomManager.getParticipants(roomId)).not.toContain('socket-1');
    });

    test('should return empty array for non-existent room participants', () => {
      const participants = roomManager.getParticipants('invalid-room-id');
      
      expect(participants).toEqual([]);
    });

    test('should check if room is full', () => {
      const roomId = roomManager.createRoom();
      
      // Add 10 participants (max capacity)
      for (let i = 0; i < 10; i++) {
        roomManager.addParticipant(roomId, `socket-${i}`);
      }
      
      expect(roomManager.isRoomFull(roomId)).toBe(true);
    });

    test('should reject 11th participant when room is full', () => {
      const roomId = roomManager.createRoom();
      
      // Add 10 participants
      for (let i = 0; i < 10; i++) {
        roomManager.addParticipant(roomId, `socket-${i}`);
      }
      
      // Try to add 11th participant
      const result = roomManager.addParticipant(roomId, 'socket-11');
      
      expect(result).toBe(false);
      expect(roomManager.getParticipants(roomId).length).toBe(10);
    });
  });

  describe('Property-Based Tests', () => {
    /**
     * Feature: talky-voice-chat, Property 1: Room creation generates valid UUID
     * Validates: Requirements 1.2
     */
    test('Property 1: Room creation generates valid UUID', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 100 }), (numRooms) => {
          const manager = new RoomManager();
          const uuids = [];
          
          // Create N rooms
          for (let i = 0; i < numRooms; i++) {
            const uuid = manager.createRoom();
            
            // Each UUID should match UUID v4 format
            expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
            uuids.push(uuid);
          }
          
          // All UUIDs should be unique
          const uniqueUuids = new Set(uuids);
          expect(uniqueUuids.size).toBe(uuids.length);
        }),
        { numRuns: 100 }
      );
    });

    /**
     * Feature: talky-voice-chat, Property 22: Empty room cleanup
     * Validates: Requirements 7.1
     */
    test('Property 22: Empty room cleanup', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string(), { minLength: 1, maxLength: 10 }),
          (participantIds) => {
            const manager = new RoomManager();
            const roomId = manager.createRoom();
            
            // Add all participants
            participantIds.forEach(id => manager.addParticipant(roomId, id));
            expect(manager.roomExists(roomId)).toBe(true);
            
            // Remove all participants
            participantIds.forEach(id => manager.removeParticipant(roomId, id));
            
            // Room should be automatically deleted
            expect(manager.roomExists(roomId)).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Feature: talky-voice-chat, Property 8: Room capacity enforcement
     * Validates: Requirements 3.5
     */
    test('Property 8: Room capacity enforcement', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 11, max: 20 }),
          (numParticipants) => {
            const manager = new RoomManager();
            const roomId = manager.createRoom();
            
            let successCount = 0;
            
            // Try to add more than 10 participants
            for (let i = 0; i < numParticipants; i++) {
              const result = manager.addParticipant(roomId, `socket-${i}`);
              if (result) successCount++;
            }
            
            // Only first 10 should succeed
            expect(successCount).toBe(10);
            expect(manager.getParticipants(roomId).length).toBe(10);
            expect(manager.isRoomFull(roomId)).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    /**
     * Additional property: Participant list consistency
     * For any sequence of add/remove operations, the participant count should match actual participants
     */
    test('Property: Participant list consistency', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              action: fc.constantFrom('add', 'remove'),
              socketId: fc.string({ minLength: 1, maxLength: 20 })
            }),
            { minLength: 1, maxLength: 50 }
          ),
          (operations) => {
            const manager = new RoomManager();
            const roomId = manager.createRoom();
            const expectedParticipants = new Set();
            
            for (const op of operations) {
              if (op.action === 'add' && expectedParticipants.size < 10) {
                manager.addParticipant(roomId, op.socketId);
                expectedParticipants.add(op.socketId);
              } else if (op.action === 'remove') {
                manager.removeParticipant(roomId, op.socketId);
                expectedParticipants.delete(op.socketId);
              }
            }
            
            const actualParticipants = manager.getParticipants(roomId);
            
            // If room still exists (has participants)
            if (expectedParticipants.size > 0) {
              expect(actualParticipants.length).toBe(expectedParticipants.size);
              actualParticipants.forEach(p => {
                expect(expectedParticipants.has(p)).toBe(true);
              });
            } else {
              // Room should be deleted if empty
              expect(manager.roomExists(roomId)).toBe(false);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
