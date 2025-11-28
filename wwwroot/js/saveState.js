//дума моя дума
//деякі параметри у випадку коли користувач їх змінив і не створив за ними зображення зберігаєми в localStorage
document.addEventListener("DOMContentLoaded", function () {
    const patternSelect = document.getElementById("pattern-select");
    const colorSchemeSelect = document.getElementById("color-scheme");
    const messageInput = document.getElementById("message-input");
    const generateBtn = document.getElementById("generate-btn");
    const hideCheckbox = document.getElementById("hide-checkbox");
    
    const userId = getCurrentUserId();

    if (!userId) {
        console.error("Не вдалося отримати ідентифікатор користувача.");
    }

    const storedUserId = localStorage.getItem("userId");
    if (storedUserId && storedUserId !== userId) {
        console.log("Користувач змінився, очищення даних старого користувача.");
        clearAllUserData(storedUserId); // Очищення даних попереднього користувача
    }

    localStorage.setItem("userId", userId);

    const getKey = (key) => `${userId}_${key}`;

    // Зчитування збережених значень
    const savedPattern = localStorage.getItem(getKey("lastPattern"));
    const savedColorScheme = localStorage.getItem(getKey("lastColorScheme"));
    const savedMessage = localStorage.getItem(getKey("lastMessage"));
    const savedHideCheckboxState = localStorage.getItem(getKey("hideCheckboxState"));

    // Встановлення збережених значень
    if (savedPattern && patternSelect) {
        patternSelect.value = savedPattern;
    }

    if (savedColorScheme && colorSchemeSelect) {
        colorSchemeSelect.value = savedColorScheme;
    }

    if (savedMessage && messageInput) {
        messageInput.value = savedMessage;
    }

    if (savedHideCheckboxState !== null && hideCheckbox) {
        hideCheckbox.checked = savedHideCheckboxState === "true";
    }

    // Збереження значень у localStorage при зміні
    if (patternSelect) {
        patternSelect.addEventListener("change", () => {
            localStorage.setItem(getKey("lastPattern"), patternSelect.value);
        });
    }

    if (colorSchemeSelect) {
        colorSchemeSelect.addEventListener("change", () => {
            localStorage.setItem(getKey("lastColorScheme"), colorSchemeSelect.value);
        });
    }

    if (messageInput) {
        messageInput.addEventListener("input", () => {
            localStorage.setItem(getKey("lastMessage"), messageInput.value);
        });
    }

    if (hideCheckbox) {
        hideCheckbox.addEventListener("change", () => {
            localStorage.setItem(getKey("hideCheckboxState"), hideCheckbox.checked);
        });
    }

    // Очищення збережених даних
    const clearStoredData = () => {
        localStorage.removeItem(getKey("lastPattern"));
        localStorage.removeItem(getKey("lastColorScheme"));
        localStorage.removeItem(getKey("lastMessage"));
        localStorage.removeItem(getKey("hideCheckboxState"));
    };

    function clearAllUserData(userId) {
        Object.keys(localStorage).forEach((key) => {
            if (key.startsWith(`${userId}_`)) {
                localStorage.removeItem(key);
            }
        });
    }

    //очищуємо, так як параметри вже будуть відправлені на сервер
    if (generateBtn) {
        generateBtn.addEventListener("click", clearStoredData);
    }
});

function getCurrentUserId() {
    const usernameElement = document.getElementById('user-username');

    if (!usernameElement) {
        console.warn('Користувач не увійшов у систему.');
        return null; 
    }

    const username = usernameElement.getAttribute('data-username');

    if (!username) {
        console.warn('Не вдалося отримати username.');
        return null;
    }

    return btoa(username);
}