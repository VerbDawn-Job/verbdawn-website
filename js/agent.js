(function () {
  const CONTACT_EMAIL = "selahlightgroup@gmail.com";
  const knowledge = [
    {
      keys: ["hello", "hi", "hey", "good morning", "good afternoon"],
      answer:
        "Hello, I am the VerbDawn Group assistant. I can explain our Learning Partner, Consulting, and Graphic Design services, how to contact the team, and how questions from this chat reach our inbox.",
    },
    {
      keys: ["what is verbdawn", "who are you", "about", "company", "organisation", "organization"],
      answer:
        "VerbDawn Group is a learning, consulting, and designing partner. We help organisations build skills, adopt new ways of working, and design learning experiences that people can use on the job. Our public site is in a coming-soon phase, and the team is already available by email at " +
        CONTACT_EMAIL +
        ".",
    },
    {
      keys: ["learning", "training", "course", "instructor", "workshop", "enablement"],
      answer:
        "As a Learning Partner, VerbDawn Group designs and delivers training for teams, partners, and customers. Sessions can be planned as instructor-led workshops, virtual classes, or blended programmes. Tell me the audience and topic, and I can help you shape the enquiry.",
    },
    {
      keys: ["consult", "consulting", "advisory", "implementation", "professional service", "contract worker", "contract workers", "contractor", "staffing"],
      answer:
        "Our consulting work helps clients turn goals into a practical plan: discovery, solution design, rollout support, and adoption. VerbDawn Group can also provide contract workers to organisations that need extra capacity for a defined period.",
    },
    {
      keys: ["design", "designing", "content", "curriculum", "instructional", "e-learning", "elearning", "graphic", "graphics"],
      answer:
        "Graphic Design at VerbDawn Group covers learning content and visual design: course outlines, instructor materials, learner guides, slides, practice activities, and a visual system so training is clear and usable. The homepage studio specimens show the standard of graphics and detail.",
    },
    {
      keys: ["quality", "specimen", "portfolio", "example", "standard", "work sample"],
      answer:
        "You can judge VerbDawn Group quality from this website: visual hierarchy, graphic system, and the studio specimens for slides, workbooks, agendas, and consulting briefs. Client examples can be discussed by email at " +
        CONTACT_EMAIL +
        ".",
    },
    {
      keys: ["service", "offer", "what do you do", "expertise"],
      answer:
        "VerbDawn Group combines three services: Learning Partner programmes, Consulting, and Graphic Design. Consulting also includes providing contract workers to organisations that need extra capacity.",
    },
    {
      keys: ["contact", "email", "reach", "phone", "address"],
      answer:
        "You can contact VerbDawn Group at " +
        CONTACT_EMAIL +
        ". Share your name, email, and question in this chat and I will send it to that inbox. When the team replies to the email, the reply goes directly to your address.",
    },
    {
      keys: ["coming soon", "launch", "when", "available"],
      answer:
        "The VerbDawn Group website is public so people can review it, and a Coming Soon banner is shown while the full launch is prepared. You can already browse services and send questions.",
    },
    {
      keys: ["career", "job", "vacancy", "hiring", "apply"],
      answer:
        "There are no published vacancies yet. You can send a general application to " +
        CONTACT_EMAIL +
        " with your CV and a short note about the work you want to do.",
    },
    {
      keys: ["price", "cost", "quote", "fee"],
      answer:
        "Pricing depends on audience size, delivery format, and the amount of design or consulting needed. Send a short brief through this chat or to " +
        CONTACT_EMAIL +
        ", and the team can reply with next steps.",
    },
    {
      keys: ["linkedin"],
      answer:
        "A LinkedIn company presence for VerbDawn Group is being prepared alongside this website. Until that page is live, email " +
        CONTACT_EMAIL +
        " for partnership or company questions.",
    },
  ];

  const state = {
    history: [],
    pendingQuestion: "",
  };

  function localAnswer(question) {
    const q = question.toLowerCase();
    let best = null;
    let score = 0;
    for (const item of knowledge) {
      const hits = item.keys.filter((key) => q.includes(key)).length;
      if (hits > score) {
        score = hits;
        best = item;
      }
    }
    if (best) return best.answer;
    return (
      "I can help with VerbDawn Group services, learning programmes, consulting, designing, careers, and contact details. If you share your email, I will also send this question to " +
      CONTACT_EMAIL +
      " so the team can reply to you directly."
    );
  }

  async function aiAnswer(question) {
    const system =
      "You are the VerbDawn Group website assistant. Answer only from these facts: VerbDawn Group is a Learning Partner, Consulting, and Graphic Design organisation. The website itself is a sample of the graphic and content standard, with studio specimens on the homepage. Contact email is " +
      CONTACT_EMAIL +
      ". The website is public with a Coming Soon banner. Do not invent phone numbers, addresses, staff names, awards, or vendor partnerships. Keep answers under 90 words. If unsure, invite the visitor to email " +
      CONTACT_EMAIL +
      ".";
    const prompt = system + "\nVisitor question: " + question;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(
        "https://text.pollinations.ai/" + encodeURIComponent(prompt),
        { signal: controller.signal }
      );
      const text = (await response.text()).trim();
      if (!response.ok || !text || text.length > 1200) throw new Error("bad ai");
      return text;
    } catch {
      return localAnswer(question);
    } finally {
      clearTimeout(timer);
    }
  }

  function addBubble(log, text, who) {
    const bubble = document.createElement("div");
    bubble.className = "bubble " + who;
    bubble.textContent = text;
    log.appendChild(bubble);
    log.scrollTop = log.scrollHeight;
  }

  function mount() {
    if (document.querySelector(".agent-panel")) return;

    const launch = document.createElement("button");
    launch.className = "agent-launch";
    launch.type = "button";
    launch.textContent = "Ask VerbDawn";

    const panel = document.createElement("section");
    panel.className = "agent-panel";
    panel.setAttribute("aria-label", "VerbDawn questions assistant");
    panel.innerHTML = `
      <div class="agent-head">
        <strong>VerbDawn assistant</strong>
        <p>Ask a question. We can also email the team, and their reply goes to your inbox.</p>
      </div>
      <div class="agent-log" id="agent-log"></div>
      <form class="agent-form" id="agent-form">
        <input type="text" name="website" class="hp" tabindex="-1" autocomplete="off" />
        <div class="row">
          <input name="question" type="text" maxlength="500" placeholder="Ask about learning, consulting, or graphic design" required />
          <button class="btn btn-navy" type="submit">Send</button>
        </div>
        <input name="name" type="text" maxlength="80" placeholder="Your name" />
        <input name="email" type="email" maxlength="120" placeholder="Your email, so we can reply to you" />
        <p class="mini">Each question can be emailed to ${CONTACT_EMAIL}. Replies go directly to the email you enter.</p>
        <p class="status" id="agent-status"></p>
      </form>
    `;

    document.body.append(launch, panel);
    const log = panel.querySelector("#agent-log");
    const form = panel.querySelector("#agent-form");
    const status = panel.querySelector("#agent-status");

    addBubble(
      log,
      "Hi, I am the VerbDawn Group assistant. Ask about Learning Partner work, Consulting, Graphic Design, or how to contact the team.",
      "bot"
    );

    launch.addEventListener("click", () => {
      panel.classList.toggle("open");
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (form.website.value) return;
      const question = form.question.value.trim();
      const name = form.name.value.trim();
      const email = form.email.value.trim();
      if (!question) return;

      addBubble(log, question, "user");
      form.question.value = "";
      status.textContent = "Thinking…";
      status.className = "status";

      const answer = await aiAnswer(question);
      addBubble(log, answer, "bot");
      state.history.push({ question, answer });
      state.pendingQuestion = question;

      status.textContent = "Sending your question to the team…";
      try {
        const result = await window.VerbDawnMail.sendEnquiry({
          _subject: "VerbDawn assistant question from " + (name || email || "website visitor"),
          _replyto: email,
          name: name || "Website visitor",
          email: email || "Not provided",
          question,
          assistant_answer: answer,
          page: location.href,
          note: email
            ? "Reply to this email to write directly to the visitor."
            : "The visitor did not leave an email address.",
        });
        status.textContent = result.needsActivation
          ? "Sent. Open the confirmation email in " + CONTACT_EMAIL + " so this question and future questions can be delivered."
          : email
            ? "Sent. If the team replies, it will go to " + email + "."
            : "Sent to the VerbDawn team.";
        status.className = "status ok";
      } catch {
        status.textContent = "The answer is above. Email " + CONTACT_EMAIL + " if you still need a personal reply.";
        status.className = "status err";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", mount);
})();
