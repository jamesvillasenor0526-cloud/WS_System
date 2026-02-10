function adminLogin() {
  return {
    username: "",
    password: "",
    error: "",

    login() {
      // Hardcoded admin credentials for prototype
      if (this.username === "admin" && this.password === "admin123") {
        // Create admin session
        localStorage.setItem(
          "mj_admin_session",
          JSON.stringify({
            username: "admin",
            role: "superadmin",
            loginTime: new Date().toISOString(),
          }),
        );

        this.error = "";
        // Redirect
        window.location.href = "admin-dashboard.html";
      } else {
        this.error = "Invalid credentials. Please try again.";
      }
    },
  };
}
