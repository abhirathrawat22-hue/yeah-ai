const chat = document.getElementById("chat");
const form = document.getElementById("chatForm");
const messageInput = document.getElementById("message");
const sendBtn = document.getElementById("sendBtn");
const plusBtn = document.getElementById("plusBtn");
const plusMenu = document.getElementById("plusMenu");
const attachFileBtn = document.getElementById("attachFileBtn");
const fileInput = document.getElementById("fileInput");
const modeBadge = document.getElementById("modeBadge");
const modeLabel = document.getElementById("modeLabel");
const clearModeBtn = document.getElementById("clearModeBtn");
const sidebar = document.querySelector(".sidebar");
const menuBtn = document.getElementById("menuBtn");
const newChatBtn = document.getElementById("newChat");

const MODE_LABELS = {
    chat: "Chat mode",
    study: "Study & explain",
    brainstorm: "Brainstorm & plan",
    translate: "Translate (EN ↔ HI)"
};

let history = [];
let mode = "chat";
let attachedFile = null;

function updateBadge() {
    const parts = [];
    if (mode !== "chat") parts.push(MODE_LABELS[mode] || mode);
    if (attachedFile) parts.push(`File: ${attachedFile.name}`);

    if (parts.length === 0) {
        modeBadge.hidden = true;
    } else {
        modeLabel.textContent = parts.join(" • ");
        modeBadge.hidden = false;
    }
}

function setMode(nextMode) {
    mode = nextMode;
    messageInput.placeholder =
        mode === "translate"
            ? "Paste English or Hindi text to translate..."
            : mode === "study"
              ? "What topic should Yeah AI explain step by step?"
              : mode === "brainstorm"
                ? "What idea or plan should Yeah AI brainstorm?"
                : "Message Yeah AI...";
    updateBadge();
    plusMenu.classList.remove("open");
}

function addMessage(text, type) {
    const div = document.createElement("div");
    div.className = "message " + type;
    div.textContent = text;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
}

function showWelcome() {
    chat.innerHTML = `
        <div class="welcome">
            <h1>Welcome to Yeah AI!</h1>
            <p>Ask anything, attach a text/code file, or click + for modes.</p>
        </div>
    `;
}

plusBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    plusMenu.classList.toggle("open");
});

document.querySelectorAll(".plus-menu button[data-mode]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        setMode(btn.dataset.mode);
        messageInput.focus();
    });
});

attachFileBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    plusMenu.classList.remove("open");
    fileInput.click();
});

fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;

    const text = await file.text();
    attachedFile = {
        name: file.name,
        content: text.slice(0, 12000)
    };
    updateBadge();
    messageInput.focus();
});

clearModeBtn.addEventListener("click", (e) => {
    e.preventDefault();
    mode = "chat";
    attachedFile = null;
    fileInput.value = "";
    messageInput.placeholder = "Message Yeah AI...";
    updateBadge();
    messageInput.focus();
});

menuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    sidebar.classList.toggle("open");
});

newChatBtn.addEventListener("click", () => {
    history = [];
    attachedFile = null;
    fileInput.value = "";
    setMode("chat");
    showWelcome();
});

document.addEventListener("click", (e) => {
    if (!e.target.closest(".plus-wrap")) {
        plusMenu.classList.remove("open");
    }
    if (sidebar && !e.target.closest(".sidebar") && !e.target.closest("#menuBtn")) {
        sidebar.classList.remove("open");
    }
});

messageInput.addEventListener("input", () => {
    messageInput.style.height = "auto";
    messageInput.style.height = Math.min(messageInput.scrollHeight, 150) + "px";
});

messageInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
    }
});

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const rawMessage = messageInput.value.trim();
    if (!rawMessage && !attachedFile) return;

    const welcome = chat.querySelector(".welcome");
    if (welcome) welcome.remove();

    const displayText = attachedFile
        ? `${rawMessage || "Please review this file."}\n[Attached: ${attachedFile.name}]`
        : rawMessage;

    addMessage(displayText, "user");

    const payloadMessage = attachedFile
        ? `${rawMessage || "Please review and summarize this file."}\n\n--- File: ${attachedFile.name} ---\n${attachedFile.content}`
        : rawMessage;

    messageInput.value = "";
    messageInput.style.height = "auto";
    attachedFile = null;
    fileInput.value = "";
    updateBadge();
    sendBtn.disabled = true;

    const loading = addMessage("Yeah AI is thinking...", "bot");

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: payloadMessage, history, mode })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || `Request failed (${response.status})`);
        }

        const replyText = data.reply || "No response text returned.";
        loading.textContent = replyText;
        history.push(
            { role: "user", content: payloadMessage },
            { role: "assistant", content: replyText }
        );
    } catch (error) {
        loading.textContent = "Error: " + (error.message || "Failed to fetch");
    } finally {
        sendBtn.disabled = false;
        messageInput.focus();
        chat.scrollTop = chat.scrollHeight;
    }
});
