const chat = document.getElementById("chat");
const form = document.getElementById("chatForm");
const messageInput = document.getElementById("message");
const sendBtn = document.getElementById("sendBtn");
const plusBtn = document.getElementById("plusBtn");
const plusMenu = document.getElementById("plusMenu");
const imageModeBtn = document.getElementById("imageModeBtn");
const modeBadge = document.getElementById("modeBadge");
const clearModeBtn = document.getElementById("clearModeBtn");

let history = [];
let mode = "chat";

function setMode(nextMode) {
    mode = nextMode;
    const isImage = mode === "image";
    modeBadge.hidden = !isImage;
    messageInput.placeholder = isImage
        ? "Describe the image you want Yeah AI to create..."
        : "Message Yeah AI...";
    plusMenu.hidden = true;
}

function addMessage(text, type) {
    const div = document.createElement("div");
    div.className = "message " + type;
    div.textContent = text;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
}

function setImageMessage(container, imageUrl, promptText) {
    container.textContent = "";
    const label = document.createElement("div");
    label.textContent = `Generated image for: "${promptText}"`;
    const img = document.createElement("img");
    img.src = imageUrl;
    img.alt = promptText;
    container.appendChild(label);
    container.appendChild(img);
}

function showWelcome() {
    chat.innerHTML = `
        <div class="welcome">
            <h1>Welcome to Yeah AI!</h1>
            <p>Your personal AI assistant. Ask me anything or click + for images.</p>
        </div>
    `;
}

plusBtn.addEventListener("click", () => {
    plusMenu.hidden = !plusMenu.hidden;
});

imageModeBtn.addEventListener("click", () => {
    setMode("image");
    messageInput.focus();
});

clearModeBtn.addEventListener("click", () => {
    setMode("chat");
    messageInput.focus();
});

document.addEventListener("click", (e) => {
    if (!e.target.closest(".plus-wrap")) {
        plusMenu.hidden = true;
    }
});

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const message = messageInput.value.trim();
    if (!message) return;

    const welcome = document.querySelector(".welcome");
    if (welcome) welcome.remove();

    addMessage(message, "user");
    messageInput.value = "";
    sendBtn.disabled = true;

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

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || "Request failed");
        }

        if (data.type === "image" && data.imageUrl) {
            setImageMessage(loading, data.imageUrl, message);
            history.push(
                { role: "user", content: `[Image request] ${message}` },
                { role: "assistant", content: "[Generated an image]" }
            );
        } else {
            loading.textContent = data.reply;
            history.push(
                { role: "user", content: message },
                { role: "assistant", content: data.reply }
            );
        }
    } catch (error) {
        loading.textContent = "Error: " + error.message;
    }

    sendBtn.disabled = false;
    messageInput.focus();
    chat.scrollTop = chat.scrollHeight;
});

document.getElementById("newChat").addEventListener("click", () => {
    history = [];
    setMode("chat");
    showWelcome();
});

document.getElementById("menuBtn").addEventListener("click", () => {
    alert("Sidebar menu will be added in a future update!");
});

messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
    }
});
