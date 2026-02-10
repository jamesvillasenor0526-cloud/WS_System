function chatWidget() {
  return {
    isOpen: false,
    newMessage: "",
    messages: [],
    isTyping: false,

    sendMessage() {
      const text = this.newMessage.trim();
      if (!text) return;

      // Add user message via direct push (Alpine reactivity)
      this.messages.push({
        id: Date.now(),
        text: text,
        isUser: true,
      });

      this.newMessage = "";
      this.scrollToBottom();

      // Simulate bot response
      this.isTyping = true;
      this.scrollToBottom();

      setTimeout(() => {
        this.isTyping = false;
        this.messages.push({
          id: Date.now() + 1,
          text: "Thanks for reaching out! Our team is currently busy printing awesome stuff. We will get back to you as soon as possible.",
          isUser: false,
        });
        this.scrollToBottom();
      }, 1500);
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
