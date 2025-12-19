// Chat Application - SignalR Client
class ChatApp {
    constructor() {
        this.connection = null;
        this.currentConversationId = null;
        this.isGenerating = false;
        
        this.init();
    }

    async init() {
        await this.setupSignalR();
        await this.loadModels();
        await this.loadConversations();
        this.setupEventListeners();
    }

    // SignalR Setup
    async setupSignalR() {
        this.connection = new signalR.HubConnectionBuilder()
            .withUrl("/chatHub")
            .withAutomaticReconnect()
            .build();

        this.connection.on("ReceiveChunk", (chunk) => {
            this.appendToCurrentMessage(chunk);
        });

        this.connection.on("ReceiveComplete", (conversationId) => {
            this.onMessageComplete();
            this.loadConversations(); // Refresh list
        });

        this.connection.on("ReceiveError", (error) => {
            this.showError(error);
            this.onMessageComplete();
        });

        try {
            await this.connection.start();
            console.log("SignalR bağlantısı kuruldu");
        } catch (err) {
            console.error("SignalR bağlantı hatası:", err);
        }
    }

    // Load available models
    async loadModels() {
        try {
            const response = await fetch("/api/chat/models");
            const models = await response.json();
            
            const select = document.getElementById("modelSelect");
            select.innerHTML = "";
            
            if (models.length === 0) {
                select.innerHTML = '<option value="deepseek-r1:7b">deepseek-r1:7b</option>';
            } else {
                models.forEach(model => {
                    const option = document.createElement("option");
                    option.value = model;
                    option.textContent = model;
                    select.appendChild(option);
                });
            }
        } catch (err) {
            console.error("Model listesi alınamadı:", err);
        }
    }

    // Load conversations
    async loadConversations() {
        try {
            const response = await fetch("/api/chat/conversations");
            const conversations = await response.json();
            
            const list = document.getElementById("conversationsList");
            list.innerHTML = "";
            
            conversations.forEach(conv => {
                const item = document.createElement("div");
                item.className = `conversation-item${conv.id === this.currentConversationId ? ' active' : ''}`;
                item.innerHTML = `
                    <span class="conversation-title">${this.escapeHtml(conv.title)}</span>
                    <button class="conversation-delete" data-id="${conv.id}">🗑️</button>
                `;
                item.addEventListener("click", (e) => {
                    if (!e.target.classList.contains("conversation-delete")) {
                        this.selectConversation(conv.id);
                    }
                });
                list.appendChild(item);
            });

            // Delete button handlers
            list.querySelectorAll(".conversation-delete").forEach(btn => {
                btn.addEventListener("click", async (e) => {
                    e.stopPropagation();
                    await this.deleteConversation(parseInt(btn.dataset.id));
                });
            });
        } catch (err) {
            console.error("Sohbetler yüklenemedi:", err);
        }
    }

    // Select conversation
    async selectConversation(id) {
        this.currentConversationId = id;
        
        // Update active state
        document.querySelectorAll(".conversation-item").forEach(item => {
            item.classList.remove("active");
        });
        event?.target?.closest(".conversation-item")?.classList.add("active");

        // Enable input
        document.getElementById("messageInput").disabled = false;
        document.getElementById("sendBtn").disabled = false;

        // Load messages
        await this.loadMessages(id);
        this.loadConversations();
    }

    // Load messages
    async loadMessages(conversationId) {
        try {
            const response = await fetch(`/api/chat/conversations/${conversationId}/messages`);
            const messages = await response.json();
            
            const container = document.getElementById("chatMessages");
            container.innerHTML = "";
            
            messages.forEach(msg => {
                this.addMessage(msg.role, msg.content);
            });

            container.scrollTop = container.scrollHeight;
        } catch (err) {
            console.error("Mesajlar yüklenemedi:", err);
        }
    }

    // Create new conversation
    async createConversation() {
        const model = document.getElementById("modelSelect").value;
        
        try {
            const response = await fetch("/api/chat/conversations", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ model })
            });
            
            const conversation = await response.json();
            await this.loadConversations();
            this.selectConversation(conversation.id);
        } catch (err) {
            console.error("Sohbet oluşturulamadı:", err);
        }
    }

    // Delete conversation
    async deleteConversation(id) {
        try {
            await fetch(`/api/chat/conversations/${id}`, { method: "DELETE" });
            
            if (this.currentConversationId === id) {
                this.currentConversationId = null;
                document.getElementById("chatMessages").innerHTML = `
                    <div class="welcome-message">
                        <div class="welcome-icon">💬</div>
                        <h2>Hoş Geldiniz!</h2>
                        <p>Yeni bir sohbet başlatın veya mevcut sohbetlerinizi seçin.</p>
                    </div>
                `;
                document.getElementById("messageInput").disabled = true;
                document.getElementById("sendBtn").disabled = true;
            }
            
            await this.loadConversations();
        } catch (err) {
            console.error("Sohbet silinemedi:", err);
        }
    }

    // Send message
    async sendMessage() {
        const input = document.getElementById("messageInput");
        const message = input.value.trim();
        
        if (!message || !this.currentConversationId || this.isGenerating) return;

        // Clear input and add user message
        input.value = "";
        this.addMessage("user", message);

        // Prepare for assistant response
        this.isGenerating = true;
        this.setInputState(false);
        this.addMessage("assistant", "", true); // Empty message for streaming

        const model = document.getElementById("modelSelect").value;
        
        try {
            await this.connection.invoke("SendMessage", this.currentConversationId, message, model);
        } catch (err) {
            console.error("Mesaj gönderilemedi:", err);
            this.showError("Mesaj gönderilemedi: " + err.message);
            this.onMessageComplete();
        }
    }

    // Add message to UI
    addMessage(role, content, isStreaming = false) {
        const container = document.getElementById("chatMessages");
        
        // Remove welcome message if exists
        const welcome = container.querySelector(".welcome-message");
        if (welcome) welcome.remove();

        const messageDiv = document.createElement("div");
        messageDiv.className = `message ${role}`;
        messageDiv.innerHTML = `
            <div class="message-avatar">${role === 'user' ? '👤' : '🤖'}</div>
            <div class="message-content">${this.formatContent(content)}</div>
        `;
        
        if (isStreaming) {
            messageDiv.id = "currentStreamingMessage";
        }

        container.appendChild(messageDiv);
        container.scrollTop = container.scrollHeight;
    }

    // Append chunk to current streaming message
    appendToCurrentMessage(chunk) {
        const messageDiv = document.getElementById("currentStreamingMessage");
        if (!messageDiv) return;

        const contentDiv = messageDiv.querySelector(".message-content");
        
        // Get raw text, append chunk, then format
        if (!contentDiv.dataset.rawContent) {
            contentDiv.dataset.rawContent = "";
        }
        contentDiv.dataset.rawContent += chunk;
        contentDiv.innerHTML = this.formatContent(contentDiv.dataset.rawContent);

        const container = document.getElementById("chatMessages");
        container.scrollTop = container.scrollHeight;
    }

    // Format content (basic markdown)
    formatContent(text) {
        if (!text) return "";
        
        // Handle <think> tags - render as thinking indicator
        let formattedText = text;
        
        // Check if we're in a thinking block
        const thinkMatch = formattedText.match(/<think>([\s\S]*?)(<\/think>|$)/);
        if (thinkMatch) {
            const thinkContent = thinkMatch[1];
            const afterThink = formattedText.split('</think>')[1] || '';
            
            let result = '';
            if (thinkContent.trim()) {
                result += `<div class="thinking-content">💭 ${this.escapeHtml(thinkContent.trim())}</div>`;
            }
            if (afterThink.trim()) {
                result += this.escapeHtml(afterThink);
            }
            formattedText = result || this.escapeHtml(text);
        } else {
            formattedText = this.escapeHtml(text);
        }
        
        // Basic formatting
        formattedText = formattedText
            .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');
        
        return formattedText;
    }

    // On message complete
    onMessageComplete() {
        this.isGenerating = false;
        this.setInputState(true);
        
        const streamingMsg = document.getElementById("currentStreamingMessage");
        if (streamingMsg) {
            streamingMsg.removeAttribute("id");
        }
    }

    // Set input state
    setInputState(enabled) {
        document.getElementById("messageInput").disabled = !enabled;
        document.getElementById("sendBtn").disabled = !enabled;
    }

    // Show error
    showError(message) {
        console.error(message);
        // Could add a toast notification here
    }

    // Escape HTML
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Setup event listeners
    setupEventListeners() {
        // New chat button
        document.getElementById("newChatBtn").addEventListener("click", () => {
            this.createConversation();
        });

        // Send button
        document.getElementById("sendBtn").addEventListener("click", () => {
            this.sendMessage();
        });

        // Enter key
        document.getElementById("messageInput").addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Auto-resize textarea
        document.getElementById("messageInput").addEventListener("input", (e) => {
            e.target.style.height = "auto";
            e.target.style.height = Math.min(e.target.scrollHeight, 150) + "px";
        });
    }
}

// Initialize app
document.addEventListener("DOMContentLoaded", () => {
    window.chatApp = new ChatApp();
});
