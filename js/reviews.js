function reviewApp() {
  return {
    reviews: [],
    showModal: false,
    newReview: {
      name: "",
      role: "",
      rating: 5,
      text: "",
    },

    init() {
      // Pre-fill name if logged in
      if (Alpine.store("auth").user) {
        this.newReview.name = Alpine.store("auth").user.name;
      }

      // Load reviews from local storage
      const stored = localStorage.getItem("mj_reviews");
      if (stored) {
        this.reviews = JSON.parse(stored);
      } else {
        // Seed default reviews if empty
        this.reviews = [
          {
            id: 1,
            name: "Juan Dela Cruz",
            role: "Student, City College",
            rating: 5,
            text: "Printed our entire thesis here. The quality was excellent, especially the colored diagrams. They even helped us bind it quickly!",
            colorClass: "bg-blue-100 text-blue-700",
          },
          {
            id: 2,
            name: "Maria Santos",
            role: "Local Business Owner",
            rating: 5,
            text: "Ordered 50 shirts for our family reunion. The print doesn't fade even after washing. Highly recommended!",
            colorClass: "bg-pink-100 text-pink-700",
          },
          {
            id: 3,
            name: "Ryan Lopez",
            role: "Regular Customer",
            rating: 5,
            text: "Fastest rush ID service in town. I was in and out in 15 minutes. The staff is super friendly too.",
            colorClass: "bg-green-100 text-green-700",
          },
        ];
        this.saveReviews();
      }
    },

    submitReview() {
      if (!this.newReview.name || !this.newReview.text) {
        alert("Please fill in required fields");
        return;
      }

      const review = {
        id: Date.now(),
        name: this.newReview.name,
        role: this.newReview.role || "Verified Customer",
        rating: this.newReview.rating,
        text: this.newReview.text,
        colorClass: this.getRandomColorClass(),
      };

      this.reviews.unshift(review); // Add to top
      this.saveReviews();

      // Reset and Close
      this.showModal = false;
      this.newReview.text = "";
      this.newReview.role = "";
      // Keep name for convenience or reset? Let's keep name if logged in.
      if (!Alpine.store("auth").user) {
        this.newReview.name = "";
      }

      // Show success notification
      window.dispatchEvent(
        new CustomEvent("notify", {
          detail: {
            message: "Review submitted successfully!",
            type: "success",
          },
        }),
      );
    },

    saveReviews() {
      localStorage.setItem("mj_reviews", JSON.stringify(this.reviews));
    },

    getRandomColorClass() {
      const colors = [
        "bg-blue-100 text-blue-700",
        "bg-green-100 text-green-700",
        "bg-pink-100 text-pink-700",
        "bg-purple-100 text-purple-700",
        "bg-yellow-100 text-yellow-700",
        "bg-orange-100 text-orange-700",
      ];
      return colors[Math.floor(Math.random() * colors.length)];
    },

    getInitials(name) {
      return name
        ? name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .substring(0, 2)
            .toUpperCase()
        : "?";
    },
  };
}
