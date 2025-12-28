/**
 * Логотип Talky - Микрофон с волнами
 */

const Logo = {
  // Основной логотип - микрофон в круге с волнами
  main: `<svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="mainGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#7c3aed;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#a78bfa;stop-opacity:1" />
      </linearGradient>
    </defs>
    
    <!-- Основной круг с градиентом -->
    <circle cx="100" cy="100" r="95" fill="url(#mainGradient)"/>
    
    <!-- Волны звука вокруг микрофона -->
    <g transform="translate(100, 100)">
      <!-- Внешняя волна -->
      <circle cx="0" cy="0" r="70" fill="none" stroke="white" stroke-width="3" opacity="0.3"/>
      
      <!-- Средняя волна -->
      <circle cx="0" cy="0" r="55" fill="none" stroke="white" stroke-width="3" opacity="0.5"/>
      
      <!-- Внутренняя волна -->
      <circle cx="0" cy="0" r="40" fill="none" stroke="white" stroke-width="3" opacity="0.7"/>
      
      <!-- Микрофон -->
      <!-- Капсула микрофона -->
      <ellipse cx="0" cy="-8" rx="16" ry="24" fill="white" stroke="white" stroke-width="2"/>
      
      <!-- Сетка микрофона (вертикальные линии) -->
      <line x1="-10" y1="-28" x2="-10" y2="8" stroke="rgba(124, 58, 237, 0.4)" stroke-width="1.5"/>
      <line x1="-5" y1="-30" x2="-5" y2="10" stroke="rgba(124, 58, 237, 0.4)" stroke-width="1.5"/>
      <line x1="0" y1="-31" x2="0" y2="12" stroke="rgba(124, 58, 237, 0.4)" stroke-width="1.5"/>
      <line x1="5" y1="-30" x2="5" y2="10" stroke="rgba(124, 58, 237, 0.4)" stroke-width="1.5"/>
      <line x1="10" y1="-28" x2="10" y2="8" stroke="rgba(124, 58, 237, 0.4)" stroke-width="1.5"/>
      
      <!-- Подставка микрофона -->
      <line x1="-8" y1="12" x2="-8" y2="28" stroke="white" stroke-width="3" stroke-linecap="round"/>
      <line x1="0" y1="14" x2="0" y2="30" stroke="white" stroke-width="3" stroke-linecap="round"/>
      <line x1="8" y1="12" x2="8" y2="28" stroke="white" stroke-width="3" stroke-linecap="round"/>
      
      <!-- Основание подставки -->
      <rect x="-20" y="28" width="40" height="6" rx="3" fill="white"/>
    </g>
  </svg>`,

  // Компактный логотип для иконки
  compact: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="compactGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#7c3aed;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#a78bfa;stop-opacity:1" />
      </linearGradient>
    </defs>
    
    <circle cx="50" cy="50" r="48" fill="url(#compactGradient)"/>
    
    <g transform="translate(50, 50)">
      <circle cx="0" cy="0" r="35" fill="none" stroke="white" stroke-width="1.5" opacity="0.3"/>
      <circle cx="0" cy="0" r="27" fill="none" stroke="white" stroke-width="1.5" opacity="0.5"/>
      <circle cx="0" cy="0" r="20" fill="none" stroke="white" stroke-width="1.5" opacity="0.7"/>
      
      <ellipse cx="0" cy="-4" rx="8" ry="12" fill="white"/>
      
      <line x1="-5" y1="-14" x2="-5" y2="4" stroke="rgba(124, 58, 237, 0.4)" stroke-width="0.8"/>
      <line x1="0" y1="-15" x2="0" y2="6" stroke="rgba(124, 58, 237, 0.4)" stroke-width="0.8"/>
      <line x1="5" y1="-14" x2="5" y2="4" stroke="rgba(124, 58, 237, 0.4)" stroke-width="0.8"/>
      
      <line x1="-4" y1="6" x2="-4" y2="14" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="0" y1="7" x2="0" y2="15" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="4" y1="6" x2="4" y2="14" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
      
      <rect x="-10" y="14" width="20" height="3" rx="1.5" fill="white"/>
    </g>
  </svg>`,

  // Логотип для аватара пользователя
  avatar: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="avatarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#7c3aed;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#a78bfa;stop-opacity:1" />
      </linearGradient>
    </defs>
    
    <circle cx="50" cy="50" r="48" fill="url(#avatarGradient)"/>
    
    <g transform="translate(50, 50)">
      <!-- Голова пользователя -->
      <circle cx="0" cy="-12" r="8" fill="white"/>
      
      <!-- Тело пользователя -->
      <path d="M -6 -2 Q -6 4 0 6 Q 6 4 6 -2" fill="white"/>
      
      <!-- Микрофон в руке -->
      <ellipse cx="0" cy="14" rx="4" ry="6" fill="white"/>
      <circle cx="0" cy="21" r="2" fill="white"/>
      
      <!-- Волны звука -->
      <circle cx="0" cy="14" r="10" fill="none" stroke="white" stroke-width="1" opacity="0.6"/>
    </g>
  </svg>`,

  // Логотип для фавикона
  favicon: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="faviconGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:#7c3aed;stop-opacity:1" />
        <stop offset="100%" style="stop-color:#a78bfa;stop-opacity:1" />
      </linearGradient>
    </defs>
    
    <rect width="64" height="64" rx="12" fill="url(#faviconGradient)"/>
    
    <g transform="translate(32, 32)">
      <circle cx="0" cy="0" r="22" fill="none" stroke="white" stroke-width="1" opacity="0.3"/>
      <circle cx="0" cy="0" r="17" fill="none" stroke="white" stroke-width="1" opacity="0.5"/>
      <circle cx="0" cy="0" r="12" fill="none" stroke="white" stroke-width="1" opacity="0.7"/>
      
      <ellipse cx="0" cy="-2.5" rx="5" ry="7.5" fill="white"/>
      
      <line x1="-3" y1="-8.5" x2="-3" y2="2.5" stroke="rgba(124, 58, 237, 0.4)" stroke-width="0.6"/>
      <line x1="0" y1="-9" x2="0" y2="3" stroke="rgba(124, 58, 237, 0.4)" stroke-width="0.6"/>
      <line x1="3" y1="-8.5" x2="3" y2="2.5" stroke="rgba(124, 58, 237, 0.4)" stroke-width="0.6"/>
      
      <line x1="-2.5" y1="3.5" x2="-2.5" y2="8.5" stroke="white" stroke-width="1" stroke-linecap="round"/>
      <line x1="0" y1="4" x2="0" y2="9" stroke="white" stroke-width="1" stroke-linecap="round"/>
      <line x1="2.5" y1="3.5" x2="2.5" y2="8.5" stroke="white" stroke-width="1" stroke-linecap="round"/>
      
      <rect x="-6" y="8.5" width="12" height="2" rx="1" fill="white"/>
    </g>
  </svg>`,
};

// Функция для создания логотипа
function createLogo(type = 'main', className = '') {
  const container = document.createElement('div');
  container.className = `logo ${className}`;
  container.innerHTML = Logo[type] || Logo.main;
  return container;
}

// Функция для получения SVG строки логотипа
function getLogoSVG(type = 'main') {
  return Logo[type] || Logo.main;
}
