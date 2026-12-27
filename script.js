const chat = document.getElementById("chat");
const form = document.getElementById("chatForm");
const messageInput = document.getElementById("message");
const sendBtn = document.getElementById("sendBtn");

let history = [];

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
            <p>Your personal AI assistant. Ask me anything.</p>
        </div>
    `;
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const message = messageInput.value.trim();
    if (!message) return;

    const welcome = document.querySelector(".welcome");
    if (welcome) welcome.remove();

    addMessage(message, "user");
    messageInput.value = "";
    sendBtn.disabled = true;

    const loading = addMessage("Yeah AI is thinking...", "bot");

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message, history })
        });

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || "Request failed");
        }

        loading.textContent = data.reply;
        history.push(
            { role: "user", content: message },
            { role: "assistant", content: data.reply }
        );
    } catch (error) {
        loading.textContent = "Error: " + error.message;
    }

    sendBtn.disabled = false;
    messageInput.focus();
    chat.scrollTop = chat.scrollHeight;
});

document.getElementById("newChat").addEventListener("click", () => {
    history = [];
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
