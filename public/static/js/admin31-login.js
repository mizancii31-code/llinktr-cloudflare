/* Admin31 Login Controller */
(function () {
  "use strict";
  const form = document.getElementById("admin31-login-form");
  const alertBox = document.getElementById("admin31-alert");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (alertBox) alertBox.classList.add("hidden");
    try {
      const res = await window.LL.apiJson("/api/admin31/login", {
        method: "POST",
        body: JSON.stringify({
          identifier: document.getElementById("a31-ident").value.trim(),
          password: document.getElementById("a31-pass").value,
        }),
      });
      window.location.href = res.redirect || "/admin31";
    } catch (err) {
      if (alertBox) {
        alertBox.textContent = err.message;
        alertBox.classList.remove("hidden");
      }
    }
  });
})();
