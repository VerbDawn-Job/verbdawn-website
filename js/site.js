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

async function postEnquiry(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  const body = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, String(value));
  });

  try {
    const response = await fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { Accept: "application/json" },
      body,
      signal: controller.signal,
    });
    const result = await response.json().catch(() => ({}));
    const message = String(result.message || "");
    const needsActivation = /activat/i.test(message);
    const ok = response.ok && (result.success === "true" || result.success === true);
    if (!ok && !needsActivation) {
      throw new Error(message || "Unable to send your message right now.");
    }
    return { ...result, needsActivation };
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("The form service took too long to respond.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function sendEnquiry(payload) {
  try {
    return await postEnquiry(payload);
  } catch (error) {
    return postEnquiry(payload);
  }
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

function showThankYou(form, thanks, activationNeeded) {
  const copy = qs("#contact-thanks-copy", thanks);
  if (copy) {
    copy.textContent = activationNeeded
      ? "Thank you. Your enquiry was received. Open the activation email in " + CONTACT_EMAIL + " and click Activate Form so this message and future messages can be delivered."
      : "Thank you. Your enquiry has been sent to VerbDawn Group. We will reply to the email address you entered.";
  }
  form.hidden = true;
  thanks.hidden = false;
}

function bindContactForm() {
  const form = qs("#contact-form");
  const thanks = qs("#contact-thanks");
  const again = qs("#another-query");
  if (!form) return;
  const status = qs("#contact-status");
  const submit = qs("button[type=submit]", form);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (qs("[name=_honey]", form)?.value) return;
    const data = Object.fromEntries(new FormData(form).entries());
    const email = String(data.email || "").trim();
    const name = String(data.name || "").trim();
    const organisation = String(data.organisation || "").trim();
    const topic = String(data.topic || "General").trim();
    const message = String(data.message || "").trim();
    setStatus(status, "Sending your message… This can take up to a minute.");
    if (submit) submit.disabled = true;
    try {
      const result = await sendEnquiry({
        _subject: "VerbDawn Group enquiry: " + topic + " from " + (name || "website visitor"),
        _replyto: email,
        _template: "table",
        _captcha: "false",
        name,
        email,
        organisation: organisation || "Not provided",
        topic,
        message,
        page: location.href,
      });
      form.reset();
      if (thanks) {
        showThankYou(form, thanks, Boolean(result.needsActivation));
      } else {
        setStatus(status, "Thank you. Your enquiry has been sent.", "ok");
      }
    } catch (error) {
      setStatus(
        status,
        "We could not send that just now. Please email " + CONTACT_EMAIL + " directly.",
        "err"
      );
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  if (again && thanks) {
    again.addEventListener("click", () => {
      thanks.hidden = true;
      form.hidden = false;
      setStatus(status, "");
      qs("[name=name]", form)?.focus();
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  bindMenu();
  bindContactForm();
});

window.VerbDawnMail = { CONTACT_EMAIL, sendEnquiry };
