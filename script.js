// Loads resume.json and renders it. Edit resume.json to change the content.
const DATA_URL = "resume.json";

const $ = (id) => document.getElementById(id);

// Build elements with textContent only, so JSON text is never parsed as HTML.
function el(tag, { className, text, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  if (attrs) Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  children.forEach((c) => c && node.appendChild(c));
  return node;
}

// Allow only http(s) links; add https:// if the protocol is missing.
function safeUrl(value) {
  if (!value) return null;
  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withProtocol);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

const prettyUrl = (value) => value.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

function renderContact(b) {
  const list = $("contact");
  const rows = [
    ["Email", b.email, b.email && `mailto:${b.email}`],
    ["Mobile", b.mobile, b.mobile && `tel:${b.mobile.replace(/[^\d+]/g, "")}`],
    ["Location", b.location],
    ["Date of birth", b.dob],
    ["LinkedIn", b.linkedin && prettyUrl(b.linkedin), safeUrl(b.linkedin)],
    ["GitHub", b.github && prettyUrl(b.github), safeUrl(b.github)],
  ];
  rows.forEach(([label, value, href]) => {
    if (!value) return;
    const valueNode = href
      ? el("a", { text: value, attrs: { href, ...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {}) } })
      : document.createTextNode(value);
    list.append(el("dt", { text: label }), el("dd", {}, [valueNode]));
  });
}

function renderTimeline(containerId, sectionId, items, map) {
  const container = $(containerId);
  if (!items || !items.length) {
    $(sectionId).hidden = true;
    return;
  }
  items.forEach((item) => {
    const { title, subtitle, period, place, bullets, note } = map(item);
    const meta = el("p", { className: "meta" }, [
      period && el("span", { text: period }),
      place && el("span", { text: place }),
    ]);
    const body = [
      el("h3", { text: title }),
      subtitle && el("p", { className: "org", text: subtitle }),
      meta,
      note && el("p", { className: "note", text: note }),
    ];
    if (bullets && bullets.length) {
      body.push(el("ul", {}, bullets.map((t) => el("li", { text: t }))));
    }
    container.append(el("li", {}, body));
  });
}

function renderSkills(skills) {
  const list = $("skills");
  if (!skills || !skills.length) {
    $("skills-section").hidden = true;
    return;
  }
  skills.forEach((group) => {
    list.append(
      el("dt", { text: group.category }),
      el("dd", {}, (group.items || []).map((s) => el("span", { text: s })))
    );
  });
}

function renderLanguages(languages) {
  const list = $("languages");
  if (!languages || !languages.length) {
    $("languages-section").hidden = true;
    return;
  }
  languages.forEach((l) => {
    list.append(el("li", {}, [el("strong", { text: l.name }), el("span", { text: l.level })]));
  });
}

function render(data) {
  const b = data.basics || {};
  $("name").textContent = b.name || "";
  $("role").textContent = b.role || "";
  $("objective").textContent = b.objective || "";
  $("profile-section").hidden = !b.objective;
  document.title = [b.name, b.role].filter(Boolean).join(" – ") || "Resume";
  document.querySelector('meta[name="description"]').content =
    b.objective || `Resume of ${b.name || ""}`;

  renderContact(b);
  $("contact-section").hidden = !$("contact").children.length;

  renderTimeline("experience", "experience-section", data.experience, (j) => ({
    title: j.role,
    subtitle: j.company,
    period: j.period,
    place: j.location,
    bullets: j.highlights,
  }));

  renderSkills(data.skills);

  renderTimeline("education", "education-section", data.education, (e) => ({
    title: e.degree,
    subtitle: e.institution,
    period: e.period,
    place: e.location,
    note: e.details,
  }));

  renderLanguages(data.languages);
}

async function init() {
  const status = $("status");
  try {
    const res = await fetch(DATA_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Could not load ${DATA_URL} (${res.status})`);
    render(await res.json());
    $("resume").hidden = false;
    status.hidden = true;
  } catch (err) {
    status.textContent = "Could not load the resume data: " + err.message;
    console.error(err);
  }
}

$("print").addEventListener("click", () => window.print());
init();
