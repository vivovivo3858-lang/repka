const { v4: uuidv4 } = require('uuid');

/**
 * RoomManager - Manages voice chat rooms in memory
 * 
 * Responsibilities:
 * - Create new rooms with unique UUIDs
 * - Add/remove participants from rooms
 * - Track room state and participant count
 * - Automatically cleanup empty rooms
 * - Enforce room capacity limits (max 10 participants)
 */
class RoomManager {
  constructor() {
    // In-memory storage: Map<roomId, Room>
    // Room structure: { id: string, participants: Set<socketId>, createdAt: Date }
    this.rooms = new Map();
    this.MAX_PARTICIPANTS = 10;
  }

  /**
   * Create a new room with a unique UUID v4 identifier
   * @returns {string} The generated room UUID
   */
  createRoom() {
    const roomId = uuidv4();
    
    this.rooms.set(roomId, {
      id: roomId,
      participants: new Set(),
      createdAt: new Date()
    });

    console.log(`[RoomManager] Room created: ${roomId}`);
    return roomId;
  }

  /**
   * Add a participant to a room
   * @param {string} roomId - The room UUID
   * @param {string} socketId - The participant's socket ID
   * @returns {boolean} True if added successfully, false if room doesn't exist or is full
   */
  addParticipant(roomId, socketId) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      console.log(`[RoomManager] Cannot add participant: Room ${roomId} does not exist`);
      return false;
    }

    if (room.participants.size >= this.MAX_PARTICIPANTS) {
      console.log(`[RoomManager] Cannot add participant: Room ${roomId} is full (${this.MAX_PARTICIPANTS}/${this.MAX_PARTICIPANTS})`);
      return false;
    }

    room.participants.add(socketId);
    console.log(`[RoomManager] Participant ${socketId} added to room ${roomId} (${room.participants.size}/${this.MAX_PARTICIPANTS})`);
    return true;
  }

  /**
   * Remove a participant from a room
   * @param {string} roomId - The room UUID
   * @param {string} socketId - The participant's socket ID
   */
  removeParticipant(roomId, socketId) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      console.log(`[RoomManager] Cannot remove participant: Room ${roomId} does not exist`);
      return;
    }

    room.participants.delete(socketId);
    console.log(`[RoomManager] Participant ${socketId} removed from room ${roomId} (${room.participants.size}/${this.MAX_PARTICIPANTS})`);

    // Cleanup empty room
    this.cleanupRoom(roomId);
  }

  /**
   * Get all participants in a room
   * @param {string} roomId - The room UUID
   * @returns {Array<string>} Array of participant socket IDs, or empty array if room doesn't exist
   */
  getParticipants(roomId) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      return [];
    }

    return Array.from(room.participants);
  }

  /**
   * Check if a room exists
   * @param {string} roomId - The room UUID
   * @returns {boolean} True if room exists
   */
  roomExists(roomId) {
    return this.rooms.has(roomId);
  }

  /**
   * Check if a room is at maximum capacity
   * @param {string} roomId - The room UUID
   * @returns {boolean} True if room is full
   */
  isRoomFull(roomId) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      return false;
    }

    return room.participants.size >= this.MAX_PARTICIPANTS;
  }

  /**
   * Delete a room if it's empty
   * @param {string} roomId - The room UUID
   */
  cleanupRoom(roomId) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      return;
    }

    if (room.participants.size === 0) {
      this.rooms.delete(roomId);
      console.log(`[RoomManager] Room ${roomId} deleted (empty)`);
    }
  }

  /**
   * Get total number of active rooms
   * @returns {number} Number of rooms
   */
  getRoomCount() {
    return this.rooms.size;
  }

  /**
   * Get room information for debugging
   * @param {string} roomId - The room UUID
   * @returns {Object|null} Room info or null if doesn't exist
   */
  getRoomInfo(roomId) {
    const room = this.rooms.get(roomId);
    
    if (!room) {
      return null;
    }

    return {
      id: room.id,
      participantCount: room.participants.size,
      participants: Array.from(room.participants),
      createdAt: room.createdAt,
      isFull: room.participants.size >= this.MAX_PARTICIPANTS
    };
  }
}

module.exports = RoomManager;
