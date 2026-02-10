function registerApp() {
  return {
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    error: "",

    register() {
      // Clear previous error
      this.error = "";

      // Check if passwords match
      if (this.password !== this.confirmPassword) {
        this.error = "Passwords do not match.";
        return;
      }

      let users = JSON.parse(localStorage.getItem("mj_users") || "[]");

      if (users.some((u) => u.email === this.email)) {
        this.error = "This email is already registered.";
        return;
      }

      const newUser = {
        name: this.name,
        email: this.email,
        password: this.password, // In a real app, never store plain text passwords!
        joined: new Date().toLocaleDateString(),
      };

      users.push(newUser);
      localStorage.setItem("mj_users", JSON.stringify(users));

      // Auto login
      localStorage.setItem("mj_session", JSON.stringify(newUser));
      window.location.href = "profile.html";
    },
  };
}
