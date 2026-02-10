function chatWidget() {
  return {
    isOpen: false,
    newMessage: "",
    messages: [],
    isTyping: false,
    sessionId: null,
    hasGreeted: false,

    init() {
      // Unique session for logged-in users, fallback to guest session
      const user = Alpine.store("auth") && Alpine.store("auth").user;
      if (user && user.email) {
        this.sessionId = "chat_" + user.email.replace(/[^a-zA-Z0-9]/g, "_");
      } else {
        this.sessionId = localStorage.getItem("mj_chat_session_id");
        if (!this.sessionId) {
          this.sessionId = "session_" + Date.now();
          localStorage.setItem("mj_chat_session_id", this.sessionId);
        }
      }
      this.loadMessages();
      if (this.messages.length > 0) this.hasGreeted = true;

      // Real-time polling
      setInterval(() => {
        this.loadMessages();
      }, 2000);
    },

    loadMessages() {
      const allChats = JSON.parse(
        localStorage.getItem("mj_support_chats") || "{}",
      );
      if (allChats[this.sessionId]) {
        this.messages = allChats[this.sessionId].messages;
      }
    },

    toggleChat() {
      if (!Alpine.store("auth").isLoggedIn) {
        window.dispatchEvent(new CustomEvent("trigger-login-modal"));
        return;
      }
      this.isOpen = !this.isOpen;
    },

    saveToGlobalStore(msg) {
      const allChats = JSON.parse(
        localStorage.getItem("mj_support_chats") || "{}",
      );
      const user = Alpine.store("auth").user;

      if (!allChats[this.sessionId]) {
        allChats[this.sessionId] = {
          id: this.sessionId,
          customerName: user ? user.name : "Guest User",
          customerEmail: user ? user.email : "N/A",
          lastMessage: msg.text,
          lastUpdated: new Date().toISOString(),
          status: "Open",
          messages: [],
        };
      }

      allChats[this.sessionId].messages.push(msg);
      allChats[this.sessionId].lastMessage = msg.text;
      allChats[this.sessionId].lastUpdated = new Date().toISOString();
      if (user) {
        allChats[this.sessionId].customerName = user.name;
        allChats[this.sessionId].customerEmail = user.email;
      }

      localStorage.setItem("mj_support_chats", JSON.stringify(allChats));
    },

    sendMessage() {
      const text = this.newMessage.trim();
      if (!text) return;

      const msg = {
        id: Date.now(),
        text: text,
        isUser: true,
        timestamp: new Date().toISOString(),
      };

      this.messages.push(msg);
      this.newMessage = "";
      this.scrollToBottom();
      this.saveToGlobalStore(msg);

      if (!this.hasGreeted) {
        this.isTyping = true;
        this.scrollToBottom();

        setTimeout(() => {
          this.isTyping = false;
          const botMsg = {
            id: Date.now() + 1,
            text: "Thanks for reaching out! An admin will review your message shortly.",
            isUser: false,
            timestamp: new Date().toISOString(),
          };
          this.messages.push(botMsg);
          this.saveToGlobalStore(botMsg);
          this.hasGreeted = true;
          this.scrollToBottom();
        }, 1500);
      }
    },

    scrollToBottom() {
      this.$nextTick(() => {
        const container = document.getElementById("chat-messages");
        if (container) {
          container.scrollTop = container.scrollHeight;
        }
      });
    },
  };
}
