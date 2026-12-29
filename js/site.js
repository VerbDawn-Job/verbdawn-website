const CONTACT_EMAIL = "selahlightgroup@gmail.com";
const FORM_ENDPOINT = "https://sendm8.com/f/" + CONTACT_EMAIL;
const FORM_FALLBACK = "https://gforms.org/ajax/" + CONTACT_EMAIL;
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

function readResult(text) {
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function isAccepted(result, message) {
  const needsActivation = /activat|confirm/i.test(message) || result.pending === "confirmation" || result.activation === true;
  const ok =
    result.ok === true ||
    result.success === true ||
    result.success === "true";
  return { ok: ok || needsActivation, needsActivation };
}

async function postEnquiry(endpoint, payload, file) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  const body = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) body.append(key, String(value));
  });
  if (file) body.append("attachment", file, file.name);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body,
      signal: controller.signal,
    });
    const text = await response.text();
    const result = readResult(text);
    const message = String(result.message || text || "");
    const accepted = isAccepted(result, message);
    if (!response.ok || !accepted.ok) {
      throw new Error(result.message || "Unable to send your message right now.");
    }
    return { ...result, needsActivation: accepted.needsActivation };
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
    return await postEnquiry(FORM_ENDPOINT, payload, file);
  } catch (error) {
    return postEnquiry(FORM_FALLBACK, payload, file);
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
  links.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      links.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    });
  });
}

function showThankYou(form, thanks, activationNeeded) {
  const copy = qs("#contact-thanks-copy", thanks);
  if (copy) {
    copy.textContent = activationNeeded
      ? "Thank you. Your enquiry was received. Open the confirmation email in " + CONTACT_EMAIL + " and click the link so this message and future messages can be delivered."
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
      if (location.search) history.replaceState({}, "", location.pathname);
      qs("[name=name]", form)?.focus();
    });
  }
}

function bindReveal() {
  const items = document.querySelectorAll(".section, .page-hero, .cta-band, .card, .work-tile");
  if (!items.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    items.forEach((item) => item.classList.add("in"));
    return;
  }
  items.forEach((item) => item.classList.add("reveal"));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -8% 0px" }
  );
  items.forEach((item) => {
    const rect = item.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      item.classList.add("in");
    } else {
      observer.observe(item);
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindMenu();
  bindContactForm();
  bindReveal();
});

window.VerbDawnMail = { CONTACT_EMAIL, sendEnquiry };
