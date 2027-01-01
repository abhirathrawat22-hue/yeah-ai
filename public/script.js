const STORAGE_KEY = "yeah_ai_chats_v1";

const chat = document.getElementById("chat");
const chatList = document.getElementById("chatList");
const headerTitle = document.getElementById("headerTitle");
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

let sessions = loadSessions();
let activeSessionId = sessions[0]?.id || createAndSaveEmptySession();
let attachedFile = null;

function createId() {
    return "chat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
}

function createEmptySession() {
    return {
        id: createId(),
        title: "New Chat",
        mode: "chat",
        history: [],
        messages: []
    };
}

function loadSessions() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveSessions() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, 50)));
    } catch {
        // Ignore storage quota errors
    }
}

function createAndSaveEmptySession() {
    const fresh = createEmptySession();
    sessions.unshift(fresh);
    saveSessions();
    return fresh.id;
}

function getActiveSession() {
    let current = sessions.find((s) => s.id === activeSessionId);
    if (!current) {
        current = createEmptySession();
        sessions.unshift(current);
        activeSessionId = current.id;
        saveSessions();
    }
    return current;
}

function makeTitleFromText(text) {
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean) return "New Chat";
    return clean.length > 36 ? clean.slice(0, 36) + "..." : clean;
}

function updateBadge() {
    const current = getActiveSession();
    const parts = [];
    if (current.mode !== "chat") parts.push(MODE_LABELS[current.mode] || current.mode);
    if (attachedFile) parts.push(`File: ${attachedFile.name}`);

    if (parts.length === 0) {
        modeBadge.hidden = true;
    } else {
        modeLabel.textContent = parts.join(" • ");
        modeBadge.hidden = false;
    }
}

function applyModeUI(nextMode) {
    const current = getActiveSession();
    current.mode = nextMode;
    messageInput.placeholder =
        nextMode === "translate"
            ? "Paste English or Hindi text to translate..."
            : nextMode === "study"
              ? "What topic should Yeah AI explain step by step?"
              : nextMode === "brainstorm"
                ? "What idea or plan should Yeah AI brainstorm?"
                : "Message Yeah AI...";
    updateBadge();
    saveSessions();
}

function appendMessageElement(text, type) {
    const div = document.createElement("div");
    div.className = "message " + type;
    div.textContent = text;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
}

function renderChatList() {
    chatList.innerHTML = "";
    sessions.forEach((session) => {
        const item = document.createElement("div");
        item.className = "chat-item" + (session.id === activeSessionId ? " active" : "");

        const titleBtn = document.createElement("button");
        titleBtn.type = "button";
        titleBtn.className = "chat-item-title";
        titleBtn.textContent = session.title || "New Chat";
        titleBtn.title = session.title || "New Chat";
        titleBtn.addEventListener("click", () => {
            switchToSession(session.id);
            sidebar.classList.remove("open");
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "chat-item-delete";
        delBtn.textContent = "×";
        delBtn.title = "Delete chat";
        delBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            deleteSession(session.id);
        });

        item.appendChild(titleBtn);
        item.appendChild(delBtn);
        chatList.appendChild(item);
    });
}

function renderActiveSession() {
    const current = getActiveSession();
    headerTitle.textContent = current.title || "Yeah AI";
    applyModeUI(current.mode || "chat");

    chat.innerHTML = "";
    if (!current.messages.length) {
        chat.innerHTML = `
            <div class="welcome">
                <h1>Welcome to Yeah AI!</h1>
                <p>Ask anything, attach a text/code file, or click + for modes.</p>
            </div>
        `;
    } else {
        current.messages.forEach((msg) => {
            appendMessageElement(msg.text, msg.type);
        });
    }
    renderChatList();
}

function switchToSession(sessionId) {
    activeSessionId = sessionId;
    attachedFile = null;
    fileInput.value = "";
    renderActiveSession();
}

function deleteSession(sessionId) {
    sessions = sessions.filter((s) => s.id !== sessionId);
    if (sessions.length === 0) {
        const fresh = createEmptySession();
        sessions.push(fresh);
        activeSessionId = fresh.id;
    } else if (activeSessionId === sessionId) {
        activeSessionId = sessions[0].id;
    }
    saveSessions();
    renderActiveSession();
}

plusBtn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    plusMenu.classList.toggle("open");
});

document.querySelectorAll(".plus-menu button[data-mode]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        applyModeUI(btn.dataset.mode);
        plusMenu.classList.remove("open");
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
    attachedFile = null;
    fileInput.value = "";
    applyModeUI("chat");
    messageInput.focus();
});

menuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    sidebar.classList.toggle("open");
});

newChatBtn.addEventListener("click", () => {
    const existingEmpty = sessions.find((s) => s.messages.length === 0);
    if (existingEmpty) {
        activeSessionId = existingEmpty.id;
    } else {
        const fresh = createEmptySession();
        sessions.unshift(fresh);
        activeSessionId = fresh.id;
        saveSessions();
    }
    attachedFile = null;
    fileInput.value = "";
    renderActiveSession();
    sidebar.classList.remove("open");
    messageInput.focus();
});

document.addEventListener("click", (e) => {
    if (plusMenu && !e.target.closest(".plus-wrap")) {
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

    const current = getActiveSession();
    const welcome = chat.querySelector(".welcome");
    if (welcome) welcome.remove();

    const displayText = attachedFile
        ? `${rawMessage || "Please review this file."}\n[Attached: ${attachedFile.name}]`
        : rawMessage;

    if (current.messages.length === 0) {
        current.title = makeTitleFromText(rawMessage || attachedFile.name);
        headerTitle.textContent = current.title;
        renderChatList();
    }

    current.messages.push({ type: "user", text: displayText });
    appendMessageElement(displayText, "user");

    const payloadMessage = attachedFile
        ? `${rawMessage || "Please review and summarize this file."}\n\n--- File: ${attachedFile.name} ---\n${attachedFile.content}`
        : rawMessage;

    messageInput.value = "";
    messageInput.style.height = "auto";
    attachedFile = null;
    fileInput.value = "";
    updateBadge();
    saveSessions();
    sendBtn.disabled = true;

    const loading = appendMessageElement("Yeah AI is thinking...", "bot");

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                message: payloadMessage,
                history: current.history,
                mode: current.mode
            })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || `Request failed (${response.status})`);
        }

        const replyText = data.reply || "No response text returned.";
        loading.textContent = replyText;

        current.messages.push({ type: "bot", text: replyText });
        current.history.push(
            { role: "user", content: payloadMessage },
            { role: "assistant", content: replyText }
        );
        saveSessions();
    } catch (error) {
        const errText = "Error: " + (error.message || "Failed to fetch");
        loading.textContent = errText;
        current.messages.push({ type: "bot", text: errText });
        saveSessions();
    } finally {
        sendBtn.disabled = false;
        messageInput.focus();
        chat.scrollTop = chat.scrollHeight;
    }
});

renderActiveSession();
