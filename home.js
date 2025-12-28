/**
 * Главная страница - Создание комнаты
 */

// Инициализация Socket.io
const socket = io();

// DOM элементы
const createRoomBtn = document.getElementById('createRoomBtn');

let userNickname = '';
let nicknameModal = null;
let nicknameInput = null;
let errorNotification = null;
let loadingSpinner = null;

/**
 * Инициализация компонентов
 */
function initializeComponents() {
  // Обновить кнопку создания комнаты
  createRoomBtn.addEventListener('click', () => {
    showNicknameModal();
  });
}

/**
 * Показать модальное окно для ввода ника
 */
function showNicknameModal() {
  nicknameInput = new TextInput({
    placeholder: 'Ваше имя...',
    maxLength: 20,
    onEnter: (value) => confirmNickname(value)
  });

  nicknameModal = new Modal({
    title: 'Введите ваш ник',
    content: nicknameInput.element,
    buttons: [
      {
        text: 'Продолжить',
        className: 'btn-primary',
        onClick: () => confirmNickname(nicknameInput.getValue())
      }
    ]
  });

  nicknameModal.open();
  nicknameInput.focus();
}

/**
 * Подтвердить ник и создать комнату
 */
function confirmNickname(nickname) {
  nickname = nickname.trim();
  
  if (!nickname) {
    showError('Пожалуйста, введите ник');
    return;
  }
  
  if (nickname.length > 20) {
    showError('Ник не должен быть длиннее 20 символов');
    return;
  }
  
  userNickname = nickname;
  nicknameModal.close();
  nicknameModal.destroy();
  createRoom();
}

/**
 * Создать новую комнату
 */
function createRoom() {
  // Показать спиннер загрузки
  loadingSpinner = new Spinner({
    size: 'md',
    text: 'Создание комнаты...'
  });
  
  document.body.appendChild(loadingSpinner.element);
  createRoomBtn.disabled = true;

  // Отправить событие создания комнаты на сервер
  socket.emit('create-room', (response) => {
    if (loadingSpinner && loadingSpinner.element.parentElement) {
      loadingSpinner.element.parentElement.removeChild(loadingSpinner.element);
    }
    createRoomBtn.disabled = false;

    if (response && response.success) {
      // Сохранить ник в localStorage
      localStorage.setItem('userNickname', userNickname);
      // Перенаправить на страницу комнаты
      window.location.href = `/room/${response.roomId}`;
    } else {
      // Показать ошибку
      showError('Не удалось создать комнату. Попробуйте еще раз.');
    }
  });

  // Таймаут (5 секунд)
  setTimeout(() => {
    if (loadingSpinner && loadingSpinner.element.parentElement) {
      loadingSpinner.element.parentElement.removeChild(loadingSpinner.element);
      createRoomBtn.disabled = false;
      showError('Время ожидания истекло. Попробуйте еще раз.');
    }
  }, 5000);
}

/**
 * Показать уведомление об ошибке
 */
function showError(message) {
  errorNotification = new Notification({
    message: message,
    type: 'error',
    duration: 4000
  });
  errorNotification.show();
}

/**
 * Обработчик ошибок подключения
 */
socket.on('connect_error', (error) => {
  console.error('[Socket.io] Ошибка подключения:', error);
  showError('Ошибка подключения. Проверьте интернет-соединение.');
});

socket.on('disconnect', () => {
  console.log('[Socket.io] Отключено от сервера');
});

socket.on('connect', () => {
  console.log('[Socket.io] Подключено к серверу');
});

// Инициализировать компоненты при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
  initializeComponents();
});
