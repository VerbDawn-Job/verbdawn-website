const CONTACT_EMAIL = "selahlightgroup@gmail.com";
const FORM_ENDPOINT = "https://formsubmit.co/ajax/" + CONTACT_EMAIL;

function qs(sel, root = document) {
  return root.querySelector(sel);
}

function setStatus(el, message, kind) {
  if (!el) return;
  el.textContent = message;
  el.className = "status" + (kind ? " " + kind : "");
}

async function sendEnquiry(payload) {
  const response = await fetch(FORM_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  const ok = response.ok && (result.success === "true" || result.success === true);
  if (!ok) {
    throw new Error(result.message || "Unable to send your message right now.");
  }
  return result;
}

function bindMenu() {
  const btn = qs(".menu-btn");
  const links = qs(".nav-links");
  if (!btn || !links) return;
  btn.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
}

function bindContactForm() {
  const form = qs("#contact-form");
  if (!form) return;
  const status = qs("#contact-status");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (qs("[name=_honey]", form)?.value) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const email = String(data.email || "").trim();
    setStatus(status, "Sending your message…");
    try {
      await sendEnquiry({
        _subject: "VerbDawn Groups enquiry from " + (data.name || "website visitor"),
        _replyto: email,
        _template: "table",
        _captcha: "false",
        name: data.name,
        email,
        organisation: data.organisation || "",
        topic: data.topic || "General",
        message: data.message,
        page: location.href,
      });
      form.reset();
      setStatus(
        status,
        "Thank you. Your message is on its way to " + CONTACT_EMAIL + ". If we reply, it will go directly to " + email + ".",
        "ok"
      );
    } catch (error) {
      setStatus(
        status,
        "We could not send that just now. Please email " + CONTACT_EMAIL + " directly.",
        "err"
      );
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindMenu();
  bindContactForm();
});

window.VerbDawnMail = { CONTACT_EMAIL, sendEnquiry };
