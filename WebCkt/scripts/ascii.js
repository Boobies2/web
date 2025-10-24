
class RandomTextAnimator {
  constructor(element, options = {}) {
    this.element = element;
    this.finalText = element.dataset.text || element.textContent;
    this.speed = options.speed || 100;
    this.chars = options.chars || 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
    this.currentIndex = 0;
    this.currentText = '';
    this.isAnimating = false;
              
    this.init();
  }

  init() {
    this.element.textContent = '';
    this.animate();
  }
          
  randomChar() {
    return this.chars[Math.floor(Math.random() * this.chars.length)];
  }
            
  animate() {
    if (this.currentIndex < this.finalText.length) {
      this.isAnimating = true;
                  
      let tempText = this.currentText;
      for (let i = this.currentIndex; i < this.finalText.length; i++) {
        if (i === this.currentIndex) {
          tempText += this.finalText[i];
        } else {
          tempText += this.randomChar();
        }
      }
                    
      this.element.textContent = tempText;
      this.currentText += this.finalText[this.currentIndex];
      this.currentIndex++;
                    
      setTimeout(() => this.animate(), this.speed);
    } else {
      this.isAnimating = false;
      this.element.textContent = this.finalText;
    }
  }
            
  restart() {
    this.currentIndex = 0;
    this.currentText = '';
    this.animate();
  }
}

// Автоматическая инициализация для всех элементов с классом random-text
document.addEventListener('DOMContentLoaded', function() {
  const textElements = document.querySelectorAll('.animation-text');
  textElements.forEach(element => {
    new RandomTextAnimator(element, {
      speed: 80,
      chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz1234567890.:"+-*/='
    });
  });
});

