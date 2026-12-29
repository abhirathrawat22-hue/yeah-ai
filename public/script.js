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

function addMessage(text, type) {
    if (!chat) return null;
    const div = document.createElement("div");
    div.className = "message " + type;
    div.textContent = text;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
}

function setImageMessage(container, imageUrl, promptText) {
    if (!container) return;
    container.textContent = "";

    const label = document.createElement("div");
    label.textContent = `Generated image for: "${promptText}"`;

    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = promptText;

    const dl = document.createElement("a");
    dl.href = imageUrl;
    dl.download = "yeah-ai-image.png";
    dl.textContent = "Download image";
    dl.style.display = "inline-block";
    dl.style.marginTop = "8px";
    dl.style.color = "#c2e7ff";

    container.appendChild(label);
    container.appendChild(img);
    container.appendChild(dl);
}

function showWelcome() {
    if (!chat) return;
    chat.innerHTML = `
        <div class="welcome">
            <h1>Welcome to Yeah AI!</h1>
            <p>Your personal AI assistant. Ask me anything or click + for images.</p>
        </div>
    `;
}

if (plusBtn && plusMenu) {
    plusBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        plusMenu.classList.toggle("open");
    });
}

if (imageModeBtn) {
    imageModeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        setMode("image");
        messageInput?.focus();
    });
}

if (clearModeBtn) {
    clearModeBtn.addEventListener("click", (e) => {
        e.preventDefault();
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
        showWelcome();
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

if (messageInput) {
    messageInput.addEventListener("input", () => {
        messageInput.style.height = "auto";
        messageInput.style.height = Math.min(messageInput.scrollHeight, 150) + "px";
    });

    messageInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            form?.requestSubmit();
        }
    });
}

if (form) {
    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const message = messageInput ? messageInput.value.trim() : "";
        if (!message) return;

        const welcome = chat?.querySelector(".welcome");
        if (welcome) welcome.remove();

        addMessage(message, "user");
        if (messageInput) {
            messageInput.value = "";
            messageInput.style.height = "auto";
        }
        if (sendBtn) sendBtn.disabled = true;

        const loading = addMessage(
            mode === "image" ? "Yeah AI is creating your image..." : "Yeah AI is thinking...",
            "bot"
        );

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message, history, mode })
            });

            const rawText = await response.text();
            let data = {};
            try {
                data = rawText ? JSON.parse(rawText) : {};
            } catch {
                throw new Error(rawText || `HTTP ${response.status}`);
            }

            if (!response.ok) {
                throw new Error(data.error || `Request failed (${response.status})`);
            }

            if (data.type === "image" && data.imageUrl) {
                setImageMessage(loading, data.imageUrl, message);
                history.push(
                    { role: "user", content: `[Image request] ${message}` },
                    { role: "assistant", content: "[Generated an image]" }
                );
            } else {
                const replyText = data.reply || "No response text returned.";
                if (loading) loading.textContent = replyText;
                history.push(
                    { role: "user", content: message },
                    { role: "assistant", content: replyText }
                );
            }
        } catch (error) {
            if (loading) {
                loading.textContent = "Error: " + (error?.message || "Failed to fetch");
            }
        } finally {
            if (sendBtn) sendBtn.disabled = false;
            messageInput?.focus();
            if (chat) chat.scrollTop = chat.scrollHeight;
        }
    });
}
