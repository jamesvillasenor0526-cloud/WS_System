function dashboardApp() {
  return {
    currentView: "dashboard", // dashboard, orders, reviews, customers
    orders: [],
    reviews: [],
    chats: [],
    searchQuery: "",
    filterStatus: "Active",
    selectedChat: null,
    adminReply: "",
    lightboxImage: null, // For full-screen image viewer

    get viewTitle() {
      if (this.currentView === "reviews") return "Review Management";
      if (this.currentView === "customers") return "Customer Support";
      return this.currentView === "dashboard" ? "Overview" : "All Orders";
    },

    init() {
      this.loadOrders();
      this.loadReviews();
      this.loadChats();

      // Poll for new messages every 2 seconds
      setInterval(() => {
        this.loadChats();
      }, 2000);
    },

    logout() {
      if (confirm("Are you sure you want to sign out?")) {
        localStorage.removeItem("mj_admin_session");
        window.location.href = "admin-login.html";
      }
    },

    calculateSubtotal(items) {
      if (!items) return 0;
      return items.reduce((sum, item) => {
        const price =
          typeof item.price === "string"
            ? parseFloat(item.price.replace(/[^0-9.]/g, ""))
            : item.price;
        return sum + price * item.quantity;
      }, 0);
    },

    loadOrders() {
      const stored = localStorage.getItem("mj_orders");
      if (stored) {
        try {
          this.orders = JSON.parse(stored).sort(
            (a, b) => new Date(b.date) - new Date(a.date),
          );
        } catch (e) {
          console.error("Error parsing orders", e);
        }
      }
    },

    loadReviews() {
      const stored = localStorage.getItem("mj_reviews");
      if (stored) {
        try {
          this.reviews = JSON.parse(stored);
        } catch (e) {
          console.error("Error parsing reviews", e);
        }
      }
    },

    loadChats() {
      const stored = localStorage.getItem("mj_support_chats");
      if (stored) {
        try {
          const chatsObj = JSON.parse(stored);
          const newChats = Object.values(chatsObj).sort(
            (a, b) => new Date(b.lastUpdated) - new Date(a.lastUpdated),
          );

          this.chats = newChats;

          // If a chat is open, update it to show new messages
          if (this.selectedChat) {
            const updatedChat = this.chats.find(
              (c) => c.id === this.selectedChat.id,
            );
            if (updatedChat) {
              const oldMsgCount = this.selectedChat.messages.length;
              this.selectedChat = updatedChat;

              // Scroll only if new messages arrived
              if (updatedChat.messages.length > oldMsgCount) {
                this.scrollToBottom();
              }
            }
          }
        } catch (e) {
          console.error("Error parsing chats", e);
        }
      } else {
        this.chats = [];
      }
    },

    viewChat(chat) {
      this.selectedChat = chat;
      this.adminReply = ""; // Reset reply field
      this.scrollToBottom();
    },

    sendAdminReply() {
      if (!this.selectedChat || !this.adminReply.trim()) return;

      const msg = {
        id: Date.now(),
        text: this.adminReply.trim(),
        isUser: false, // Admin is not the "User" (Customer)
        timestamp: new Date().toISOString(),
      };

      // Update local state
      this.selectedChat.messages.push(msg);
      this.selectedChat.lastMessage = "Admin: " + msg.text;
      this.selectedChat.lastUpdated = msg.timestamp;

      // Update the main chats list
      const chatIndex = this.chats.findIndex(
        (c) => c.id === this.selectedChat.id,
      );
      if (chatIndex !== -1) {
        this.chats[chatIndex] = this.selectedChat;
      }

      // Save to storage
      this.saveChats();
      this.adminReply = ""; // Clear input
      this.scrollToBottom();
    },

    scrollToBottom() {
      this.$nextTick(() => {
        const container = document.getElementById("admin-chat-messages");
        if (container) {
          container.scrollTop = container.scrollHeight;
        }
      });
    },

    deleteChat(chatId) {
      if (
        !confirm(
          "Are you sure you want to delete this chat conversation? This cannot be undone.",
        )
      )
        return;

      // Remove from array
      this.chats = this.chats.filter((c) => c.id !== chatId);

      // Close modal
      this.selectedChat = null;

      // Save to storage
      this.saveChats();
    },

    saveChats() {
      const chatsObj = {};
      this.chats.forEach((chat) => {
        chatsObj[chat.id] = chat;
      });
      localStorage.setItem("mj_support_chats", JSON.stringify(chatsObj));
    },

    deleteReview(id) {
      if (confirm("Are you sure you want to delete this review?")) {
        this.reviews = this.reviews.filter((r) => r.id !== id);
        this.saveReviews();
      }
    },

    saveReviews() {
      localStorage.setItem("mj_reviews", JSON.stringify(this.reviews));
    },

    updateStatus(id, newStatus) {
      const order = this.orders.find((o) => o.id === id);
      if (order) {
        order.status = newStatus;
        this.saveOrders();
      }
    },

    deleteOrder(id) {
      if (
        confirm(
          "Are you sure you want to delete this order? This cannot be undone.",
        )
      ) {
        this.orders = this.orders.filter((o) => o.id !== id);
        this.saveOrders();
      }
    },

    uploadProof(event, id) {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        const order = this.orders.find((o) => o.id === id);
        if (order) {
          order.proof = e.target.result; // Store Base64 string
          this.saveOrders();
          alert("Proof of delivery uploaded!");
        }
      };
      reader.readAsDataURL(file);
    },

    saveOrders() {
      localStorage.setItem("mj_orders", JSON.stringify(this.orders));
    },

    formatDate(isoString) {
      if (!isoString) return "";
      return new Date(isoString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    },

    // Getters for Computed Properties
    get pendingCount() {
      return this.orders.filter((o) => o.status === "Pending").length;
    },

    get activeOrdersCount() {
      return this.orders.filter(
        (o) => o.status === "Processing" || o.status === "Ready",
      ).length;
    },

    get totalRevenue() {
      return this.orders.reduce(
        (sum, order) => sum + (Number(order.total) || 0),
        0,
      );
    },

    get revenueGrowth() {
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      // Calculate current month revenue
      const currentMonthRevenue = this.orders
        .filter((order) => {
          const orderDate = new Date(order.date);
          return (
            orderDate.getMonth() === currentMonth &&
            orderDate.getFullYear() === currentYear
          );
        })
        .reduce((sum, order) => sum + (Number(order.total) || 0), 0);

      // Calculate last month revenue
      const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const lastMonthRevenue = this.orders
        .filter((order) => {
          const orderDate = new Date(order.date);
          return (
            orderDate.getMonth() === lastMonth &&
            orderDate.getFullYear() === lastMonthYear
          );
        })
        .reduce((sum, order) => sum + (Number(order.total) || 0), 0);

      // Calculate percentage growth
      if (lastMonthRevenue === 0) return currentMonthRevenue > 0 ? 100 : 0;
      return (
        ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) *
        100
      ).toFixed(1);
    },

    get recentOrders() {
      return [...this.orders]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);
    },

    get filteredOrders() {
      let filtered = this.orders;
      if (this.searchQuery) {
        const q = this.searchQuery.toLowerCase();
        filtered = filtered.filter(
          (o) =>
            o.id.toString().includes(q) ||
            o.customer.toLowerCase().includes(q) ||
            o.email.toLowerCase().includes(q),
        );
      }

      if (this.filterStatus === "Active") {
        // Show all active orders (Pending, Processing, Ready, etc)
        filtered = filtered.filter(
          (o) => !["Completed", "Cancelled"].includes(o.status),
        );
      } else if (this.filterStatus === "Completed") {
        filtered = filtered.filter((o) => o.status === "Completed");
      } else if (this.filterStatus === "Cancelled") {
        filtered = filtered.filter((o) => o.status === "Cancelled");
      } else if (this.filterStatus !== "All") {
        // Fallback for legacy specific status selection if needed
        filtered = filtered.filter((o) => o.status === this.filterStatus);
      }

      return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
    },

    getStatusClass(status) {
      switch (status) {
        case "Pending":
          return "bg-yellow-100 text-yellow-800 border-yellow-200";
        case "Processing":
          return "bg-blue-100 text-blue-800 border-blue-200";
        case "Ready for Pickup":
          return "bg-purple-100 text-purple-800 border-purple-200";
        case "Out for Delivery":
          return "bg-purple-100 text-purple-800 border-purple-200";
        case "Completed":
          return "bg-green-100 text-green-800 border-green-200";
        default:
          return "bg-gray-100 text-gray-800 border-gray-200";
      }
    },
  };
}
