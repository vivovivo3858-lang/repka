const { Server } = require('socket.io');
const { createServer } = require('http');
const RoomManager = require('./RoomManager');

describe('Socket.io Event Handlers', () => {
  let io;
  let roomManager;
  let httpServer;

  beforeEach(() => {
    httpServer = createServer();
    io = new Server(httpServer, {
      transports: ['websocket']
    });
    roomManager = new RoomManager();

    // Setup Socket.io event handlers (same as in server.js)
    io.on('connection', (socket) => {
      socket.on('create-room', (callback) => {
        try {
          const roomId = roomManager.createRoom();
          if (callback && typeof callback === 'function') {
            callback({ success: true, roomId });
          }
        } catch (error) {
          if (callback && typeof callback === 'function') {
            callback({ success: false, error: 'Failed to create room' });
          }
        }
      });

      socket.on('join-room', (data, callback) => {
        try {
          const { roomId } = data;

          if (!roomManager.roomExists(roomId)) {
            if (callback && typeof callback === 'function') {
              callback({ success: false, error: 'Room does not exist' });
            }
            socket.emit('room-error', { message: 'Room does not exist' });
            return;
          }

          if (roomManager.isRoomFull(roomId)) {
            if (callback && typeof callback === 'function') {
              callback({ success: false, error: 'Room is full' });
            }
            socket.emit('room-error', { message: 'Room is full' });
            return;
          }

          const added = roomManager.addParticipant(roomId, socket.id);
          if (!added) {
            if (callback && typeof callback === 'function') {
              callback({ success: false, error: 'Could not join room' });
            }
            socket.emit('room-error', { message: 'Could not join room' });
            return;
          }

          socket.join(roomId);
          socket.roomId = roomId;

          const participants = roomManager.getParticipants(roomId);
          const otherParticipants = participants.filter(id => id !== socket.id);

          if (callback && typeof callback === 'function') {
            callback({
              success: true,
              roomId,
              participants: otherParticipants
            });
          }

          socket.to(roomId).emit('user-joined', {
            userId: socket.id,
            participantCount: participants.length
          });

        } catch (error) {
          if (callback && typeof callback === 'function') {
            callback({ success: false, error: 'Failed to join room' });
          }
        }
      });

      socket.on('offer', (data) => {
        try {
          const { to, offer } = data;
          io.to(to).emit('offer', {
            from: socket.id,
            offer
          });
        } catch (error) {
          console.error('Error forwarding offer:', error);
        }
      });

      socket.on('answer', (data) => {
        try {
          const { to, answer } = data;
          io.to(to).emit('answer', {
            from: socket.id,
            answer
          });
        } catch (error) {
          console.error('Error forwarding answer:', error);
        }
      });

      socket.on('ice-candidate', (data) => {
        try {
          const { to, candidate } = data;
          io.to(to).emit('ice-candidate', {
            from: socket.id,
            candidate
          });
        } catch (error) {
          console.error('Error forwarding ICE candidate:', error);
        }
      });

      socket.on('disconnect', () => {
        try {
          const roomId = socket.roomId;
          if (roomId) {
            roomManager.removeParticipant(roomId, socket.id);
            socket.to(roomId).emit('user-left', {
              userId: socket.id,
              participantCount: roomManager.getParticipants(roomId).length
            });
          }
        } catch (error) {
          console.error('Error handling disconnect:', error);
        }
      });

      socket.on('leave-room', () => {
        try {
          const roomId = socket.roomId;
          if (roomId) {
            roomManager.removeParticipant(roomId, socket.id);
            socket.leave(roomId);
            socket.roomId = null;
            socket.to(roomId).emit('user-left', {
              userId: socket.id,
              participantCount: roomManager.getParticipants(roomId).length
            });
          }
        } catch (error) {
          console.error('Error leaving room:', error);
        }
      });
    });
  });

  afterEach(() => {
    io.close();
    httpServer.close();
  });

  describe('create-room event', () => {
    test('should create room and emit success callback', (done) => {
      const client = require('socket.io-client')('http://localhost', {
        reconnection: false,
        transports: ['websocket']
      });

      httpServer.listen(3001, () => {
        client.on('connect', () => {
          client.emit('create-room', (response) => {
            expect(response.success).toBe(true);
            expect(response.roomId).toBeDefined();
            expect(response.roomId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
            client.disconnect();
            done();
          });
        });

        client.connect();
      });
    });
  });

  describe('join-room event', () => {
    test('should join valid room successfully', (done) => {
      const client1 = require('socket.io-client')('http://localhost', {
        reconnection: false,
        transports: ['websocket']
      });

      httpServer.listen(3002, () => {
        client1.on('connect', () => {
          // First client creates a room
          client1.emit('create-room', (response) => {
            const roomId = response.roomId;

            // Second client joins the room
            const client2 = require('socket.io-client')('http://localhost', {
              reconnection: false,
              transports: ['websocket']
            });

            client2.on('connect', () => {
              client2.emit('join-room', { roomId }, (response) => {
                expect(response.success).toBe(true);
                expect(response.roomId).toBe(roomId);
                expect(response.participants).toContain(client1.id);
                client1.disconnect();
                client2.disconnect();
                done();
              });
            });
          });
        });

        client1.connect();
      });
    });

    test('should reject join for non-existent room', (done) => {
      const client = require('socket.io-client')('http://localhost', {
        reconnection: false,
        transports: ['websocket']
      });

      httpServer.listen(3003, () => {
        client.on('connect', () => {
          client.emit('join-room', { roomId: 'invalid-room-id' }, (response) => {
            expect(response.success).toBe(false);
            expect(response.error).toBe('Room does not exist');
            client.disconnect();
            done();
          });
        });

        client.connect();
      });
    });

    test('should reject join for full room', (done) => {
      const client1 = require('socket.io-client')('http://localhost', {
        reconnection: false,
        transports: ['websocket']
      });

      httpServer.listen(3004, () => {
        client1.on('connect', () => {
          client1.emit('create-room', (response) => {
            const roomId = response.roomId;

            // Fill the room with 10 participants
            const clients = [client1];
            let connectedCount = 1;

            for (let i = 0; i < 9; i++) {
              const client = require('socket.io-client')('http://localhost', {
                reconnection: false,
                transports: ['websocket']
              });

              client.on('connect', () => {
                client.emit('join-room', { roomId }, (response) => {
                  connectedCount++;
                  clients.push(client);

                  if (connectedCount === 10) {
                    // Try to add 11th participant
                    const client11 = require('socket.io-client')('http://localhost', {
                      reconnection: false,
                      transports: ['websocket']
                    });

                    client11.on('connect', () => {
                      client11.emit('join-room', { roomId }, (response) => {
                        expect(response.success).toBe(false);
                        expect(response.error).toBe('Room is full');

                        // Cleanup
                        clients.forEach(c => c.disconnect());
                        client11.disconnect();
                        done();
                      });
                    });
                  }
                });
              });
            }
          });
        });

        client1.connect();
      });
    });
  });

  describe('disconnect event', () => {
    test('should remove participant and cleanup room on disconnect', (done) => {
      const client = require('socket.io-client')('http://localhost', {
        reconnection: false,
        transports: ['websocket']
      });

      httpServer.listen(3005, () => {
        client.on('connect', () => {
          client.emit('create-room', (response) => {
            const roomId = response.roomId;

            expect(roomManager.roomExists(roomId)).toBe(true);

            client.disconnect();

            // Give it a moment to process disconnect
            setTimeout(() => {
              expect(roomManager.roomExists(roomId)).toBe(false);
              done();
            }, 100);
          });
        });

        client.connect();
      });
    });
  });

  describe('signaling events', () => {
    test('should forward offer correctly', (done) => {
      const client1 = require('socket.io-client')('http://localhost', {
        reconnection: false,
        transports: ['websocket']
      });

      const client2 = require('socket.io-client')('http://localhost', {
        reconnection: false,
        transports: ['websocket']
      });

      httpServer.listen(3006, () => {
        let client1Connected = false;
        let client2Connected = false;

        client1.on('connect', () => {
          client1Connected = true;
          if (client1Connected && client2Connected) {
            // Both connected, proceed with test
            const mockOffer = { type: 'offer', sdp: 'mock-sdp' };
            client2.on('offer', (data) => {
              expect(data.from).toBe(client1.id);
              expect(data.offer).toEqual(mockOffer);
              client1.disconnect();
              client2.disconnect();
              done();
            });

            client1.emit('offer', { to: client2.id, offer: mockOffer });
          }
        });

        client2.on('connect', () => {
          client2Connected = true;
        });

        client1.connect();
        client2.connect();
      });
    });
  });
});
