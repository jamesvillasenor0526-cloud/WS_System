function trackingApp() {
  return {
    referenceNumber: "",
    order: null,
    error: "",

    get step() {
      if (!this.order) return 0;
      const s = this.order.status;
      if (s === "Pending") return 1;
      if (s === "In Production" || s === "Processing") return 2;
      if (s === "Ready for Pickup" || s === "Out for Delivery") return 3;
      if (s === "Completed") return 4;
      return 0;
    },

    init() {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref");
      if (ref) {
        this.referenceNumber = ref;
        this.trackOrder();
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

    trackOrder() {
      this.error = "";
      this.order = null;
      const ref = this.referenceNumber.trim().toUpperCase();

      if (!ref) {
        this.error = "Please enter a reference number.";
        return;
      }

      const orders = JSON.parse(localStorage.getItem("mj_orders") || "[]");
      const found = orders.find((o) => o.id === ref || o.id === "#" + ref);

      if (found) {
        this.order = found;
      } else {
        this.error = "Order not found. Please check your reference number.";
      }
    },

    confirmReceived() {
      if (!this.order) return;
      if (!confirm("Are you sure you have received this order?")) return;

      // Update local state
      this.order.status = "Completed";

      // Update Storage
      const orders = JSON.parse(localStorage.getItem("mj_orders") || "[]");
      const index = orders.findIndex((o) => o.id === this.order.id);
      if (index !== -1) {
        orders[index].status = "Completed";
        localStorage.setItem("mj_orders", JSON.stringify(orders));
      }
    },

    cancelOrder() {
      if (!this.order) return;
      if (
        !confirm(
          "Are you sure you want to cancel this order? This action cannot be undone.",
        )
      )
        return;

      // Update local state
      this.order.status = "Cancelled";

      // Update Storage
      const orders = JSON.parse(localStorage.getItem("mj_orders") || "[]");
      const index = orders.findIndex((o) => o.id === this.order.id);
      if (index !== -1) {
        orders[index].status = "Cancelled";
        localStorage.setItem("mj_orders", JSON.stringify(orders));
      }

      alert("Order has been cancelled successfully.");
    },

    formatDate(dateString) {
      if (!dateString) return "";
      const d = new Date(dateString);
      return (
        d.toLocaleDateString() +
        " " +
        d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
    },
  };
}
