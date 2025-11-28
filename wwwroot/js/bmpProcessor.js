class BmpProcessor {
    constructor() {
        this.sourceCanvas = document.getElementById('source-canvas');
        this.resultCanvas = document.getElementById('result-canvas');
        this.sourceCtx = this.sourceCanvas.getContext('2d');
        this.resultCtx = this.resultCanvas.getContext('2d');
        this.currentFile = null;
        this.setupEventListeners();
    }

    setupEventListeners() {
        const fileInput = document.getElementById('file-input');
        const openFileBtn = document.getElementById('open-file-btn');
        const generateBtn = document.getElementById('generate-btn');
        const saveBtn = document.getElementById('save-btn');

        openFileBtn.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        generateBtn.addEventListener('click', () => this.generatePattern());
        saveBtn.addEventListener('click', () => this.saveBMP());
    }

    async updateHistory() {
        try {
            const response = await fetch('/Home/PartialHistory', {
                method: 'GET',
                headers: {
                    'Content-Type': 'text/html',
                },
            });
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            // Отримуємо HTML-контент із відповіді
            const html = await response.text();

            // Вставляємо отриманий контент в #history-panel
            const historyPanel = document.getElementById('history-panel');
            historyPanel.innerHTML = html;
        } catch (error) {
            console.error('Error while updating history:', error);
        }
    }

    handleFileSelect(event) {
        const file = event.target.files[0];
        if (!file) return;

        // Перевірка розміру файлу (максимум 10 МБ)
        const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
        if (file.size > MAX_FILE_SIZE) {
            alert('Файл завеликий. Максимальний розмір: 10 МБ');
            return;
        }

        if (!file.name.toLowerCase().endsWith('.bmp')) {
            alert('Будь ласка, виберіть BMP файл!');
            return;
        }

        const reader = new FileReader();

        // Додаємо відстеження прогресу
        reader.onprogress = (e) => {
            if (e.lengthComputable) {
                const progress = Math.round((e.loaded / e.total) * 100);
                console.log(`Завантаження: ${progress}%`);
            }
        };

        reader.onload = (e) => {
            const arrayBuffer = e.target.result;
            const dataView = new DataView(arrayBuffer);

            // Перевірка заголовка BMP
            const signature = String.fromCharCode(dataView.getUint8(0)) + String.fromCharCode(dataView.getUint8(1));
            if (signature !== 'BM') {
                alert('Файл не є дійсним BMP.');
                return;
            }

            // Отримання кількості бітів на піксель
            const bpp = dataView.getUint16(28, true); // 28-й байт — Bits Per Pixel, little-endian
            if (bpp !== 24) {
                alert('Файл не є 24-розрядним BMP.');
                return;
            }

            // Якщо формат підходить, працюємо далі
            this.currentFile = file;

            const img = new Image();
            img.onload = () => {
                this.sourceCanvas.width = img.width;
                this.sourceCanvas.height = img.height;
                this.resultCanvas.width = img.width;
                this.resultCanvas.height = img.height;

                this.sourceCtx.drawImage(img, 0, 0);
            };
            img.src = URL.createObjectURL(file); // Використовуємо URL для зображення
        };

        reader.readAsArrayBuffer(file); // Читаємо файл як ArrayBuffer для аналізу заголовка
    }

    async generatePattern() {
        // Перевірка: є вибраний файл або canvas не порожній
        if (!this.currentFile) {
            if (this.isCanvasEmpty(this.sourceCanvas, '#ffffff')) {
                alert('Спочатку виберіть BMP файл для роботи!');
                return;
            }
        }

        const pattern = document.getElementById('pattern-select').value;
        const colorScheme = document.getElementById('color-scheme').value;
        const hideMessage = document.getElementById('hide-checkbox').checked;
        const message = document.getElementById('message-input').value;

        const width = this.sourceCanvas.width;
        const height = this.sourceCanvas.height;
        const imageData = this.resultCtx.createImageData(width, height);

        switch (pattern) {
            case 'spiral':
                this.generateSpiralPattern(imageData, width, height, colorScheme);
                break;
            case 'wave':
                this.generateWavePattern(imageData, width, height, colorScheme);
                break;
            case 'mosaic':
                this.generateMosaicPattern(imageData, width, height, colorScheme);
                break;
        }

        // Якщо потрібно приховати повідомлення
        if (hideMessage && message) {
            await steganography.hideMessage(imageData, message); 
        }

        this.resultCtx.putImageData(imageData, 0, 0);

        // Отримуємо зображення з source-canvas
        const originalImageDataUrl = this.sourceCanvas.toDataURL('image/png', 0.5);

        // Зберігаємо параметри на сервер
        this.saveSettingsToServer(pattern, colorScheme, originalImageDataUrl, hideMessage ? message : '');
    }

    saveSettingsToServer(pattern, colorScheme, originalImage, secretMessage) {
        const imgDataUrl = this.resultCanvas.toDataURL('image/png');

        fetch('/Home/SaveSettings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                lastBitMapAlgoritm: pattern,
                lastColorScheme: colorScheme,
                lastUpdateTime: new Date().toISOString(),
                secretMassege: secretMessage,
                originalImage: originalImage,
                outPutImage: imgDataUrl,
            })
        }).then(response => {
            if (!response.ok) {
                throw new Error("Не вдалося зберегти параметри.");
            }
            console.log("Параметри збережено успішно.");
            this.updateHistory();
        }).catch(error => {
            console.error("Помилка при збереженні параметрів:", error);
        });
    }

    generateSpiralPattern(imageData, width, height, colorScheme) {
        const centerX = width / 2;
        const centerY = height / 2;
        const data = imageData.data;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                const dx = x - centerX;
                const dy = y - centerY;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const angle = Math.atan2(dy, dx);
                
                const spiral = (distance + angle * 10) % 50;
                const colors = this.getColorScheme(colorScheme, spiral / 50);

                data[index] = colors.r;     // R
                data[index + 1] = colors.g; // G
                data[index + 2] = colors.b; // B
                data[index + 3] = 255;      // A
            }
        }
    }

    generateWavePattern(imageData, width, height, colorScheme) {
        const data = imageData.data;
        const frequency = 0.05;
        const amplitude = 30;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                const wave = Math.sin(x * frequency) * amplitude + 
                           Math.cos(y * frequency) * amplitude;
                const normalized = (wave + amplitude) / (amplitude * 2);
                
                const colors = this.getColorScheme(colorScheme, normalized);

                data[index] = colors.r;
                data[index + 1] = colors.g;
                data[index + 2] = colors.b;
                data[index + 3] = 255;
            }
        }
    }

    generateMosaicPattern(imageData, width, height, colorScheme) {
        const data = imageData.data;
        const tileSize = 20;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const index = (y * width + x) * 4;
                const tileX = Math.floor(x / tileSize);
                const tileY = Math.floor(y / tileSize);
                const normalized = ((tileX + tileY) % 2) / 1;
                
                const colors = this.getColorScheme(colorScheme, normalized);

                data[index] = colors.r;
                data[index + 1] = colors.g;
                data[index + 2] = colors.b;
                data[index + 3] = 255;
            }
        }
    }

    getColorScheme(scheme, value) {
        switch (scheme) {
            case 'scheme1': // Синьо-жовтий
                return {
                    r: Math.round(255 * value),
                    g: Math.round(255 * value),
                    b: Math.round(255 * (1 - value))
                };
            case 'scheme2': // Зелено-фіолетовий
                return {
                    r: Math.round(255 * (1 - value)),
                    g: Math.round(255 * value),
                    b: Math.round(255 * value)
                };
            case 'scheme3': // Червоно-синій
                return {
                    r: Math.round(255 * value),
                    g: 0,
                    b: Math.round(255 * (1 - value))
                };
        }
    }

    saveBMP() {
        if (this.isCanvasEmpty(this.resultCanvas)) {
            alert('Спочатку створіть зображення!');
            return;
        }

        try {
            // Отримуємо дані пікселів з Canvas
            const ctx = this.resultCanvas.getContext('2d');
            const imageData = ctx.getImageData(0, 0, this.resultCanvas.width, this.resultCanvas.height);

            // Конвертуємо дані в формат BMP
            const bmpBuffer = this.createBMPBuffer(imageData);

            // Створюємо файл Blob
            const blob = new Blob([bmpBuffer], { type: 'image/bmp' });

            // Створюємо унікальне ім'я файлу
            const timestamp = new Date().toISOString().slice(0, 19).replace(/[:]/g, '-');
            const filename = `result_${timestamp}.bmp`;

            // Створюємо посилання для завантаження
            const link = document.createElement('a');
            link.download = filename;
            link.href = URL.createObjectURL(blob);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

        } catch (error) {
            alert('Помилка при збереженні файлу: ' + error.message);
        }
    }

    //важливо
    createBMPBuffer(imageData) {
        const width = imageData.width;
        const height = imageData.height;
        const rowSize = Math.ceil((width * 3) / 4) * 4; // Кількість байтів в одному рядку (вирівнювання до 4)
        const pixelArraySize = rowSize * height;
        const headerSize = 54; // Розмір заголовка BMP
        const fileSize = headerSize + pixelArraySize;

        const buffer = new ArrayBuffer(fileSize);
        const view = new DataView(buffer);

        // Заголовок файлу BMP
        view.setUint16(0, 0x4D42, true); // 'BM'
        view.setUint32(2, fileSize, true); // Розмір файлу
        view.setUint32(10, headerSize, true); // Початок піксельних даних

        // Заголовок DIB
        view.setUint32(14, 40, true); // Розмір заголовка DIB
        view.setInt32(18, width, true); // Ширина
        view.setInt32(22, -height, true); // Висота (негативна для перевернутого порядку)
        view.setUint16(26, 1, true); // Кількість площин (завжди 1)
        view.setUint16(28, 24, true); // Біт на піксель (24 для RGB)
        view.setUint32(34, pixelArraySize, true); // Розмір піксельного масиву

        // Піксельні дані
        const pixels = new Uint8Array(buffer, headerSize);
        const data = imageData.data;

        for (let y = 0; y < height; y++) {
            const rowOffset = y * rowSize;
            for (let x = 0; x < width; x++) {
                const pixelOffset = (x + y * width) * 4;
                const destOffset = rowOffset + x * 3;

                // Записуємо RGB (пропускаємо альфа-канал)
                pixels[destOffset] = data[pixelOffset + 2]; // Blue
                pixels[destOffset + 1] = data[pixelOffset + 1]; // Green
                pixels[destOffset + 2] = data[pixelOffset]; // Red
            }
        }

        return buffer;
    }

    isCanvasEmpty(canvas, defaultColor = '#ffffff') {
        if (!canvas || canvas.width === 0 || canvas.height === 0) {
            console.log('Canvas не існує або має нульові розміри');
            return true; 
        }

        const context = canvas.getContext('2d');
        if (!context) {
            console.log('// Canvas не має контексту');
            return true; 
        }

        const imageData = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const r = parseInt(defaultColor.slice(1, 3), 16);
        const g = parseInt(defaultColor.slice(3, 5), 16);
        const b = parseInt(defaultColor.slice(5, 7), 16);

        for (let i = 0; i < imageData.length; i += 4) {
            if (imageData[i] !== r || imageData[i + 1] !== g || imageData[i + 2] !== b || imageData[i + 3] !== 255) {
                return false; // Знайдено піксель, який не відповідає defaultColor
            }
        }

        console.log('Усі пікселі відповідають defaultColor');
        return true; 
    }

}


