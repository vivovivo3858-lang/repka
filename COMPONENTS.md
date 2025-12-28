# Кастомные UI компоненты Talky

## Доступные компоненты

### Modal
Модальное окно для отображения контента с кнопками действий.

```javascript
const modal = new Modal({
  title: 'Заголовок',
  content: 'Содержимое или HTML элемент',
  buttons: [
    {
      text: 'Кнопка',
      className: 'btn-primary',
      onClick: () => console.log('Нажата кнопка'),
      closeOnClick: true
    }
  ],
  onClose: () => console.log('Модальное окно закрыто')
});

modal.open();
modal.close();
modal.destroy();
```

### TextInput
Поле ввода текста с подсказкой.

```javascript
const input = new TextInput({
  placeholder: 'Введите текст...',
  maxLength: 20,
  value: 'Начальное значение',
  onChange: (value) => console.log('Значение изменилось:', value),
  onEnter: (value) => console.log('Нажата Enter:', value)
});

input.focus();
input.getValue();
input.setValue('Новое значение');
input.clear();
```

### Button
Кнопка с различными вариантами.

```javascript
const button = new Button({
  text: 'Нажми меня',
  variant: 'primary', // primary, secondary, danger
  size: 'md', // sm, md, lg
  icon: '🎤',
  onClick: () => console.log('Нажата кнопка'),
  disabled: false
});

button.setDisabled(true);
button.setText('Новый текст');
```

### Card
Карточка для отображения контента.

```javascript
const card = new Card({
  title: 'Заголовок карточки',
  content: 'Содержимое карточки',
  footer: 'Подвал карточки',
  onClick: () => console.log('Карточка нажата')
});

document.body.appendChild(card.element);
```

### Badge
Значок для отображения статуса или категории.

```javascript
const badge = new Badge({
  text: 'Новое',
  variant: 'primary', // primary, success, danger, warning
  size: 'md' // sm, md, lg
});

badge.setText('Обновлено');
```

### Notification
Уведомление, которое автоматически исчезает.

```javascript
const notification = new Notification({
  message: 'Это уведомление',
  type: 'success', // info, success, error, warning
  duration: 3000, // мс, 0 = не исчезает
  onClose: () => console.log('Уведомление закрыто')
});

notification.show();
notification.close();
```

### Spinner
Индикатор загрузки.

```javascript
const spinner = new Spinner({
  size: 'md', // sm, md, lg
  text: 'Загрузка...'
});

document.body.appendChild(spinner.element);
spinner.setText('Новый текст');
```

### Avatar
Аватар пользователя с инициалами.

```javascript
const avatar = new Avatar({
  name: 'Иван Петров',
  size: 'md', // sm, md, lg
  status: 'online' // online, offline, away
});

avatar.setStatus('offline');
```

### Tooltip
Подсказка при наведении.

```javascript
const tooltip = new Tooltip(element, {
  text: 'Это подсказка',
  position: 'top' // top, bottom, left, right
});
```

### ProgressBar
Полоса прогресса.

```javascript
const progress = new ProgressBar({
  value: 50,
  max: 100,
  variant: 'primary', // primary, success, danger, warning
  showLabel: true
});

progress.setValue(75);
```

## Примеры использования

### Форма входа
```javascript
const nicknameInput = new TextInput({
  placeholder: 'Ваше имя...',
  maxLength: 20,
  onEnter: (value) => submitForm(value)
});

const modal = new Modal({
  title: 'Введите ваш ник',
  content: nicknameInput.element,
  buttons: [
    {
      text: 'Продолжить',
      className: 'btn-primary',
      onClick: () => submitForm(nicknameInput.getValue())
    }
  ]
});

modal.open();
```

### Уведомления об ошибках
```javascript
function showError(message) {
  const notification = new Notification({
    message: message,
    type: 'error',
    duration: 4000
  });
  notification.show();
}
```

### Загрузка
```javascript
const spinner = new Spinner({
  size: 'md',
  text: 'Подключение...'
});

document.body.appendChild(spinner.element);

// Позже...
spinner.element.parentElement.removeChild(spinner.element);
```
