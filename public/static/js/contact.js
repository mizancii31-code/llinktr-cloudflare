/* Contact Form Topic Bar & Submission Handler */
(function () {
  "use strict";
  const form = document.getElementById("contact-form");
  const alertBox = document.getElementById("contact-alert");
  const topicBar = document.getElementById("c-topic-bar");
  const hiddenSubject = document.getElementById("c-subject");
  const customWrap = document.getElementById("c-custom-subject-wrap");
  const customInput = document.getElementById("c-custom-subject");
  if (!form) return;

  function selectTopic(val, btn) {
    if (topicBar) {
      topicBar.querySelectorAll("[data-topic-val]").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
    }
    const isOther = val === "__other__";
    if (customWrap) customWrap.classList.toggle("hidden", !isOther);
    if (customInput) {
      customInput.required = isOther;
      if (isOther) {
        customInput.focus();
      } else {
        customInput.value = "";
      }
    }
    if (hiddenSubject) {
      hiddenSubject.value = isOther ? "__other__" : val;
    }
  }

  if (topicBar) {
    topicBar.querySelectorAll("[data-topic-val]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectTopic(btn.getAttribute("data-topic-val") || "Genel Destek", btn);
      });
    });
  }

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    alertBox.className = "alert hidden";

    let finalSubject = hiddenSubject ? hiddenSubject.value.trim() : "Genel Destek";
    if (finalSubject === "__other__") {
      const typed = customInput ? customInput.value.trim() : "";
      if (!typed) {
        alertBox.className = "alert alert-error";
        alertBox.textContent = "Lütfen özel konu başlığınızı yazın.";
        if (customInput) customInput.focus();
        return;
      }
      finalSubject = typed;
    }

    try {
      await window.LL.apiJson("/api/public/contact", {
        method: "POST",
        body: JSON.stringify({
          name: document.getElementById("c-name").value.trim(),
          email: document.getElementById("c-email").value.trim(),
          subject: finalSubject,
          message: document.getElementById("c-message").value.trim(),
        }),
      });
      alertBox.className = "alert alert-info";
      alertBox.textContent = "Mesajınız iletildi! Talebiniz ekibimiz tarafından en kısa sürede incelenecektir.";
      form.reset();
      if (topicBar) {
        const firstBtn = topicBar.querySelector("[data-topic-val]");
        if (firstBtn) selectTopic(firstBtn.getAttribute("data-topic-val") || "Genel Destek", firstBtn);
      }
    } catch (err) {
      alertBox.className = "alert alert-error";
      alertBox.textContent = err.message;
    }
  });
})();
