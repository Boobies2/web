document.addEventListener('DOMContentLoaded', function() {
    initApp();
});

// Конфигурация приложения
const CONFIG = {
    prices: {
        base: 0,
        workstation: 1500,
        vm: 1750,
        server: 2000
    },
    discounts: {
        workstation: {
            10: 5,
            20: 10,
            30: 15,
            50: 20,
            100: 25
        },
        vm: {
            5: 5,
            10: 10,
            20: 15,
            30: 20,
            50: 25
        },
        server: {
            2: 5,
            5: 10,
            10: 15,
            15: 20,
            20: 25
        }
    },
    animation: {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    },
    selectors: {
        dropdown: {
            btn: '.dropdown-btn',
            content: '.dropdown-content'
        }
    }
};

// Состояние приложения
const appState = {
    auth: {
        isModalOpen: false,
        currentTab: 'login'
    },
    ui: {
        cardsVisible: false,
        dropdownOpen: false
    },
    calculator: {
        currentPrice: 0,
        animation: null
    }
};

// Логгер
const logger = {
    info: (message, data = null) => console.log(`[INFO] ${message}`, data),
    error: (message, error = null) => console.error(`[ERROR] ${message}`, error)
};

// Debounce функция для оптимизации
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Основная функция инициализации
function initApp() {
    try {
        initDropdown();
        initCalculator();
        initSmoothScroll();
        initAnimations();
        initCardsToggle();
        initAuthModal();
        initCardParallax();
        logger.info('Application initialized successfully');
    } catch (error) {
        logger.error('Failed to initialize application', error);
    }
}

// ========== КАЛЬКУЛЯТОР ==========

// Функция для расчета скидки
const calculateDiscount = (type, quantity) => {
    const discounts = CONFIG.discounts[type];
    if (!discounts) return 0;
    
    let applicableDiscount = 0;
    
    for (const [threshold, discount] of Object.entries(discounts)) {
        if (quantity >= parseInt(threshold)) {
            applicableDiscount = Math.max(applicableDiscount, discount);
        }
    }
    
    return applicableDiscount;
};

// Анимация изменения цены
const animatePriceChange = (startPrice, endPrice, duration = 800) => {
    const priceElement = document.getElementById('calculated-price');
    if (!priceElement) return;
    
    // Останавливаем предыдущую анимацию
    if (appState.calculator.animation) {
        cancelAnimationFrame(appState.calculator.animation);
    }
    
    const startTime = performance.now();
    const formatPrice = (price) => Math.round(price).toLocaleString('ru-RU') + ' р';
    
    const animate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Кубическая easing функция для плавности
        const easeProgress = progress < 0.5 
            ? 4 * progress * progress * progress 
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        
        const currentPrice = startPrice + (endPrice - startPrice) * easeProgress;
        priceElement.textContent = formatPrice(currentPrice);
        
        if (progress < 1) {
            appState.calculator.animation = requestAnimationFrame(animate);
        } else {
            appState.calculator.animation = null;
        }
    };
    
    appState.calculator.animation = requestAnimationFrame(animate);
};

// Проверка необходимости показа кнопки индивидуальной стоимости
const checkIndividualPriceButton = () => {
    const workstationInput = document.getElementById('workstations');
    const vmInput = document.getElementById('virtual-machines');
    const serverInput = document.getElementById('servers');
    const resultContainer = document.querySelector('.calculator-result');
    
    if (!workstationInput || !vmInput || !serverInput || !resultContainer) return;
    
    const workstations = parseInt(workstationInput.value) || 0;
    const vms = parseInt(vmInput.value) || 0;
    const servers = parseInt(serverInput.value) || 0;
    
    // Проверяем условия для показа кнопки
    const showIndividualButton = workstations > 50 || vms > 30 || servers > 15;
    
    let individualButton = document.getElementById('individual-price-btn');
    
    if (showIndividualButton && !individualButton) {
        // Создаем кнопку
        individualButton = document.createElement('button');
        individualButton.id = 'individual-price-btn';
        individualButton.className = 'calculator-individual-btn';
        individualButton.textContent = 'Рассчитать индивидуальную стоимость';
        individualButton.addEventListener('click', () => {
            alert('Для расчета индивидуальной стоимости свяжитесь с нами по телефону или оставьте заявку.');
        });
        
        resultContainer.appendChild(individualButton);
    } else if (!showIndividualButton && individualButton) {
        // Удаляем кнопку если условия не выполняются
        individualButton.remove();
    }
};

// Функция расчета стоимости
const calculatePrice = () => {
    const getValue = (element) => parseInt(element?.value) || 0;
    
    const workstationInput = document.getElementById('workstations');
    const vmInput = document.getElementById('virtual-machines');
    const serverInput = document.getElementById('servers');
    
    const workstations = getValue(workstationInput);
    const vms = getValue(vmInput);
    const servers = getValue(serverInput);
    
    // Рассчитываем базовую стоимость
    let totalPrice = CONFIG.prices.base + 
        workstations * CONFIG.prices.workstation + 
        vms * CONFIG.prices.vm + 
        servers * CONFIG.prices.server;
    
    // Применяем скидки
    const workstationDiscount = calculateDiscount('workstation', workstations);
    const vmDiscount = calculateDiscount('vm', vms);
    const serverDiscount = calculateDiscount('server', servers);
    
    // Находим максимальную скидку
    const maxDiscount = Math.max(workstationDiscount, vmDiscount, serverDiscount);
    
    if (maxDiscount > 0) {
        totalPrice = totalPrice * (1 - maxDiscount / 100);
    }
    
    // Анимируем изменение цены
    animatePriceChange(appState.calculator.currentPrice, totalPrice);
    appState.calculator.currentPrice = totalPrice;
};

const debouncedCalculatePrice = debounce(calculatePrice, 150);

// Синхронизация input и slider
const syncInputAndSlider = (input, slider) => {
    if (!input || !slider) {
        logger.error('Input or slider element not found', { input, slider });
        return;
    }

    const updateValues = (value, source) => {
        try {
            if (isNaN(value)) value = 0;
            
            const min = parseInt(slider.min) || 0;
            const max = parseInt(slider.max) || 100;
            value = Math.min(Math.max(value, min), max);
            
            if (source === 'input') {
                slider.value = value;
            } else if (source === 'slider') {
                input.value = value;
            }
            
            updateSliderAriaValue(slider);
            checkIndividualPriceButton();
            debouncedCalculatePrice();
        } catch (error) {
            logger.error('Error updating values', error);
        }
    };
    
    input.addEventListener('input', function() {
        updateValues(parseInt(this.value) || 0, 'input');
    });
    
    slider.addEventListener('input', function() {
        updateValues(parseInt(this.value) || 0, 'slider');
    });
    
    updateSliderAriaValue(slider);
};

const updateSliderAriaValue = (slider) => {
    if (!slider) return;
    
    const value = slider.value;
    let text = '';
    
    if (slider.id.includes('workstations')) {
        text = `${value} рабочих станций`;
    } else if (slider.id.includes('virtual-machines')) {
        text = `${value} виртуальных машин`;
    } else if (slider.id.includes('servers')) {
        text = `${value} серверов`;
    }
    
    slider.setAttribute('aria-valuetext', text);
    slider.setAttribute('aria-valuenow', value);
};

// Инициализация калькулятора
function initCalculator() {
    const workstationInput = document.getElementById('workstations');
    const workstationSlider = document.getElementById('workstations-slider');

    const vmInput = document.getElementById('virtual-machines');
    const vmSlider = document.getElementById('virtual-machines-slider');

    const serverInput = document.getElementById('servers');
    const serverSlider = document.getElementById('servers-slider');

    if (workstationInput && workstationSlider) {
        syncInputAndSlider(workstationInput, workstationSlider);
    }

    if (vmInput && vmSlider) {
        syncInputAndSlider(vmInput, vmSlider);
    }

    if (serverInput && serverSlider) {
        syncInputAndSlider(serverInput, serverSlider);
    }

    // Устанавливаем начальную цену
    const initialWorkstations = parseInt(workstationInput?.value) || 10;
    const initialVms = parseInt(vmInput?.value) || 5;
    const initialServers = parseInt(serverInput?.value) || 2;
    
    appState.calculator.currentPrice = CONFIG.prices.base + 
        initialWorkstations * CONFIG.prices.workstation + 
        initialVms * CONFIG.prices.vm + 
        initialServers * CONFIG.prices.server;
    
    const priceElement = document.getElementById('calculated-price');
    if (priceElement) {
        priceElement.textContent = Math.round(appState.calculator.currentPrice).toLocaleString('ru-RU') + ' р';
    }
    
    checkIndividualPriceButton();
}

// ========== ОСТАЛЬНЫЕ ФУНКЦИИ ==========

// Параллакс-эффект для карточек
function initCardParallax() {
    const cards = document.querySelectorAll('.service-card');
    
    cards.forEach(card => {
        let shine = card.querySelector('.card-shine');
        if (!shine) {
            shine = document.createElement('div');
            shine.className = 'card-shine';
            shine.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 50%);
                border-radius: inherit;
                pointer-events: none;
                opacity: 0;
                transition: opacity 0.3s ease;
                z-index: 2;
            `;
            card.style.position = 'relative';
            card.style.transformStyle = 'preserve-3d';
            card.appendChild(shine);
        }

        card.style.transition = 'transform 0.1s ease-out';

        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateY = (x - centerX) / 25;
            const rotateX = (centerY - y) / 25;
            const lift = 10;
            
            card.style.transform = `
                perspective(1000px) 
                rotateX(${rotateX}deg) 
                rotateY(${rotateY}deg)
                translateZ(${lift}px)
            `;
            
            const shineX = (x / rect.width) * 100;
            const shineY = (y / rect.height) * 100;
            
            shine.style.background = `
                radial-gradient(
                    circle at ${shineX}% ${shineY}%, 
                    rgba(255, 255, 255, 0.3) 0%, 
                    rgba(255, 255, 255, 0.1) 20%, 
                    rgba(255, 255, 255, 0) 60%
                )
            `;
            shine.style.opacity = '1';
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateZ(0)';
            shine.style.opacity = '0';
            
            setTimeout(() => {
                shine.style.background = 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 50%)';
            }, 300);
        });

        card.addEventListener('mouseenter', () => {
            card.style.transition = 'transform 0.2s ease-out, box-shadow 0.3s ease';
            card.style.boxShadow = `
                0 20px 40px rgba(0, 0, 0, 0.1),
                0 10px 20px rgba(0, 0, 0, 0.05)
            `;
        });

        card.addEventListener('mouseleave', () => {
            card.style.boxShadow = '';
        });
    });
}

// Управление выпадающим меню
function initDropdown() {
    const dropdownBtn = document.querySelector(CONFIG.selectors.dropdown.btn);
    const dropdownContent = document.querySelector(CONFIG.selectors.dropdown.content);
    
    if (!dropdownBtn || !dropdownContent) {
        logger.error('Dropdown elements not found');
        return;
    }

    const toggleDropdown = (show) => {
        const isExpanded = show ?? (dropdownBtn.getAttribute('aria-expanded') !== 'true');
        dropdownBtn.setAttribute('aria-expanded', isExpanded.toString());
        dropdownContent.classList.toggle('show', isExpanded);
        appState.ui.dropdownOpen = isExpanded;
    };

    const closeDropdown = () => {
        toggleDropdown(false);
    };

    dropdownBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleDropdown();
    });
    
    document.addEventListener('click', closeDropdown);
    
    dropdownContent.addEventListener('click', function(e) {
        e.stopPropagation();
    });

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && appState.ui.dropdownOpen) {
            closeDropdown();
            dropdownBtn.focus();
        }
    });
}

// Плавная прокрутка
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                const headerHeight = document.querySelector('header')?.offsetHeight || 0;
                const targetPosition = targetElement.offsetTop - headerHeight - 20;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// Анимации при скролле
function initAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, CONFIG.animation);
    
    document.querySelectorAll('.service-card, .review-item').forEach(el => {
        observer.observe(el);
    });
}

// Управление карточками
function initCardsToggle() {
    const toggleButton = document.getElementById('toggle-cards');
    const cardsContainer = document.getElementById('cards-container');
            
    if (!toggleButton || !cardsContainer) {
        logger.error('Cards toggle elements not found');
        return;
    }
                    
    toggleButton.addEventListener('click', function() {
        appState.ui.cardsVisible = !appState.ui.cardsVisible;
                        
        if (appState.ui.cardsVisible) {
            cardsContainer.classList.add('show');
            toggleButton.textContent = 'Скрыть услуги';
            const firstCard = cardsContainer.querySelector('.service-card');
            if (firstCard) firstCard.focus();
        } else {
            cardsContainer.classList.remove('show');
            toggleButton.textContent = 'Показать услуги';
            toggleButton.focus();
        }
    });

    cardsContainer.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && appState.ui.cardsVisible) {
            cardsContainer.classList.remove('show');
            toggleButton.textContent = 'Показать услуги';
            toggleButton.focus();
            appState.ui.cardsVisible = false;
        }
    });
}

// Модальное окно авторизации
function initAuthModal() {
    const modal = document.getElementById('auth-modal');
    const profileIcon = document.querySelector('.icon-block[aria-label="Профиль пользователя"]');
    
    if (!modal) {
        logger.error('Auth modal not found');
        return;
    }

    const closeBtn = modal.querySelector('.modal-close');
    const tabButtons = modal.querySelectorAll('.tab-button');
    const tabContents = modal.querySelectorAll('.tab-content');
    const togglePasswordBtns = modal.querySelectorAll('.toggle-password');
    const registerPassword = document.getElementById('register-password');
    const strengthBar = modal.querySelector('.strength-bar');
    const strengthText = modal.querySelector('.strength-text');
    
    // Открытие модального окна
    if (profileIcon) {
        profileIcon.addEventListener('click', function(e) {
            e.preventDefault();
            openAuthModal();
        });
    }
    
    function closeAuthModal() {
        modal.classList.remove('show');
        document.body.style.overflow = 'auto';
        modal.setAttribute('aria-hidden', 'true');
        appState.auth.isModalOpen = false;
    }
    
    function openAuthModal() {
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
        modal.setAttribute('aria-hidden', 'false');
        appState.auth.isModalOpen = true;
        
        document.getElementById('login-form')?.reset();
        document.getElementById('register-form')?.reset();
        
        switchTab('login');
    }
    
    // Закрытие модального окна
    closeBtn?.addEventListener('click', closeAuthModal);
    
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closeAuthModal();
        }
    });
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && appState.auth.isModalOpen) {
            closeAuthModal();
        }
    });
    
    // Переключение вкладок
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const tabId = this.getAttribute('data-tab');
            switchTab(tabId);
        });
    });
    
    function switchTab(tabId) {
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));
        
        const activeTabButton = document.querySelector(`.tab-button[data-tab="${tabId}"]`);
        const activeTabContent = document.getElementById(`${tabId}-tab`);
        
        if (activeTabButton && activeTabContent) {
            activeTabButton.classList.add('active');
            activeTabContent.classList.add('active');
            appState.auth.currentTab = tabId;
            
            const modalTitle = document.getElementById('auth-modal-title');
            if (modalTitle) {
                modalTitle.textContent = tabId === 'login' ? 'Вход в аккаунт' : 'Регистрация';
            }
        }
    }
    
    // Переключение видимости пароля
    togglePasswordBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const passwordInput = this.previousElementSibling;
            if (!passwordInput) return;
            
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.textContent = type === 'password' ? '👁️' : '🙈';
            this.setAttribute('aria-label', type === 'password' ? 'Показать пароль' : 'Скрыть пароль');
        });
    });
    
    // Проверка сложности пароля
    if (registerPassword && strengthBar && strengthText) {
        registerPassword.addEventListener('input', function() {
            checkPasswordStrength(this.value);
        });
    }
    
    function checkPasswordStrength(password) {
        let strength = 0;
        let feedback = '';
        let color = '';
        
        if (password.length >= 8) strength++;
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
        if (/\d/.test(password)) strength++;
        if (/[^a-zA-Z\d]/.test(password)) strength++;
        
        switch(strength) {
            case 0:
            case 1:
                feedback = 'Слабый пароль';
                color = '#e74c3c';
                break;
            case 2:
                feedback = 'Средний пароль';
                color = '#f39c12';
                break;
            case 3:
                feedback = 'Хороший пароль';
                color = '#3498db';
                break;
            case 4:
                feedback = 'Надежный пароль';
                color = '#2ecc71';
                break;
        }
        
        strengthBar.style.setProperty('--strength-color', color);
        strengthBar.style.width = `${strength * 25}%`;
        strengthBar.style.backgroundColor = color;
        strengthText.textContent = feedback;
        strengthText.style.color = color;
    }
    
    // Обработка форм
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleLogin(this);
        });
    }
    
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            handleRegistration(this);
        });
    }
    
    function handleLogin(form) {
        const formData = new FormData(form);
        const email = formData.get('email');
        const password = formData.get('password');
        
        logger.info('Login attempt', { email });
        simulateAuthSuccess('Вход выполнен успешно!');
    }
    
    function handleRegistration(form) {
        const formData = new FormData(form);
        const firstname = formData.get('firstname');
        const lastname = formData.get('lastname');
        const email = formData.get('email');
        const password = formData.get('password');
        const confirm = formData.get('confirm');
        
        if (password !== confirm) {
            alert('Пароли не совпадают!');
            return;
        }
        
        logger.info('Registration attempt', { email });
        simulateAuthSuccess('Регистрация завершена успешно!');
    }
    
    function simulateAuthSuccess(message) {
        alert(message);
        closeAuthModal();
    }
}

document.addEventListener('DOMContentLoaded', function() {
    const navItems = document.querySelectorAll('.slider-nav-item');
    const panels = document.querySelectorAll('.slider-panel');
    
    // Функция для переключения панелей
    function switchPanel(targetId) {
        // Убираем активный класс у всех элементов навигации
        navItems.forEach(navItem => {
            navItem.classList.remove('active');
        });
        
        // Скрываем все панели
        panels.forEach(panel => {
            panel.classList.remove('active');
        });
        
        // Добавляем активный класс текущему элементу навигации
        const activeNavItem = document.querySelector(`[data-target="${targetId}"]`);
        if (activeNavItem) {
            activeNavItem.classList.add('active');
        }
        
        // Показываем целевую панель
        const targetPanel = document.getElementById(targetId);
        if (targetPanel) {
            targetPanel.classList.add('active');
        }
    }
    
    // Добавляем обработчики клика на элементы навигации
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const targetId = this.getAttribute('data-target');
            switchPanel(targetId);
        });
    });
    
    // Инициализация - активируем первую панель
    if (navItems.length > 0) {
        const firstTarget = navItems[0].getAttribute('data-target');
        switchPanel(firstTarget);
    }
});

class TextScrambleEffect {
    constructor() {
        this.animationId = null;
        this.init();
    }
    
    // Инициализация эффекта для всех элементов с id a1, a2, a3, ...
    init() {
        let i = 1;
        while (document.getElementById(`a${i}`)) {
            this.addEventListeners(`a${i}`);
            i++;
        }
    }
    
    // Добавление обработчиков событий
    addEventListeners(elementId) {
        const element = document.getElementById(elementId);
        if (!element) return;
        
        // Сохраняем оригинальный текст в data-атрибут
        if (!element.dataset.originalText) {
            element.dataset.originalText = element.textContent;
        }
        
        element.addEventListener('mouseenter', (e) => {
            this.startEffect(e.target);
        });
        
        element.addEventListener('mouseleave', (e) => {
            this.stopEffect(e.target);
        });
    }
    
    // Генерация случайной буквы
    getRandomChar() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        return chars[Math.floor(Math.random() * chars.length)];
    }
    
    // Запуск эффекта
    startEffect(targetElement) {
        if (this.animationId) {
            clearTimeout(this.animationId);
        }
        
        const originalText = targetElement.dataset.originalText;
        let iteration = 0;
        const iterations = 8;
        
        const animate = () => {
            if (iteration >= iterations) {
                targetElement.textContent = originalText;
                return;
            }
            
            let newText = '';
            for (let i = 0; i < originalText.length; i++) {
                if (i <= iteration) {
                    newText += originalText[i];
                } else {
                    newText += this.getRandomChar();
                }
            }
            
            targetElement.textContent = newText;
            iteration++;
            
            this.animationId = setTimeout(animate, 50);
        };
        
        animate();
    }
    
    // Остановка эффекта
    stopEffect(targetElement) {
        if (this.animationId) {
            clearTimeout(this.animationId);
            this.animationId = null;
        }
        
        // Восстанавливаем оригинальный текст
        const originalText = targetElement.dataset.originalText;
        targetElement.textContent = originalText;
    }
    
    // Добавление нового элемента для эффекта
    addElement(elementId, text = null) {
        const element = document.getElementById(elementId);
        if (!element) {
            console.warn(`Элемент с id "${elementId}" не найден`);
            return;
        }
        
        if (text) {
            element.textContent = text;
            element.dataset.originalText = text;
        } else {
            element.dataset.originalText = element.textContent;
        }
        
        this.addEventListeners(elementId);
    }
}

// Инициализация эффекта
const textEffect = new TextScrambleEffect();

class ASCIIAnimator {
    constructor(frames, container) {
        this.frames = frames;
        this.container = container;
        this.currentFrame = 0;
        this.animationId = null;
    }
    
    start() {
        const animate = () => {
            this.container.textContent = this.frames[this.currentFrame];
            this.currentFrame = (this.currentFrame + 1) % this.frames.length;
            this.animationId = setTimeout(animate, 50);
        };
        animate();
    }
    
    stop() {
        if (this.animationId) {
            clearTimeout(this.animationId);
        }
    }
}

const cubeFrames = [];

function generateCubeFrames() {
const size = 10;
    const frames = 60;
    
    for (let frame = 0; frame < frames; frame++) {
        const angle = (frame / frames) * Math.PI * 2;
        let cubeFrame = '';
        
        for (let y = -size; y <= size; y++) {
            let line = '';
            for (let x = -size; x <= size; x++) {
                const rotatedX = x - Math.cos(angle) - y - Math.sin(angle);
                const rotatedY = x + Math.sin(angle) + y + Math.cos(angle);
                
                if (Math.abs(rotatedX) <= size/2 && Math.abs(rotatedY) <= size/2) {
                    line += '#';
                } else {
                    line += ' ';
                }
            }
            cubeFrame += line + '\n';
        }
        cubeFrames.push(cubeFrame);
    }
}

generateCubeFrames();

const container = document.getElementById('animation-container');
const animator = new ASCIIAnimator(cubeFrames, container);
animator.start();
