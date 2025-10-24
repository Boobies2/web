// Создаем карусель отзывов
function initReviewsCarousel() {
    const reviewsContainer = document.querySelector('.reviews');
    const reviewItems = document.querySelectorAll('.review-item');
    
    // Если отзывов нет или всего один, не инициализируем карусель
    if (reviewItems.length <= 1) {
        console.log('Недостаточно отзывов для карусели');
        return;
    }
    
    console.log('Найдено отзывов:', reviewItems.length);
    
    // Сохраняем оригинальный HTML
    const originalHTML = reviewsContainer.innerHTML;
    
    // Перестраиваем структуру для карусели
    reviewsContainer.innerHTML = '';
    reviewsContainer.classList.add('reviews-carousel');
    
    // Создаем контейнер для трека
    const track = document.createElement('div');
    track.className = 'carousel-track';
    
    // Копируем все отзывы в трек
    reviewItems.forEach(item => {
        const clone = item.cloneNode(true);
        track.appendChild(clone);
    });
    
    reviewsContainer.appendChild(track);
    
    // Добавляем индикаторы
    const indicators = document.createElement('div');
    indicators.className = 'carousel-indicators';
    
    for (let i = 0; i < reviewItems.length; i++) {
        const indicator = document.createElement('button');
        indicator.className = 'indicator';
        if (i === 0) indicator.classList.add('active');
        indicator.setAttribute('aria-label', `Перейти к отзыву ${i + 1}`);
        indicator.addEventListener('click', () => goToSlide(i));
        indicators.appendChild(indicator);
    }
    
    reviewsContainer.appendChild(indicators);
    
    // Переменные для управления каруселью
    let currentIndex = 0;
    let isDragging = false;
    let startX = 0;
    let currentX = 0;
    let autoPlayInterval;
    
    const trackElement = track;
    const items = Array.from(track.children);
    const itemWidth = items[0].offsetWidth + 20; // width + gap
    
    // Устанавливаем начальную позицию
    updateCarousel();
    
    // Функции карусели
    function updateCarousel() {
        const translateX = -currentIndex * itemWidth;
        trackElement.style.transform = `translateX(${translateX}px)`;
        updateIndicators();
    }
    
    function updateIndicators() {
        const indicators = document.querySelectorAll('.indicator');
        indicators.forEach((indicator, index) => {
            indicator.classList.toggle('active', index === currentIndex);
        });
    }
    
    function nextSlide() {
        currentIndex = (currentIndex + 1) % items.length;
        updateCarousel();
    }
    
    function prevSlide() {
        currentIndex = (currentIndex - 1 + items.length) % items.length;
        updateCarousel();
    }
    
    function goToSlide(index) {
        currentIndex = index;
        updateCarousel();
    }
    
    // Обработчики событий для drag
    trackElement.addEventListener('mousedown', startDrag);
    trackElement.addEventListener('touchstart', startDrag);
    
    trackElement.addEventListener('mousemove', drag);
    trackElement.addEventListener('touchmove', drag);
    
    trackElement.addEventListener('mouseup', endDrag);
    trackElement.addEventListener('touchend', endDrag);
    trackElement.addEventListener('mouseleave', endDrag);
    
    function startDrag(e) {
        isDragging = true;
        startX = e.type === 'mousedown' ? e.clientX : e.touches[0].clientX;
        currentX = startX;
        trackElement.style.transition = 'none';
        stopAutoPlay();
    }
    
    function drag(e) {
        if (!isDragging) return;
        
        e.preventDefault();
        const clientX = e.type === 'mousemove' ? e.clientX : e.touches[0].clientX;
        const diff = clientX - currentX;
        currentX = clientX;
        
        const currentTranslate = -currentIndex * itemWidth;
        const newTranslate = (parseInt(trackElement.style.transform.replace('translateX(', '').replace('px)', '')) || currentTranslate) + diff;
        
        trackElement.style.transform = `translateX(${newTranslate}px)`;
    }
    
    function endDrag(e) {
        if (!isDragging) return;
        isDragging = false;
        
        const endX = e.type === 'mouseup' ? e.clientX : e.changedTouches[0].clientX;
        const diff = startX - endX;
        
        trackElement.style.transition = 'transform 0.3s ease';
        
        // Определяем направление свайпа
        if (Math.abs(diff) > 50) { // Минимальное расстояние для свайпа
            if (diff > 0) {
                nextSlide();
            } else {
                prevSlide();
            }
        } else {
            // Если свайп был коротким, возвращаем к текущему слайду
            updateCarousel();
        }
        
        startAutoPlay();
    }
    
    // Автопрокрутка
    function startAutoPlay() {
        stopAutoPlay();
        autoPlayInterval = setInterval(nextSlide, 4000);
    }
    
    function stopAutoPlay() {
        if (autoPlayInterval) {
            clearInterval(autoPlayInterval);
        }
    }
    
    // Останавливаем автопрокрутку при наведении
    reviewsContainer.addEventListener('mouseenter', stopAutoPlay);
    reviewsContainer.addEventListener('mouseleave', startAutoPlay);
    
    // Обработка ресайза
    window.addEventListener('resize', () => {
        // Пересчитываем ширину элемента
        const newItemWidth = items[0].offsetWidth + 20;
        if (newItemWidth !== itemWidth) {
            updateCarousel();
        }
    });
    
    // Запускаем автопрокрутку
    startAutoPlay();
    
    console.log('Карусель инициализирована успешно');
}

// Добавляем CSS стили
function addCarouselStyles() {
    if (document.querySelector('#reviews-carousel-styles')) return;
    
    const styles = `
        .reviews-carousel {
            position: relative;
            overflow: hidden;
            width: 100%;
            padding: 20px 0;
        }
        
        .carousel-track {
            display: flex;
            gap: 20px;
            transition: transform 0.3s ease;
            will-change: transform;
        }
        
        .carousel-track .review-item {
            flex: 0 0 auto;
            width: 300px;
            transition: transform 0.2s ease;
        }
        
        .carousel-track .review-item:hover {
            transform: translateY(-5px);
        }
        
        .carousel-indicators {
            display: flex;
            justify-content: center;
            gap: 10px;
            margin-top: 20px;
        }
        
        .indicator {
            width: 12px;
            height: 12px;
            border-radius: 50%;
            border: none;
            background: rgba(255, 255, 255, 0.5);
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .indicator.active {
            background: white;
            transform: scale(1.2);
        }
        
        .indicator:hover {
            background: rgba(255, 255, 255, 0.8);
        }
        
        /* Адаптивность */
        @media (max-width: 768px) {
            .carousel-track .review-item {
                width: 280px;
            }
        }
        
        @media (max-width: 480px) {
            .carousel-track .review-item {
                width: 250px;
            }
            
            .reviews-carousel {
                padding: 10px 0;
            }
        }
    `;
    
    const styleElement = document.createElement('style');
    styleElement.id = 'reviews-carousel-styles';
    styleElement.textContent = styles;
    document.head.appendChild(styleElement);
}

// Инициализация когда DOM загружен
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM загружен, инициализируем карусель...');
    addCarouselStyles();
    setTimeout(initReviewsCarousel, 100); // Небольшая задержка для гарантии
});

// Альтернативная инициализация если DOM уже загружен
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initReviewsCarousel);
} else {
    setTimeout(initReviewsCarousel, 100);
}