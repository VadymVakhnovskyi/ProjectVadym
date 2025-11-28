// Оголошуємо змінні для екземплярів класів у глобальній області видимості
let bmpProcessor;
let steganography;

document.addEventListener('DOMContentLoaded', () => {
    // Перевіряємо наявність всіх необхідних елементів
    const requiredElements = [
        'source-canvas',
        'result-canvas',
        'pattern-select',
        'color-scheme',
        'message-input',
        'hide-checkbox',
        'message-output',
        'bmp-file'
    ];

    const missingElements = requiredElements.filter(id => !document.getElementById(id));
    if (missingElements.length > 0) {
        console.error('Відсутні необхідні елементи:', missingElements);
        return;
    }

    // Ініціалізуємо класи (тільки один раз!)
    bmpProcessor = new BmpProcessor();
    steganography = new Steganography();

    // Встановлюємо розміри canvas за замовчуванням
    const defaultSize = 400;
    bmpProcessor.sourceCanvas.width = defaultSize;
    bmpProcessor.sourceCanvas.height = defaultSize;
    bmpProcessor.resultCanvas.width = defaultSize;
    bmpProcessor.resultCanvas.height = defaultSize;

    // Очищаємо canvas
    bmpProcessor.sourceCtx.fillStyle = '#ffffff';
    bmpProcessor.sourceCtx.fillRect(0, 0, defaultSize, defaultSize);
    bmpProcessor.resultCtx.fillStyle = '#ffffff';
    bmpProcessor.resultCtx.fillRect(0, 0, defaultSize, defaultSize);

    // Оновлюємо історію при завантаженні сторінки
    bmpProcessor.updateHistory();
});