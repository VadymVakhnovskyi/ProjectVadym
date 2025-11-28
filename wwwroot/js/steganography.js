class Steganography {
    constructor() {
        this.hideCheckbox = document.getElementById('hide-checkbox');
        this.messageInput = document.getElementById('message-input');
        this.messageOutput = document.getElementById('message-output');
        this.bmpFileInput = document.getElementById('bmp-file');

        this.setupEventListeners();
    }

    setupEventListeners() {
        this.bmpFileInput.addEventListener('change', (e) => this.handleFileForExtraction(e));
    }

    async handleFileForExtraction(event) {
        const file = event.target.files[0]; // перший елемент з інпуту
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            const img = new Image();
            img.onload = async () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0); //  малюємо в канвасі зображення (юзер не бачитиме)

                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height); //отримуємо піксельні дані зображення
                const message = await this.extractMessageFromImageData(imageData);

                this.messageOutput.value = message;
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }


    //функція яка ховає повідомлення
    async hideMessage(imageData, message) {
        return new Promise((resolve) => {
            const encoder = new TextEncoder();
            const signature = encoder.encode("MSG"); // сигнатура, щоб потім зрозуміти чи є повідомлення в файлі
            const messageBytes = encoder.encode(message);

            // Об'єднуємо сигнатуру та повідомлення
            const fullMessage = new Uint8Array(signature.length + messageBytes.length);
            fullMessage.set(signature, 0);
            fullMessage.set(messageBytes, signature.length);

            const messageBits = [];
            for (let i = 0; i < fullMessage.length; i++) {
                for (let bit = 7; bit >= 0; bit--) {
                    messageBits.push((fullMessage[i] >> bit) & 1);
                }
            }

            // Додаємо нуль-термінатор
            for (let bit = 7; bit >= 0; bit--) {
                messageBits.push(0);
            }

            const requiredBits = messageBits.length;
            const availableBits = imageData.data.length / 4 * 3;

            if (requiredBits > availableBits) {
                alert('Повідомлення занадто довге для цього зображення');
                return resolve(null);
            }

            let bitIndex = 0;
            const data = imageData.data;

            for (let i = 0; i < data.length && bitIndex < messageBits.length; i += 4) {
                for (let j = 0; j < 3 && bitIndex < messageBits.length; j++) {
                    data[i + j] = (data[i + j] & 0xFE) | messageBits[bitIndex];
                    bitIndex++;
                }
            }

            resolve(imageData);
        });
    }

    // витягуємо повідомлення зі змінених піксельних даних
    // можемо навіть з png зображення дістати повідомлення
    async extractMessageFromImageData(imageData) {
        return new Promise((resolve) => {
            const data = imageData.data;
            const messageBits = [];

            for (let i = 0; i < data.length; i += 4) {
                for (let j = 0; j < 3; j++) {
                    messageBits.push(data[i + j] & 1);
                }
            }

            const messageBytes = [];
            let currentByte = 0;
            let bitCount = 0;

            for (let i = 0; i < messageBits.length; i++) {
                currentByte = (currentByte << 1) | messageBits[i];
                bitCount++;

                if (bitCount === 8) {
                    if (currentByte === 0) break;
                    messageBytes.push(currentByte);
                    currentByte = 0;
                    bitCount = 0;
                }
            }

            if (messageBytes.length < 3) {
                return resolve("Message was not found");
            }

            const decoder = new TextDecoder();
            const fullMessage = decoder.decode(new Uint8Array(messageBytes));

            // Перевірка сигнатури
            if (!fullMessage.startsWith("MSG")) { // так ще відсіюємо сміття від повідомлення
                return resolve("Message was not found");
            }

            const actualMessage = fullMessage.substring(3); // без "MSG"
            resolve(actualMessage);
        });
    }

    loadImage(file) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const reader = new FileReader();

            reader.onload = (e) => {
                img.onload = () => resolve(img);
                img.onerror = reject;
                img.src = e.target.result;
            };

            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }
}
