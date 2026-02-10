function loginApp() {
  return {
    email: "",
    password: "",
    error: "",

    login() {
      const users = JSON.parse(localStorage.getItem("mj_users") || "[]");
      const user = users.find(
        (u) => u.email === this.email && u.password === this.password,
      );

      if (user) {
        localStorage.setItem("mj_session", JSON.stringify(user));
        window.location.href = "profile.html";
      } else {
        this.error = "Invalid email or password.";
      }
    },
  };
}
