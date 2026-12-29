const CONTACT_EMAIL = "selahlightgroup@gmail.com";
const FORM_ENDPOINT = "https://formsubmit.co/ajax/" + CONTACT_EMAIL;
const FORM_POST = "https://formsubmit.co/" + CONTACT_EMAIL;
const MAX_FILE_BYTES = 5 * 1024 * 1024;

function qs(sel, root = document) {
  return root.querySelector(sel);
}

function setStatus(el, message, kind) {
  if (!el) return;
  el.textContent = message;
  el.className = "status" + (kind ? " " + kind : "");
}

function selectedFile(form) {
  const input = qs("[name=attachment]", form);
  return input && input.files && input.files[0] ? input.files[0] : null;
}

async function postEnquiry(payload, file) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  const body = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, String(value));
  });
  if (file) body.append("attachment", file, file.name);

  try {
    const response = await fetch(file ? FORM_POST : FORM_ENDPOINT, {
      method: "POST",
      headers: { Accept: file ? "text/html,application/json" : "application/json" },
      body,
      signal: controller.signal,
    });
    const text = await response.text();
    let result = {};
    try {
      result = JSON.parse(text);
    } catch {
      result = { message: text };
    }
    const message = String(result.message || text || "");
    const needsActivation = /activat/i.test(message);
    const ok = file
      ? response.ok || needsActivation
      : response.ok && (result.success === "true" || result.success === true);
    if (!ok && !needsActivation) {
      throw new Error(result.message || "Unable to send your message right now.");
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

async function sendEnquiry(payload, file) {
  try {
    return await postEnquiry(payload, file);
  } catch (error) {
    return postEnquiry(payload, file);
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

function openMailFallback(payload, file) {
  const lines = [
    "Name: " + payload.name,
    "Email: " + payload.email,
    "Organisation: " + payload.organisation,
    "Topic: " + payload.topic,
    "Message: " + payload.message,
  ];
  if (file) lines.push("Please attach this file before sending: " + file.name);
  const href =
    "mailto:" +
    CONTACT_EMAIL +
    "?subject=" +
    encodeURIComponent(payload._subject) +
    "&body=" +
    encodeURIComponent(lines.join("\n"));
  window.location.href = href;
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
  const next = qs("#contact-next", form);
  if (next) next.value = location.origin + location.pathname + "?sent=1";

  if (new URLSearchParams(location.search).get("sent") === "1" && thanks) {
    showThankYou(form, thanks, false);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const email = String(data.email || "").trim();
    const name = String(data.name || "").trim();
    const organisation = String(data.organisation || "").trim();
    const topic = String(data.topic || "General").trim();
    const message = String(data.message || "").trim();
    const file = selectedFile(form);
    const reply = qs("#contact-replyto", form);
    const subject = qs("#contact-subject", form);
    if (reply) reply.value = email;
    if (subject) subject.value = "VerbDawn Group enquiry: " + topic + " from " + (name || "website visitor");

    if (file && file.size > MAX_FILE_BYTES) {
      setStatus(status, "Please attach a file smaller than 5 MB, or send it by email to " + CONTACT_EMAIL + ".", "err");
      return;
    }

    const payload = {
      _subject: subject ? subject.value : "VerbDawn Group enquiry",
      _replyto: email,
      _template: "table",
      _captcha: "false",
      name,
      email,
      organisation: organisation || "Not provided",
      topic,
      message,
      page: location.href,
    };
    setStatus(status, "Sending your message… This can take up to a minute.");
    if (submit) submit.disabled = true;
    try {
      const result = await sendEnquiry(payload, file);
      form.reset();
      if (thanks) {
        showThankYou(form, thanks, Boolean(result.needsActivation));
      } else {
        setStatus(status, "Thank you. Your enquiry has been sent.", "ok");
      }
    } catch (error) {
      openMailFallback(payload, file);
      setStatus(
        status,
        "The form service is unavailable. Your email app should open with the enquiry details. Please send that email to " + CONTACT_EMAIL + (file ? ", and attach " + file.name + " before sending." : "."),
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
      if (location.search) history.replaceState({}, "", location.pathname);
      qs("[name=name]", form)?.focus();
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  bindMenu();
  bindContactForm();
});

window.VerbDawnMail = { CONTACT_EMAIL, sendEnquiry };
