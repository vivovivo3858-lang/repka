require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const RoomManager = require('./RoomManager');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? false : '*',
    methods: ['GET', 'POST']
  }
});

// Initialize RoomManager
const roomManager = new RoomManager();

// Middleware
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/room/:roomId', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/room.html'));
});

// Socket.io event handlers
io.on('connection', (socket) => {
  console.log(`[Socket.io] User connected: ${socket.id}`);

  /**
   * Create a new room
   * Emits: room-created with roomId
   */
  socket.on('create-room', (callback) => {
    try {
      const roomId = roomManager.createRoom();
      console.log(`[Socket.io] Room created: ${roomId}`);
      
      if (callback && typeof callback === 'function') {
        callback({ success: true, roomId });
      }
    } catch (error) {
      console.error('[Socket.io] Error creating room:', error);
      if (callback && typeof callback === 'function') {
        callback({ success: false, error: 'Failed to create room' });
      }
    }
  });

  /**
   * Join an existing room
   * Expects: { roomId: string }
   * Emits: room-joined with participants list, or room-error
   */
  socket.on('join-room', (data, callback) => {
    try {
      const { roomId } = data;

      // Validate room exists
      if (!roomManager.roomExists(roomId)) {
        console.log(`[Socket.io] Join failed: Room ${roomId} does not exist`);
        if (callback && typeof callback === 'function') {
          callback({ success: false, error: 'Room does not exist' });
        }
        socket.emit('room-error', { message: 'Room does not exist' });
        return;
      }

      // Check if room is full
      if (roomManager.isRoomFull(roomId)) {
        console.log(`[Socket.io] Join failed: Room ${roomId} is full`);
        if (callback && typeof callback === 'function') {
          callback({ success: false, error: 'Room is full' });
        }
        socket.emit('room-error', { message: 'Room is full' });
        return;
      }

      // Add participant to room
      const added = roomManager.addParticipant(roomId, socket.id);
      if (!added) {
        console.log(`[Socket.io] Join failed: Could not add participant to room ${roomId}`);
        if (callback && typeof callback === 'function') {
          callback({ success: false, error: 'Could not join room' });
        }
        socket.emit('room-error', { message: 'Could not join room' });
        return;
      }

      // Join socket to room namespace
      socket.join(roomId);
      socket.roomId = roomId;

      // Get current participants
      const participants = roomManager.getParticipants(roomId);
      const otherParticipants = participants.filter(id => id !== socket.id);

      console.log(`[Socket.io] User ${socket.id} joined room ${roomId}`);

      // Notify the joining user
      if (callback && typeof callback === 'function') {
        callback({ 
          success: true, 
          roomId,
          participants: otherParticipants
        });
      }

      // Notify existing participants about the new user
      socket.to(roomId).emit('user-joined', { 
        userId: socket.id,
        participantCount: participants.length
      });

    } catch (error) {
      console.error('[Socket.io] Error joining room:', error);
      if (callback && typeof callback === 'function') {
        callback({ success: false, error: 'Failed to join room' });
      }
    }
  });

  /**
   * Forward WebRTC offer to peer
   * Expects: { to: string, offer: RTCSessionDescription }
   */
  socket.on('offer', (data) => {
    try {
      const { to, offer } = data;
      console.log(`[Socket.io] Forwarding offer from ${socket.id} to ${to}`);
      
      io.to(to).emit('offer', {
        from: socket.id,
        offer
      });
    } catch (error) {
      console.error('[Socket.io] Error forwarding offer:', error);
    }
  });

  /**
   * Forward WebRTC answer to peer
   * Expects: { to: string, answer: RTCSessionDescription }
   */
  socket.on('answer', (data) => {
    try {
      const { to, answer } = data;
      console.log(`[Socket.io] Forwarding answer from ${socket.id} to ${to}`);
      
      io.to(to).emit('answer', {
        from: socket.id,
        answer
      });
    } catch (error) {
      console.error('[Socket.io] Error forwarding answer:', error);
    }
  });

  /**
   * Forward ICE candidate to peer
   * Expects: { to: string, candidate: RTCIceCandidate }
   */
  socket.on('ice-candidate', (data) => {
    try {
      const { to, candidate } = data;
      
      io.to(to).emit('ice-candidate', {
        from: socket.id,
        candidate
      });
    } catch (error) {
      console.error('[Socket.io] Error forwarding ICE candidate:', error);
    }
  });

  /**
   * Handle user disconnect
   */
  socket.on('disconnect', () => {
    try {
      const roomId = socket.roomId;
      
      if (roomId) {
        // Remove participant from room
        roomManager.removeParticipant(roomId, socket.id);
        console.log(`[Socket.io] User ${socket.id} disconnected from room ${roomId}`);

        // Notify remaining participants
        socket.to(roomId).emit('user-left', {
          userId: socket.id,
          participantCount: roomManager.getParticipants(roomId).length
        });
      }

      console.log(`[Socket.io] User disconnected: ${socket.id}`);
    } catch (error) {
      console.error('[Socket.io] Error handling disconnect:', error);
    }
  });

  /**
   * Handle explicit leave-room event
   */
  socket.on('leave-room', () => {
    try {
      const roomId = socket.roomId;
      
      if (roomId) {
        // Remove participant from room
        roomManager.removeParticipant(roomId, socket.id);
        console.log(`[Socket.io] User ${socket.id} left room ${roomId}`);

        // Leave socket room
        socket.leave(roomId);
        socket.roomId = null;

        // Notify remaining participants
        socket.to(roomId).emit('user-left', {
          userId: socket.id,
          participantCount: roomManager.getParticipants(roomId).length
        });
      }
    } catch (error) {
      console.error('[Socket.io] Error leaving room:', error);
    }
  });
});

// Start server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`[Server] Talky voice chat server running on http://localhost:${PORT}`);
  console.log(`[Server] Environment: ${process.env.NODE_ENV}`);
});

module.exports = { app, server, io, roomManager };
