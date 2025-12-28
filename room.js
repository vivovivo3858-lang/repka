/**
 * Room Page JavaScript
 * Handles voice room functionality including WebRTC, audio management, and UI
 */

// Global variables
let roomId;
let socketManager;
let audioManager;
let webRTCManager;
let localParticipantId;
let userNickname = '';

// DOM elements
const roomIdDisplay = document.getElementById('roomIdDisplay');
const participantsList = document.getElementById('participantsList');
const participantCount = document.getElementById('participantCount');
const muteBtn = document.getElementById('muteBtn');
const leaveBtn = document.getElementById('leaveBtn');
const copyLinkBtn = document.getElementById('copyLinkBtn');
const errorModal = document.getElementById('errorModal');
const errorMessage = document.getElementById('errorMessage');
const loadingIndicator = document.getElementById('loadingIndicator');
const loadingText = document.getElementById('loadingText');
const statusBar = document.getElementById('statusBar');
const statusMessage = document.getElementById('statusMessage');
const copyFeedback = document.getElementById('copyFeedback');
const localMicStatus = document.getElementById('localMicStatus');
const localParticipantName = document.getElementById('localParticipantName');

// Track participants
const participants = new Map(); // Map<socketId, participantInfo>

/**
 * Initialize room page
 */
async function initializeRoom() {
  try {
    // Extract room ID from URL
    roomId = window.location.pathname.split('/').pop();

    if (!roomId || roomId === 'room.html') {
      showError('Неверный ID комнаты');
      redirectToHome();
      return;
    }

    console.log('[Room] Инициализация комнаты:', roomId);

    // Отобразить ID комнаты
    roomIdDisplay.textContent = roomId;

    // Загрузить ник из localStorage
    userNickname = localStorage.getItem('userNickname') || 'Участник';
    if (localParticipantName) {
      localParticipantName.textContent = userNickname;
    }

    // Инициализировать менеджеры
    socketManager = new SocketManager();
    audioManager = new AudioManager();

    // Запросить доступ к микрофону
    showLoading('Запрос доступа к микрофону...');

    let localStream;
    try {
      localStream = await audioManager.getMicrophoneStream();
    } catch (error) {
      showError(error.message);
      redirectToHome();
      return;
    }

    hideLoading();

    // Инициализировать WebRTC менеджер
    webRTCManager = new WebRTCManager(localStream, socketManager);

    // Инициализировать детектор активности микрофона
    audioManager.initActivityDetector();
    audioManager.setOnActivityChange((isActive) => {
      updateLocalMicrophoneIndicator(isActive);
    });

    // Установить обработчики событий
    setupSocketListeners();
    setupUIListeners();

    // Подключиться к серверу
    showLoading('Подключение к серверу...');
    socketManager.connect();

    // Ожидать подключения
    await waitForConnection();

    hideLoading();

    // Присоединиться к комнате
    showLoading('Присоединение к комнате...');
    joinRoom();

  } catch (error) {
    console.error('[Room] Ошибка инициализации:', error);
    showError('Не удалось инициализировать комнату: ' + error.message);
    redirectToHome();
  }
}

/**
 * Wait for socket connection
 */
function waitForConnection() {
  return new Promise((resolve) => {
    if (socketManager.isConnected()) {
      resolve();
    } else {
      socketManager.onConnect(() => {
        resolve();
      });
    }
  });
}

/**
 * Join the room
 */
function joinRoom() {
  socketManager.joinRoom(roomId, (response) => {
    hideLoading();

    if (!response || !response.success) {
      showError(response?.error || 'Failed to join room');
      redirectToHome();
      return;
    }

    console.log('[Room] Successfully joined room');
    localParticipantId = socketManager.getSocketId();

    // Add self to participants
    participants.set(localParticipantId, {
      id: localParticipantId,
      isLocal: true,
      isMuted: false
    });

    // Create connections with existing participants
    if (response.participants && response.participants.length > 0) {
      console.log('[Room] Creating connections with existing participants:', response.participants);
      response.participants.forEach(peerId => {
        webRTCManager.createAndSendOffer(peerId);
      });
    }

    updateParticipantList();
  });
}

/**
 * Setup Socket.io event listeners
 */
function setupSocketListeners() {
  socketManager.onUserJoined((data) => {
    console.log('[Room] User joined:', data);

    const { userId } = data;

    // Add participant
    participants.set(userId, {
      id: userId,
      isLocal: false,
      isMuted: false
    });

    // Create connection with new participant
    webRTCManager.createAndSendOffer(userId);

    updateParticipantList();
  });

  socketManager.onUserLeft((data) => {
    console.log('[Room] User left:', data);

    const { userId } = data;

    // Remove participant
    participants.delete(userId);

    // Close connection
    webRTCManager.closePeerConnection(userId);

    updateParticipantList();
  });

  socketManager.onRoomError((data) => {
    console.error('[Room] Room error:', data);
    showError(data.message || 'Room error occurred');
    redirectToHome();
  });

  socketManager.onDisconnect(() => {
    console.log('[Room] Disconnected from server');
    showStatus('Disconnected from server');
  });

  socketManager.onConnect(() => {
    console.log('[Room] Connected to server');
    hideStatus();
  });

  // Setup WebRTC remote stream callback
  webRTCManager.setOnRemoteStream((peerId, stream) => {
    console.log('[Room] Received remote stream from:', peerId);
    // In a real app, we would play the audio here
    // For now, just log it
  });
}

/**
 * Setup UI event listeners
 */
function setupUIListeners() {
  // Mute button
  muteBtn.addEventListener('click', () => {
    if (audioManager.isMuted) {
      audioManager.unmute();
      muteBtn.innerHTML = '';
      const icon = createIcon('microphone', 'icon-lg');
      muteBtn.appendChild(icon);
      const label = document.createElement('span');
      label.className = 'control-label';
      label.textContent = 'Микрофон';
      muteBtn.appendChild(label);
      muteBtn.classList.add('btn-active');
      localMicStatus.innerHTML = '';
      localMicStatus.appendChild(createIcon('microphone', 'icon-lg'));
      localMicStatus.classList.remove('muted');
      localMicStatus.classList.add('active');
    } else {
      audioManager.mute();
      muteBtn.innerHTML = '';
      const icon = createIcon('microphoneMuted', 'icon-lg');
      muteBtn.appendChild(icon);
      const label = document.createElement('span');
      label.className = 'control-label';
      label.textContent = 'Микрофон';
      muteBtn.appendChild(label);
      muteBtn.classList.remove('btn-active');
      localMicStatus.innerHTML = '';
      localMicStatus.appendChild(createIcon('microphoneMuted', 'icon-lg'));
      localMicStatus.classList.remove('active');
      localMicStatus.classList.add('muted');
      // Remove speaking class when muted
      const localCard = document.querySelector('.participant-card.local');
      if (localCard) {
        localCard.classList.remove('speaking');
      }
    }

    // Update participant info
    const localParticipant = participants.get(localParticipantId);
    if (localParticipant) {
      localParticipant.isMuted = audioManager.isMuted;
    }
  });

  // Leave button
  leaveBtn.addEventListener('click', () => {
    leaveRoom();
  });

  // Copy link button
  copyLinkBtn.addEventListener('click', () => {
    copyRoomLink();
  });

  // Handle tab close
  window.addEventListener('beforeunload', () => {
    leaveRoom();
  });
}

/**
 * Обновить индикатор микрофона локального пользователя
 */
function updateLocalMicrophoneIndicator(isActive) {
  const localCard = document.querySelector('.participant-card.local');
  if (localCard) {
    if (isActive && !audioManager.isMuted) {
      localCard.classList.add('speaking');
    } else {
      localCard.classList.remove('speaking');
    }
  }
}

/**
 * Обновить список участников в UI
 */
function updateParticipantList() {
  // Обновить боковую панель
  const sidebarList = participantsList.parentElement;
  
  // Очистить удаленных участников с боковой панели
  sidebarList.querySelectorAll('.participant-item:not(.local)').forEach(el => el.remove());

  // Добавить удаленных участников на боковую панель
  participants.forEach((participant, socketId) => {
    if (!participant.isLocal) {
      const participantEl = createSidebarParticipantElement(participant);
      sidebarList.appendChild(participantEl);
    }
  });

  // Обновить сетку
  const participantsGrid = document.getElementById('participantsGrid');
  const emptyState = document.getElementById('emptyState');
  
  participantsGrid.innerHTML = '';
  
  participants.forEach((participant, socketId) => {
    const cardEl = createParticipantCard(participant);
    participantsGrid.appendChild(cardEl);
  });

  // Управление классом для одного участника
  if (participants.size === 1) {
    participantsGrid.classList.add('single-participant');
    emptyState.style.display = 'none';
  } else {
    participantsGrid.classList.remove('single-participant');
    emptyState.style.display = 'none';
  }

  // Обновить счетчик участников
  participantCount.textContent = participants.size;
  const countText = document.getElementById('participantCountText');
  if (countText) {
    const ending = participants.size % 10 === 1 && participants.size % 100 !== 11 ? 'участник' : 'участников';
    countText.textContent = `${participants.size} ${ending}`;
  }
}

/**
 * Создать элемент участника для боковой панели
 */
function createSidebarParticipantElement(participant) {
  const div = document.createElement('div');
  div.className = 'participant-item';
  div.id = `sidebar-participant-${participant.id}`;

  const avatar = document.createElement('div');
  avatar.className = 'participant-avatar';
  avatar.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';

  const details = document.createElement('div');
  details.className = 'participant-details';

  const name = document.createElement('div');
  name.className = 'participant-name';
  name.textContent = 'Участник';

  const status = document.createElement('div');
  status.className = 'participant-status';
  status.innerHTML = `
    <span class="status-dot connected"></span>
    <span>Подключен</span>
  `;

  details.appendChild(name);
  details.appendChild(status);

  const micStatus = document.createElement('div');
  micStatus.className = 'participant-mic';
  
  // Иконка микрофона
  const micIndicator = document.createElement('span');
  micIndicator.className = `mic-icon ${participant.isMuted ? 'muted' : 'active'}`;
  if (participant.isMuted) {
    micIndicator.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"></line><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path><path d="M17 16.95A7 7 0 0 1 5 12m14 0v2a7 7 0 0 1-11.95 4.95"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>';
  } else {
    micIndicator.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v12a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>';
  }
  micStatus.appendChild(micIndicator);
  
  // Иконка "замучен" если в муте
  if (participant.isMuted) {
    const mutedIcon = document.createElement('span');
    mutedIcon.className = 'muted-indicator';
    mutedIcon.textContent = '😤';
    mutedIcon.title = 'В муте';
    micStatus.appendChild(mutedIcon);
  }

  div.appendChild(avatar);
  div.appendChild(details);
  div.appendChild(micStatus);

  return div;
}

/**
 * Создать карточку участника для сетки
 */
function createParticipantCard(participant) {
  const div = document.createElement('div');
  div.className = `participant-card ${participant.isLocal ? 'local' : ''}`;
  div.id = `card-participant-${participant.id}`;

  const avatar = document.createElement('div');
  avatar.className = 'participant-card-avatar';
  avatar.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';

  const nameContainer = document.createElement('div');
  nameContainer.className = 'participant-card-name-container';

  const name = document.createElement('div');
  name.className = 'participant-card-name';
  name.textContent = participant.isLocal ? userNickname : 'Участник';

  nameContainer.appendChild(name);

  // Добавить иконку мьюта рядом с ником если в муте
  if (participant.isMuted) {
    const muteIcon = document.createElement('span');
    muteIcon.className = 'name-mute-icon';
    muteIcon.innerHTML = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"></line><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path><path d="M17 16.95A7 7 0 0 1 5 12m14 0v2a7 7 0 0 1-11.95 4.95"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>';
    muteIcon.title = 'В муте';
    nameContainer.appendChild(muteIcon);
  }

  const status = document.createElement('div');
  status.className = 'participant-card-status';
  status.innerHTML = `
    <span class="status-indicator connected"></span>
    Подключен
  `;

  // Добавить иконку "замучен" если в муте
  if (participant.isMuted) {
    const mutedBadge = document.createElement('div');
    mutedBadge.className = 'muted-badge';
    mutedBadge.textContent = '😤';
    mutedBadge.title = 'В муте';
    div.appendChild(mutedBadge);
  }

  div.appendChild(avatar);
  div.appendChild(nameContainer);
  div.appendChild(status);

  return div;
}

/**
 * Copy room link to clipboard
 */
async function copyRoomLink() {
  try {
    const roomLink = window.location.href;
    await navigator.clipboard.writeText(roomLink);

    // Show success notification
    showSuccess('Ссылка скопирована!');

    console.log('[Room] Ссылка скопирована в буфер обмена');
  } catch (error) {
    console.error('[Room] Не удалось скопировать ссылку:', error);
    showError('Не удалось скопировать ссылку');
  }
}

/**
 * Leave the room
 */
function leaveRoom() {
  console.log('[Room] Leaving room');

  // Stop audio
  if (audioManager) {
    audioManager.stopStream();
  }

  // Close WebRTC connections
  if (webRTCManager) {
    webRTCManager.closeAllConnections();
  }

  // Leave room via socket
  if (socketManager) {
    socketManager.leaveRoom();
    socketManager.disconnect();
  }

  // Redirect to home
  redirectToHome();
}

/**
 * Показать модальное окно ошибки
 */
function showError(message) {
  const errorModal = new Modal({
    title: 'Ошибка',
    content: `<p>${message}</p>`,
    buttons: [
      {
        text: 'Закрыть',
        className: 'btn-secondary'
      }
    ]
  });
  errorModal.open();
}

/**
 * Закрыть модальное окно ошибки
 */
function closeErrorModal() {
  // Используется для совместимости
}

/**
 * Показать уведомление об успехе
 */
function showSuccess(message) {
  const notification = new Notification({
    message: message,
    type: 'success',
    duration: 3000
  });
  notification.show();
}

/**
 * Показать уведомление
 */
function showNotification(message, type = 'info') {
  const notification = new Notification({
    message: message,
    type: type,
    duration: 3000
  });
  notification.show();
}

/**
 * Show loading indicator
 */
function showLoading(message = 'Загрузка...') {
  const spinner = new Spinner({
    size: 'md',
    text: message
  });
  document.body.appendChild(spinner.element);
  window.currentSpinner = spinner;
}

/**
 * Hide loading indicator
 */
function hideLoading() {
  if (window.currentSpinner && window.currentSpinner.element.parentElement) {
    window.currentSpinner.element.parentElement.removeChild(window.currentSpinner.element);
    window.currentSpinner = null;
  }
}

/**
 * Show status message
 */
function showStatus(message) {
  showNotification(message, 'info');
}

/**
 * Hide status message
 */
function hideStatus() {
  // Уведомления автоматически исчезают
}

/**
 * Redirect to home page
 */
function redirectToHome() {
  setTimeout(() => {
    window.location.href = '/';
  }, 2000);
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', initializeRoom);

// Make closeErrorModal available globally
window.closeErrorModal = closeErrorModal;
