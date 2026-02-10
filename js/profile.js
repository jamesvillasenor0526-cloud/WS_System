function profileApp() {
  return {
    user: {},
    myOrders: [],
    orderFilter: "active", // active, completed, cancelled
    currentView: "orders", // orders, settings
    editMode: false,
    editForm: {
      name: "",
      email: "",
      phone: "",
    },
    passwordForm: {
      current: "",
      new: "",
      confirm: "",
    },

    get activeOrders() {
      return this.myOrders.filter(
        (o) => o.status !== "Completed" && o.status !== "Cancelled",
      );
    },
    get completedOrders() {
      return this.myOrders.filter((o) => o.status === "Completed");
    },
    get cancelledOrders() {
      return this.myOrders.filter((o) => o.status === "Cancelled");
    },
    get filteredOrders() {
      if (this.orderFilter === "active") return this.activeOrders;
      if (this.orderFilter === "completed") return this.completedOrders;
      if (this.orderFilter === "cancelled") return this.cancelledOrders;
      return this.myOrders;
    },

    init() {
      const session = localStorage.getItem("mj_session");
      if (!session) {
        window.location.href = "login.html";
        return;
      }
      this.user = JSON.parse(session);

      // Load orders from global order store and filter by this user's email
      // Note: This matches the 'admin/dashboard.html' logic which saves to 'mj_orders'
      const allOrders = JSON.parse(localStorage.getItem("mj_orders") || "[]");
      this.myOrders = allOrders
        .filter((o) => o.email === this.user.email)
        .sort((a, b) => new Date(b.date) - new Date(a.date));
    },

    logout() {
      localStorage.removeItem("mj_session");
      window.location.href = "index.html";
    },

    cancelOrder(orderId) {
      if (!confirm("Are you sure you want to cancel this order?")) {
        return;
      }

      // Load all orders
      const allOrders = JSON.parse(localStorage.getItem("mj_orders") || "[]");

      // Find and update the order status to 'Cancelled'
      const orderIndex = allOrders.findIndex((o) => o.id === orderId);
      if (orderIndex !== -1) {
        allOrders[orderIndex].status = "Cancelled";

        // Save back to localStorage
        localStorage.setItem("mj_orders", JSON.stringify(allOrders));

        // Reload user's orders
        this.myOrders = allOrders
          .filter((o) => o.email === this.user.email)
          .sort((a, b) => new Date(b.date) - new Date(a.date));

        alert("Order cancelled successfully.");
      }
    },

    startEdit() {
      // Populate edit form with current values
      this.editForm.name = this.user.name;
      this.editForm.email = this.user.email;
      this.editForm.phone = this.user.phone || "";
      this.editMode = true;
    },

    cancelEdit() {
      this.editMode = false;
      // Reset form
      this.editForm = {
        name: "",
        email: "",
        phone: "",
      };
    },

    saveProfile() {
      // Validate inputs
      if (!this.editForm.name.trim() || !this.editForm.email.trim()) {
        alert("Name and email are required.");
        return;
      }

      const oldEmail = this.user.email; // Store old email for lookup
      let passwordChanged = false;

      // Handle Password Change if requested
      if (this.passwordForm.new) {
        if (!this.passwordForm.current) {
          alert("Please enter your current password to change it.");
          return;
        }
        if (this.passwordForm.new !== this.passwordForm.confirm) {
          alert("New passwords do not match.");
          return;
        }
        if (this.passwordForm.new.length < 6) {
          alert("Password must be at least 6 characters long.");
          return;
        }

        // Verify current password
        let users = JSON.parse(localStorage.getItem("mj_users") || "[]");
        const currentUser = users.find((u) => u.email === oldEmail);

        if (
          !currentUser ||
          currentUser.password !== this.passwordForm.current
        ) {
          alert("Current password is incorrect.");
          return;
        }

        passwordChanged = true;
      }

      // Update user object
      this.user.name = this.editForm.name.trim();
      this.user.email = this.editForm.email.trim();
      this.user.phone = this.editForm.phone.trim();
      if (passwordChanged) {
        this.user.password = this.passwordForm.new;
      }

      // Update in mj_users database
      let users = JSON.parse(localStorage.getItem("mj_users") || "[]");
      const userIndex = users.findIndex((u) => u.email === oldEmail);
      if (userIndex !== -1) {
        users[userIndex].name = this.user.name;
        users[userIndex].email = this.user.email;
        if (passwordChanged) {
          users[userIndex].password = this.passwordForm.new;
        }
        localStorage.setItem("mj_users", JSON.stringify(users));
      }

      // Sync Chat History (Name & Email)
      const allChats = JSON.parse(
        localStorage.getItem("mj_support_chats") || "{}",
      );

      if (oldEmail !== this.user.email) {
        // Email Change: Migrate to new key
        const oldSessionId = "chat_" + oldEmail.replace(/[^a-zA-Z0-9]/g, "_");
        const newSessionId =
          "chat_" + this.user.email.replace(/[^a-zA-Z0-9]/g, "_");

        if (allChats[oldSessionId]) {
          allChats[newSessionId] = { ...allChats[oldSessionId] };
          allChats[newSessionId].id = newSessionId;
          allChats[newSessionId].customerEmail = this.user.email;
          allChats[newSessionId].customerName = this.user.name;
          delete allChats[oldSessionId];
          localStorage.setItem("mj_support_chats", JSON.stringify(allChats));
        }
      } else {
        // Name Change Only: Update existing key
        const sessionId =
          "chat_" + this.user.email.replace(/[^a-zA-Z0-9]/g, "_");
        if (allChats[sessionId]) {
          allChats[sessionId].customerName = this.user.name;
          localStorage.setItem("mj_support_chats", JSON.stringify(allChats));
        }
      }

      // Save to session
      localStorage.setItem("mj_session", JSON.stringify(this.user));

      // Update all user orders with new email if changed
      const allOrders = JSON.parse(localStorage.getItem("mj_orders") || "[]");
      const updatedOrders = allOrders.map((order) => {
        if (order.email === oldEmail) {
          return {
            ...order,
            email: this.user.email,
            customer: this.user.name,
            phone: this.user.phone,
          };
        }
        return order;
      });
      localStorage.setItem("mj_orders", JSON.stringify(updatedOrders));

      // Clear password form
      this.passwordForm = { current: "", new: "", confirm: "" };

      // Exit edit mode
      this.editMode = false;
      alert("Profile updated successfully!");
    },

    formatDate(isoString) {
      if (!isoString) return "";
      return new Date(isoString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    },
  };
}
