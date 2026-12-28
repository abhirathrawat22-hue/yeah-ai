const chat = document.getElementById("chat");
const form = document.getElementById("chatForm");
const messageInput = document.getElementById("message");
const sendBtn = document.getElementById("sendBtn");
const plusBtn = document.getElementById("plusBtn");
const plusMenu = document.getElementById("plusMenu");
const imageModeBtn = document.getElementById("imageModeBtn");
const modeBadge = document.getElementById("modeBadge");
const clearModeBtn = document.getElementById("clearModeBtn");
const sidebar = document.querySelector(".sidebar");
const menuBtn = document.getElementById("menuBtn");
const newChatBtn = document.getElementById("newChat");

let history = [];
let mode = "chat";

function setMode(nextMode) {
    mode = nextMode;
    const isImage = mode === "image";
    if (modeBadge) modeBadge.hidden = !isImage;
    if (messageInput) {
        messageInput.placeholder = isImage
            ? "Describe the image you want Yeah AI to create..."
            : "Message Yeah AI...";
    }
    if (plusMenu) plusMenu.classList.remove("open");
}

if (plusBtn && plusMenu) {
    plusBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        plusMenu.classList.toggle("open");
    });
}

if (imageModeBtn) {
    imageModeBtn.addEventListener("click", () => {
        setMode("image");
        messageInput?.focus();
    });
}

if (clearModeBtn) {
    clearModeBtn.addEventListener("click", () => {
        setMode("chat");
        messageInput?.focus();
    });
}

if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        sidebar.classList.toggle("open");
    });
}

if (newChatBtn) {
    newChatBtn.addEventListener("click", () => {
        history = [];
        setMode("chat");
        chat.innerHTML = `
            <div class="welcome">
                <h1>Welcome to Yeah AI!</h1>
                <p>Your personal AI assistant. Ask me anything or click + for images.</p>
            </div>
        `;
    });
}

document.addEventListener("click", (e) => {
    if (plusMenu && !e.target.closest(".plus-wrap")) {
        plusMenu.classList.remove("open");
    }
    if (sidebar && !e.target.closest(".sidebar") && !e.target.closest("#menuBtn")) {
        sidebar.classList.remove("open");
    }
});
