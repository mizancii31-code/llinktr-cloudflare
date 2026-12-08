/* Auth Handler (Login & Register) */
(function () {
  "use strict";
  const alertBox = document.getElementById("auth-alert");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  function showError(msg) {
    if (!alertBox) return;
    alertBox.textContent = msg;
    alertBox.classList.remove("hidden");
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (alertBox) alertBox.classList.add("hidden");
      try {
        const res = await window.LL.apiJson("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            identifier: document.getElementById("login-identifier").value.trim(),
            password: document.getElementById("login-password").value,
          }),
        });
        window.location.href = res.redirect || "/panel";
      } catch (err) {
        showError(err.message);
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (alertBox) alertBox.classList.add("hidden");
      try {
        const res = await window.LL.apiJson("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            full_name: document.getElementById("reg-fullname").value.trim(),
            username: document.getElementById("reg-username").value.trim(),
            initial_slug: document.getElementById("reg-slug").value.trim(),
            email: document.getElementById("reg-email").value.trim(),
            password: document.getElementById("reg-password").value,
          }),
        });
        window.location.href = res.redirect || "/panel";
      } catch (err) {
        showError(err.message);
      }
    });
  }
})();
