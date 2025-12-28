/**
 * Кастомные UI компоненты для Talky
 */

// ============================================
// Modal Component
// ============================================

class Modal {
  constructor(options = {}) {
    this.title = options.title || '';
    this.content = options.content || '';
    this.buttons = options.buttons || [];
    this.onClose = options.onClose || null;
    this.isOpen = false;
    
    this.element = this.createModal();
  }

  createModal() {
    const modal = document.createElement('div');
    modal.className = 'custom-modal hidden';
    
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.addEventListener('click', () => this.close());
    
    const content = document.createElement('div');
    content.className = 'modal-content';
    
    const header = document.createElement('div');
    header.className = 'modal-header';
    
    const title = document.createElement('h2');
    title.textContent = this.title;
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'modal-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.close());
    
    header.appendChild(title);
    header.appendChild(closeBtn);
    
    const body = document.createElement('div');
    body.className = 'modal-body';
    if (typeof this.content === 'string') {
      body.innerHTML = this.content;
    } else {
      body.appendChild(this.content);
    }
    
    const footer = document.createElement('div');
    footer.className = 'modal-footer';
    
    this.buttons.forEach(btn => {
      const button = document.createElement('button');
      button.className = `btn ${btn.className || 'btn-secondary'}`;
      button.textContent = btn.text;
      button.addEventListener('click', () => {
        if (btn.onClick) btn.onClick();
        if (btn.closeOnClick !== false) this.close();
      });
      footer.appendChild(button);
    });
    
    content.appendChild(header);
    content.appendChild(body);
    if (this.buttons.length > 0) {
      content.appendChild(footer);
    }
    
    modal.appendChild(overlay);
    modal.appendChild(content);
    
    return modal;
  }

  open() {
    if (!this.element.parentElement) {
      document.body.appendChild(this.element);
    }
    this.element.classList.remove('hidden');
    this.isOpen = true;
  }

  close() {
    this.element.classList.add('hidden');
    this.isOpen = false;
    if (this.onClose) this.onClose();
  }

  destroy() {
    if (this.element.parentElement) {
      this.element.parentElement.removeChild(this.element);
    }
  }
}

// ============================================
// Input Component
// ============================================

class TextInput {
  constructor(options = {}) {
    this.placeholder = options.placeholder || '';
    this.maxLength = options.maxLength || 100;
    this.value = options.value || '';
    this.onChange = options.onChange || null;
    this.onEnter = options.onEnter || null;
    
    this.element = this.createInput();
  }

  createInput() {
    const container = document.createElement('div');
    container.className = 'text-input-container';
    
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'text-input';
    input.placeholder = this.placeholder;
    input.maxLength = this.maxLength;
    input.value = this.value;
    input.autocomplete = 'off';
    
    input.addEventListener('input', (e) => {
      this.value = e.target.value;
      if (this.onChange) this.onChange(this.value);
    });
    
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && this.onEnter) {
        this.onEnter(this.value);
      }
    });
    
    const hint = document.createElement('p');
    hint.className = 'input-hint';
    hint.textContent = `Максимум ${this.maxLength} символов`;
    
    container.appendChild(input);
    container.appendChild(hint);
    
    this.input = input;
    return container;
  }

  focus() {
    this.input.focus();
  }

  getValue() {
    return this.value;
  }

  setValue(value) {
    this.value = value;
    this.input.value = value;
  }

  clear() {
    this.setValue('');
  }
}

// ============================================
// Button Component
// ============================================

class Button {
  constructor(options = {}) {
    this.text = options.text || 'Button';
    this.onClick = options.onClick || null;
    this.variant = options.variant || 'secondary'; // primary, secondary, danger
    this.size = options.size || 'md'; // sm, md, lg
    this.disabled = options.disabled || false;
    this.icon = options.icon || '';
    
    this.element = this.createButton();
  }

  createButton() {
    const button = document.createElement('button');
    button.className = `btn btn-${this.variant} btn-${this.size}`;
    
    if (this.icon) {
      const icon = document.createElement('span');
      icon.className = 'btn-icon';
      icon.textContent = this.icon;
      button.appendChild(icon);
    }
    
    const text = document.createElement('span');
    text.textContent = this.text;
    button.appendChild(text);
    
    button.disabled = this.disabled;
    button.addEventListener('click', () => {
      if (this.onClick && !this.disabled) {
        this.onClick();
      }
    });
    
    this.button = button;
    return button;
  }

  setDisabled(disabled) {
    this.disabled = disabled;
    this.button.disabled = disabled;
  }

  setText(text) {
    this.text = text;
    this.button.textContent = text;
  }
}

// ============================================
// Card Component
// ============================================

class Card {
  constructor(options = {}) {
    this.title = options.title || '';
    this.content = options.content || '';
    this.footer = options.footer || '';
    this.onClick = options.onClick || null;
    
    this.element = this.createCard();
  }

  createCard() {
    const card = document.createElement('div');
    card.className = 'custom-card';
    
    if (this.title) {
      const header = document.createElement('div');
      header.className = 'card-header';
      const title = document.createElement('h3');
      title.textContent = this.title;
      header.appendChild(title);
      card.appendChild(header);
    }
    
    const body = document.createElement('div');
    body.className = 'card-body';
    if (typeof this.content === 'string') {
      body.innerHTML = this.content;
    } else {
      body.appendChild(this.content);
    }
    card.appendChild(body);
    
    if (this.footer) {
      const footer = document.createElement('div');
      footer.className = 'card-footer';
      if (typeof this.footer === 'string') {
        footer.innerHTML = this.footer;
      } else {
        footer.appendChild(this.footer);
      }
      card.appendChild(footer);
    }
    
    if (this.onClick) {
      card.style.cursor = 'pointer';
      card.addEventListener('click', this.onClick);
    }
    
    return card;
  }
}

// ============================================
// Badge Component
// ============================================

class Badge {
  constructor(options = {}) {
    this.text = options.text || '';
    this.variant = options.variant || 'primary'; // primary, success, danger, warning
    this.size = options.size || 'md'; // sm, md, lg
    
    this.element = this.createBadge();
  }

  createBadge() {
    const badge = document.createElement('span');
    badge.className = `badge badge-${this.variant} badge-${this.size}`;
    badge.textContent = this.text;
    return badge;
  }

  setText(text) {
    this.text = text;
    this.element.textContent = text;
  }
}

// ============================================
// Notification Component
// ============================================

class Notification {
  constructor(options = {}) {
    this.message = options.message || '';
    this.type = options.type || 'info'; // info, success, error, warning
    this.duration = options.duration || 3000;
    this.onClose = options.onClose || null;
    
    this.element = this.createNotification();
  }

  createNotification() {
    const notification = document.createElement('div');
    notification.className = `notification notification-${this.type}`;
    
    const icon = document.createElement('span');
    icon.className = 'notification-icon';
    icon.textContent = this.getIcon();
    
    const message = document.createElement('span');
    message.className = 'notification-message';
    message.textContent = this.message;
    
    const closeBtn = document.createElement('button');
    closeBtn.className = 'notification-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.close());
    
    notification.appendChild(icon);
    notification.appendChild(message);
    notification.appendChild(closeBtn);
    
    return notification;
  }

  getIcon() {
    const icons = {
      info: 'ℹ️',
      success: '✓',
      error: '✕',
      warning: '⚠'
    };
    return icons[this.type] || 'ℹ️';
  }

  show() {
    if (!this.element.parentElement) {
      document.body.appendChild(this.element);
    }
    this.element.classList.add('show');
    
    if (this.duration > 0) {
      setTimeout(() => this.close(), this.duration);
    }
  }

  close() {
    this.element.classList.remove('show');
    setTimeout(() => {
      if (this.element.parentElement) {
        this.element.parentElement.removeChild(this.element);
      }
      if (this.onClose) this.onClose();
    }, 300);
  }
}

// ============================================
// Loading Spinner Component
// ============================================

class Spinner {
  constructor(options = {}) {
    this.size = options.size || 'md'; // sm, md, lg
    this.text = options.text || '';
    
    this.element = this.createSpinner();
  }

  createSpinner() {
    const container = document.createElement('div');
    container.className = `spinner-container spinner-${this.size}`;
    
    const spinner = document.createElement('div');
    spinner.className = 'spinner';
    
    container.appendChild(spinner);
    
    if (this.text) {
      const text = document.createElement('p');
      text.className = 'spinner-text';
      text.textContent = this.text;
      container.appendChild(text);
    }
    
    return container;
  }

  setText(text) {
    this.text = text;
    const textEl = this.element.querySelector('.spinner-text');
    if (textEl) {
      textEl.textContent = text;
    }
  }
}

// ============================================
// Avatar Component
// ============================================

class Avatar {
  constructor(options = {}) {
    this.name = options.name || 'User';
    this.size = options.size || 'md'; // sm, md, lg
    this.status = options.status || null; // online, offline, away
    
    this.element = this.createAvatar();
  }

  createAvatar() {
    const container = document.createElement('div');
    container.className = `avatar avatar-${this.size}`;
    
    const avatar = document.createElement('div');
    avatar.className = 'avatar-image';
    avatar.textContent = this.getInitials();
    
    container.appendChild(avatar);
    
    if (this.status) {
      const statusDot = document.createElement('div');
      statusDot.className = `avatar-status status-${this.status}`;
      container.appendChild(statusDot);
    }
    
    return container;
  }

  getInitials() {
    return this.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  setStatus(status) {
    this.status = status;
    const statusDot = this.element.querySelector('.avatar-status');
    if (statusDot) {
      statusDot.className = `avatar-status status-${status}`;
    }
  }
}

// ============================================
// Tooltip Component
// ============================================

class Tooltip {
  constructor(element, options = {}) {
    this.element = element;
    this.text = options.text || '';
    this.position = options.position || 'top'; // top, bottom, left, right
    this.tooltip = null;
    
    this.element.addEventListener('mouseenter', () => this.show());
    this.element.addEventListener('mouseleave', () => this.hide());
  }

  show() {
    if (this.tooltip) return;
    
    this.tooltip = document.createElement('div');
    this.tooltip.className = `tooltip tooltip-${this.position}`;
    this.tooltip.textContent = this.text;
    
    document.body.appendChild(this.tooltip);
    
    const rect = this.element.getBoundingClientRect();
    const tooltipRect = this.tooltip.getBoundingClientRect();
    
    let top, left;
    
    switch (this.position) {
      case 'top':
        top = rect.top - tooltipRect.height - 10;
        left = rect.left + (rect.width - tooltipRect.width) / 2;
        break;
      case 'bottom':
        top = rect.bottom + 10;
        left = rect.left + (rect.width - tooltipRect.width) / 2;
        break;
      case 'left':
        top = rect.top + (rect.height - tooltipRect.height) / 2;
        left = rect.left - tooltipRect.width - 10;
        break;
      case 'right':
        top = rect.top + (rect.height - tooltipRect.height) / 2;
        left = rect.right + 10;
        break;
    }
    
    this.tooltip.style.top = top + 'px';
    this.tooltip.style.left = left + 'px';
    this.tooltip.classList.add('show');
  }

  hide() {
    if (this.tooltip) {
      this.tooltip.classList.remove('show');
      setTimeout(() => {
        if (this.tooltip && this.tooltip.parentElement) {
          this.tooltip.parentElement.removeChild(this.tooltip);
          this.tooltip = null;
        }
      }, 300);
    }
  }
}

// ============================================
// Progress Bar Component
// ============================================

class ProgressBar {
  constructor(options = {}) {
    this.value = options.value || 0;
    this.max = options.max || 100;
    this.variant = options.variant || 'primary'; // primary, success, danger, warning
    this.showLabel = options.showLabel !== false;
    
    this.element = this.createProgressBar();
  }

  createProgressBar() {
    const container = document.createElement('div');
    container.className = 'progress-container';
    
    const bar = document.createElement('div');
    bar.className = `progress-bar progress-${this.variant}`;
    bar.style.width = (this.value / this.max * 100) + '%';
    
    container.appendChild(bar);
    
    if (this.showLabel) {
      const label = document.createElement('span');
      label.className = 'progress-label';
      label.textContent = Math.round(this.value / this.max * 100) + '%';
      container.appendChild(label);
    }
    
    this.bar = bar;
    this.label = container.querySelector('.progress-label');
    
    return container;
  }

  setValue(value) {
    this.value = Math.min(value, this.max);
    const percentage = (this.value / this.max * 100);
    this.bar.style.width = percentage + '%';
    if (this.label) {
      this.label.textContent = Math.round(percentage) + '%';
    }
  }
}
