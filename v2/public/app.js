const $ = (q) => document.querySelector(q),
  app = $("#app"),
  modal = $("#modal");
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icon = (n) => `<i data-lucide="${n}" aria-hidden="true"></i>`;
const brand = `<div class="brand"><span>${icon("shield-check")}</span>Golden Boots</div>`;
const roles = {
  parent: "Parent",
  student: "Student",
  teacher: "Academic Teacher",
  coach: "Football Coach",
};
let d,
  user,
  child,
  staff,
  page = "Overview",
  filter = "",
  week = 0,
  timer,
  authMode = "login",
  role = "parent",
  code =
    new URLSearchParams(location.search).get("invite") ||
    localStorage.invite ||
    "",
  deep = location.hash.slice(1);
if (code) localStorage.invite = code;
const refreshIcons = () => lucide.createIcons();
function toast(msg) {
  if (modal.open) {
    let el = modal.querySelector("[role=alert]");
    if (!el) {
      el = document.createElement("p");
      el.role = "alert";
      modal.append(el);
    }
    el.innerText = msg;
    return;
  }
  $("#toast").innerText = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").innerText = ""), 5500);
}
function btn(text, act, v = "", cl = "") {
  return `<button type="button" class="${cl}" data-act="${act}" data-v="${esc(v)}">${text}</button>`;
}
function input(
  label,
  name,
  type = "text",
  value = "",
  extra = "",
  optional = false,
) {
  return `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${extra} ${optional ? "" : "required"}></label>`;
}
function area(label, name, opt = false) {
  return `<label class="wide">${label}<textarea name="${name}" maxlength="1000" ${opt ? "" : "required"}></textarea></label>`;
}
function select(label, name, choices, value = "") {
  return `<label>${label}<select name="${name}">${choices
    .map((a) => {
      let [v, t] = Array.isArray(a) ? a : [a, a];
      return `<option value="${esc(v)}" ${value === v ? "selected" : ""}>${esc(t)}</option>`;
    })
    .join("")}</select></label>`;
}
const check = (label, n, checked = false) =>
  `<label class="check"><input type="checkbox" name="${n}" ${checked ? "checked" : ""}>${label}</label>`;
const submit = (t) =>
  `<p role="alert"></p><button class="primary">${t} ${icon("arrow-right")}</button>`;
const pw = () =>
  input(
    "Password",
    "password",
    "password",
    "",
    'minlength="8" autocomplete="new-password" placeholder="At least 8 characters"',
  );
const email = () =>
  input(
    "Email address",
    "email",
    "email",
    "",
    'autocomplete="email" placeholder="you@example.com"',
  );
async function api(path, body) {
  let r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  let x = await r.json();
  if (!r.ok) throw Error(x.error || "Please try again");
  return x;
}
function auth(mode = "login") {
  authMode = mode;
  user = null;
  modal.close();
  if (!["verify", "reset"].includes(mode))
    sessionStorage.removeItem("pendingEmail");
  let reg = mode === "register",
    login = mode === "login",
    recover = mode === "forgot",
    verify = mode === "verify",
    reset = mode === "reset";
  const title = {
    login: "Welcome back",
    register: "Create your account",
    forgot: "Reset your password",
    verify: "Check your email",
    reset: "Choose a new password",
  }[mode];
  app.innerHTML = `<div class="entry"><section class="art">${brand}
 <div class="story"><small>${icon("graduation-cap")} ACADEMICS &nbsp; + &nbsp; ${icon("goal")} FOOTBALL</small><h1>One calendar.<br>Two ambitions<span>.</span></h1><p>Plan lessons around training, follow progress and celebrate each milestone together.</p></div>
 <div class="sample"><div class="slot">${icon("book-open")}<div>Academics<small>Lessons, exams and teacher feedback</small></div></div><div class="slot">${icon("goal")}<div>Football<small>Training, fixtures and coach reports</small></div></div></div></section>
 <section class="entrybody">${brand}<div class="auth"><small>GOLDEN BOOTS &nbsp; / &nbsp; ACADEMY</small><h2>${title}</h2>
 <p>${login ? "Use your family, student or staff email to sign in." : reg ? "Choose your role. Parents add students after signing in." : recover ? "Enter your email to request a reset code." : "Enter the six-digit code from your inbox. It expires in 15 minutes."}</p>
 ${reg ? `<div class="tabs">${["parent", "teacher", "coach"].map((x) => btn(roles[x], "role", x, x === role ? "active" : "")).join("")}</div>` : ""}
 <form data-kind="${mode}">${reg ? input("Full name", "name") + (role === "parent" ? input("Mobile number (optional)", "phone", "tel", "", "", true) : input(role === "coach" ? "Academy" : "School", "org") + input(role === "coach" ? "Specialty" : "Subjects", "subject") + input(role === "coach" ? "Age groups" : "Grades", "grades") + input("Experience & qualifications", "qual") + input("Weekly availability", "hours", "text", "", 'placeholder="Mon, Wed 17:00–19:00"')) : ""}
 ${email()}${verify || reset ? input("Email code", "code", "text", "", "inputmode=numeric autocomplete=one-time-code maxlength=6") + (verify && d.cloud ? input("Re-enter your password", "password", "password", "", "autocomplete=current-password") : "") : ""}
 ${login ? input("Password", "password", "password", "", 'autocomplete="current-password" placeholder="Enter your password"') : reg || reset ? pw() + input("Confirm password", "confirm", "password") : ""}
 ${login ? `<div class="row">${check("Remember me", "remember") + btn("Forgot password?", "auth", "forgot", "link")}</div>` : ""}
 ${submit(login ? "Sign in" : reg ? "Create account" : recover ? "Send reset code" : verify ? "Verify email" : "Save password")}</form>
 <center>${login ? "New to Golden Boots? " + btn("Create account", "auth", "register", "link") : btn("Back to sign in", "auth", "login", "link")}</center>
 ${!d.cloud && !d.smtp ? `<p class="notice">Check your local Mail folder for verification codes.</p>` : ""}
 </div></section></div>`;
  refreshIcons();
}
function popup(title, content) {
  modal.innerHTML = `<div class="row"><h2>${esc(title)}</h2>${btn(icon("x"), "close", "", "small")}</div>${content}`;
  modal.showModal();
  refreshIcons();
}
function form(title, kind, content, action = "Save", id = "") {
  popup(
    title,
    `<form data-kind="${kind}" data-id="${esc(id)}" class="grid">${content}${submit(action)}</form>`,
  );
}
const when = (x) =>
  new Date(x).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
function local(x) {
  let a = new Date(x);
  return new Date(+a - a.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
const date = (x) => local(x).slice(0, 10),
  day = 86400000,
  now = () => Date.now();
const name = (id) =>
  d.people.find((x) => x.id === id)?.name || "Former connection";
const kids = () => d.people.filter((x) => x.role === "student");
const links = () =>
  d.links.filter(
    (x) => x.status === "Connected" && (staff || x.child === child?.id),
  );
const roster = () =>
  kids().filter((k) => !staff || links().some((l) => l.child === k.id));
const choices = (a) =>
  a.map((x) => [x.id, x.name + (x.grade ? " · " + x.grade : "")]);
const tag = (t, c = "") => `<span class="tag ${c}">${esc(t)}</span>`;
const card = (title, body, more = "") =>
  `<article><div class="row"><h3>${title}</h3>${more}</div>${body}</article>`;
const list = (a, fn, t = "Nothing here yet.") =>
  a.map(fn).join("") || `<p class="empty">${t}</p>`;
const tabs = {
  Overview: "layout-dashboard",
  "My children": "users",
  "My team": "contact",
  Students: "users",
  Players: "users",
  Calendar: "calendar-days",
  School: "book-open",
  Football: "goal",
  Assessments: "clipboard-check",
  Reports: "chart-no-axes-combined",
  Training: "dumbbell",
  Wellbeing: "heart-pulse",
  Opportunities: "trophy",
  Rewards: "award",
  Pathways: "route",
  Inbox: "mail",
  Copilot: "sparkles",
  Settings: "settings",
};
function activities() {
  return d.events
    .filter((e) => staff || e.child === child?.id)
    .sort((a, b) => a.start - b.start);
}
function reports() {
  return d.reports
    .filter((r) => staff || r.child === child?.id)
    .sort((a, b) => b.at - a.at);
}
const nav = (p, t) => btn(t || p, "nav", p, "link");
function profilePortrait(person, className = "") {
  return person.photo
    ? `<img class="profile-photo ${className}" src="${esc(person.photo)}" alt="Profile photo">`
    : `<span class="profile-fallback ${className}">${esc(person.avatar || person.name?.[0] || "★")}</span>`;
}
function render() {
  staff = ["teacher", "coach"].includes(user.role);
  child = kids().find((k) => k.id === child?.id) || kids()[0];
  let menu = staff
    ? [
        "Overview",
        user.role === "teacher" ? "Students" : "Players",
        "Calendar",
        "Assessments",
        "Reports",
        ...(user.role === "coach" ? ["Pathways", "Training", "Opportunities"] : []),
        "Inbox",
        "Settings",
      ]
    : [
        "Overview",
        ...(user.role === "parent" ? ["My children", "My team"] : []),
        "Calendar",
        "Pathways",
        "School",
        "Football",
        "Training",
        "Reports",
        "Wellbeing",
        "Opportunities",
        ...(user.role === "student" ? ["Rewards"] : []),
        "Inbox",
        "Copilot",
        "Settings",
      ];
  if (!menu.includes(page)) page = "Overview";
  let picker =
    user.role === "parent" && child
      ? select("", "switch", choices(kids()), child.id)
      : "";
  app.innerHTML = `<div class="shell"><aside>${btn(icon("x"), "menu", "", "mobile dismiss")}${brand}<small>${roles[user.role]}</small><nav>${menu.map((t) => btn(icon(tabs[t]) + t + (t !== "Inbox" && d.inbox.some((m) => !m.read && m.section === t) ? '<span class="unread-dot" aria-label="New updates"></span>' : ""), "nav", t, page === t ? "selected" : "")).join("")}</nav>
 ${btn(icon("log-out") + " Sign out", "logout", "", "exit")}</aside><section class="workspace">
 <header>${btn(icon("menu"), "menu", "", "mobile")}<strong>${page}</strong><div class="tools">${picker}${btn(icon("refresh-cw"), "nav", page, "small reload")}${btn(icon("bell") + (d.unread ? " •" : ""), "nav", "Inbox", "small")}${btn(profilePortrait(user), "nav", "Settings", "avatar")}</div></header>
 <div class="content">${!staff && !child && !["Settings", "Inbox", "My children"].includes(page) ? children() : view()}</div></section></div>`;
  refreshIcons();
}
function heading(title, sub, extra = "") {
  return `<div class="heading"><div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>${extra}</div>`;
}
function create() {
  return staff || user.role === "parent"
    ? btn(
        icon("plus") + (staff ? "Create activity" : "Add personal time"),
        "event",
        "",
        "primary",
      )
    : "";
}
function view() {
  let ev = activities(),
    rr = reports(),
    up = ev.filter((x) => x.end >= now() && x.status !== "Cancelled"),
    todo = ev.filter(
      (x) => x.status === "Pending" || x.move || x.clash || due(x),
    );
  switch (page) {
    case "Overview": {
      const scores = (type) => {
        const a = rr.filter((r) => r.role === type && r.score != null);
        return a.length
          ? Math.round(a.reduce((n, x) => n + x.score, 0) / a.length) + "%"
          : "—";
      };
      const stats = staff
        ? [
            [
              "teacher" === user.role ? "Students" : "Players",
              roster().length,
              "users",
            ],
            ["Upcoming", up.length, "calendar"],
            ["To assess", ev.filter(due).length, "clipboard-check"],
            [
              "Requests",
              d.links.filter((x) => x.status === "Pending").length,
              "user-plus",
            ],
          ]
        : [
            ["Academics", scores("teacher"), "book-open"],
            ["Football", scores("coach"), "goal"],
            ["Upcoming", up.length, "calendar"],
            ["Earned XP", child.xp, "award"],
          ];
      return (
        heading(
          "Hello, " + user.name.split(" ")[0],
          staff
            ? "Your groups, schedule and next actions."
            : (user.role === "parent" ? child.name + " · " : "") +
                new Date().toLocaleDateString("en-GB", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                }),
          create(),
        ) +
        `<div class="stats">${stats.map(([label, v, i]) => `<article><span>${icon(i)}</span><div><p>${label}</p><h2>${v}</h2></div></article>`).join("")}</div>
 ${!staff ? `<div class="pathway-summary">${["football", "study"].map((track) => {
          const level = child.pathways?.[track] || 1;
          return card(track === "football" ? "Football pathway" : "Study pathway",
            `<p>Level ${level} · ${esc(GBPathways[track][level - 1].name)}</p><progress max="5" value="${level}"></progress>`,
            nav("Pathways", "View pathway"));
        }).join("")}</div>` : ""}
 <div class="columns"><div>${card("Up next", list(up.slice(0, 6), eventRow, "Your calendar is clear."), nav("Calendar", "See calendar"))}
 ${card("Latest reports", list(rr.slice(0, 3), reportRow, "Completed assessments will appear here."), nav("Reports", "View all"))}</div><div>
 ${card(
   "Needs attention",
   list(
     d.links.filter(
       (l) => l.status === "Pending" && (staff || l.child === child.id),
     ),
     (l) =>
       `<p>Connection · ${esc(name(staff ? l.child : l.staff))}</p>${nav(staff ? (user.role === "teacher" ? "Students" : "Players") : "My team", "View request")}`,
     "",
   ) +
     list(todo.slice(0, 4), eventRow, todo.length ? "" : "No schedule alerts."),
 )}
 ${staff ? card("Quick actions", nav(user.role === "teacher" ? "Students" : "Players", "Manage groups") + nav("Assessments", "Record feedback")) : card("Next goals", goals(rr), nav("Reports", "Details"))}
 <article class="pitch"><small>GOLDEN BOOTS</small><h2>${staff ? "Review your roster" : "Plan your week"}</h2>${nav(staff ? (user.role === "teacher" ? "Students" : "Players") : "Copilot", staff ? "Open directory" : "Ask Copilot →")}</article></div></div>`
      );
    }
    case "My children":
      return children();
    case "My team":
    case "Students":
    case "Players":
      return directory();
    case "Pathways":
      return pathwaysView();
    case "Calendar":
      return calendar(ev);
    case "Assessments":
      return (
        heading(
          "Post-session assessments",
          "Choose a completed session or enter group scores.",
          btn("Bulk assessment", "bulk", "", "primary"),
        ) +
        card(
          "Ready for assessment",
          list(
            ev.filter(due),
            eventRow,
            "No completed sessions awaiting feedback.",
          ),
        ) +
        card("Submitted", list(rr, reportRow))
      );
    case "Reports":
      return (
        heading(
          "Progress reports",
          "Individual feedback and trends across recorded sessions.",
          btn("Print / PDF", "print"),
        ) +
        card("Development goals", goals(rr)) +
        card("History", list(rr, reportRow))
      );
    case "School":
    case "Football": {
      let r = page === "School" ? "teacher" : "coach";
      return (
        heading(
          page + " plan",
          r === "teacher"
            ? child.subjects + " · " + child.school
            : child.position + " · " + child.academy,
        ) +
        card("Weekly focus", esc(child.plan[r])) +
        card(
          "Schedule & announcements",
          list(
            ev.filter((e) => e.role === r),
            eventRow,
          ),
        ) +
        card(
          "Progress",
          list(
            rr.filter((x) => x.role === r),
            reportRow,
          ),
        )
      );
    }
    default:
      return extras();
  }
}

function children() {
  return (
    heading(
      "My children",
      "Create one login per child. Connect their teachers and coaches when ready.",
      btn("+ Add child", "child", "", "primary"),
    ) +
    list(
      kids(),
      (k) =>
        card(
          esc(k.name),
          `<p>${esc(k.email)} · ${esc(k.grade)} · ${esc(k.school)}</p><p>${esc(k.position)} · ${esc(k.academy)}</p>${btn("Edit profile", "child", k.id) + btn("Manage team", "team", k.id, "link")}`,
        ),
      "Add your first child to start planning.",
    )
  );
}
function childForm(id) {
  const k = kids().find((x) => x.id === id) || {};
  const fields = (arr) =>
    arr
      .map(([key, label, type]) =>
        input(
          label,
          key,
          type || "text",
          k[key],
          "",
          !["name", "grade", "school", "subjects", "position"].includes(key),
        ),
      )
      .join("");
  form(
    id ? "Edit child profile" : "Add a child",
    "child",
    fields([
      ["name", "Full name"],
      ["dob", "Date of birth", "date"],
    ]) +
      (id ? "" : email() + pw()) +
      "<h3>School</h3>" +
      fields([
        ["school", "School"],
        ["grade", "Grade and section"],
        ["board", "Exam board"],
        ["subjects", "Subjects"],
        ["strong", "Strong subjects"],
        ["weak", "Subjects needing support"],
        ["academic", "Academic goal"],
        ["study", "Preferred study time"],
      ]) +
      "<h3>Football</h3>" +
      fields([
        ["academy", "Academy"],
        ["position", "Position"],
        ["foot", "Preferred foot"],
        ["experience", "Experience"],
        ["level", "Playing level"],
        ["goal", "Football goal"],
      ]) +
      "<h3>Regular commitments</h3><p>Use 24-hour local time. Leave days blank to skip.</p>" +
      ["school", "practice"]
        .map(
          (a, i) =>
            input(
              i ? "Training days" : "School days",
              a + "Days",
              "text",
              k[a + "Days"],
              'placeholder="Mon, Wed, Fri"',
              true,
            ) +
            input("Start", a + "Start", "time", k[a + "Start"], "", true) +
            input("End", a + "End", "time", k[a + "End"], "", true),
        )
        .join("") +
      '<label class="check wide"><input type="checkbox" name="consent" required>I am the guardian and consent to this child account and school and football notifications.</label>',
    id ? "Save changes" : "Create child login",
    id,
  );
}
function directory() {
  const linked = d.links.filter((l) => staff || l.child === child.id);
  return (
    heading(
      staff ? "Your roster" : child.name + "’s team",
      staff
        ? "Accept family requests and organize groups."
        : "Connect with registered staff. Check their identity before sharing access.",
      staff
        ? btn("+ Create group", "group", "", "primary")
        : btn("Invite by email", "invite", "", "primary"),
    ) +
    card(
      "Connections",
      list(
        linked,
        (l) =>
          `<div class="item"><div><b>${esc(name(staff ? l.child : l.staff))}</b><p>${staff ? esc(l.grade + " · " + l.family) : esc(roles[l.role] + " · " + l.subject)}</p>${tag(l.status)}</div><div>${staff && (l.status === "Pending" || l.join) ? btn("Accept", "accept", l.id, "primary") : ""}${btn(l.status === "Pending" ? "Decline" : "Disconnect", "remove", l.id, "link")}</div></div>`,
        "No connections yet.",
      ),
    ) +
    (staff
      ? card(
          "Groups",
          list(
            d.groups,
            (g) =>
              `<div class="item"><div><b>${esc(g.name)}</b><p>${esc(g.members.map(name).join(", "))}</p></div>${btn("Edit", "group", g.id) + btn("Invite link", "share", g.id, "link")}</div>`,
            "Create a class or squad to post once to everyone.",
          ),
          btn("Profile link", "share", "", "link"),
        )
      : card(
          "Find a teacher or coach",
          `<form data-kind="search">${input("Name, email, specialty, grade, location or school", "q", "search", filter, "", true)}${submit("Search directory")}</form><div id="results"></div>`,
          "<small>Matched by profile</small>",
        ))
  );
}
function results() {
  const target = $("#results");
  if (!target) return;
  target.innerHTML = list(
    d.directory,
    (x) =>
      `<div class="item"><div><b>${esc(x.name)}</b> ${tag(roles[x.role])}<p>${esc([x.org, x.subject, x.grades, x.location, x.hours, x.qual].filter(Boolean).join(" · "))}</p><small>${esc(x.reason)}</small></div>${btn("Connect", "connect", x.id)}</div>`,
    "Try a different search or invite someone.",
  );
}
const kinds = {
  teacher: [
    "Class",
    "Individual tuition",
    "Exam",
    "Homework",
    "Assignment",
    "Revision",
    "Doubt session",
    "Parent meeting",
    "Circular",
    "Holiday",
    "Results",
    "Practice test",
    "Trial lesson",
    "Learning plan",
  ],
  coach: [
    "Team training",
    "Individual training",
    "Fitness test",
    "Technical session",
    "Tactical session",
    "Practice match",
    "Official match",
    "Tournament",
    "Club trial",
    "Recovery",
    "Announcement",
    "Parent meeting",
  ],
  parent: [
    "Family event",
    "Study time",
    "Appointment",
    "Travel",
    "Vacation",
    "Practice",
    "Rest",
    "Personal",
  ],
};
function members(ids = []) {
  return `<fieldset><legend>Select students</legend>${list(roster(), (s) => check(esc(s.name + " · " + s.grade), "kid_" + s.id, ids.includes(s.id)), "Accept a family request first.")}</fieldset>`;
}
function templateFields(type) {
  return (activityTemplates[type] || [])
    .map(([key, label, ...options]) => {
      const v =
        key === "subject" ? user.subject || "" : key === "max" ? 100 : "";
      return options.length
        ? select(label, "detail_" + key, options)
        : input(
            label,
            "detail_" + key,
            key === "max" ? "number" : "text",
            v,
            key === "max" ? 'min="1" max="100000"' : "",
            true,
          );
    })
    .join("");
}
function setTemplate(f) {
  const type = f.elements.type.value;
  const target = f.querySelector("#templateFields");
  if (target) target.innerHTML = templateFields(type);
  const assess = f.elements.assess;
  if (assess)
    assess.checked = ![
      "Homework",
      "Assignment",
      "Circular",
      "Holiday",
      "Results",
      "Announcement",
      "Parent meeting",
      "Learning plan",
      "Recovery",
    ].includes(type);
}
function eventForm() {
  if (staff && !roster().length) return toast("Accept a family request first.");
  let c = user.role === "coach";
  form(
    staff ? "New activity" : "Private family time",
    "event",
    select("Activity type", "type", kinds[user.role]) +
      input("Title", "title") +
      (staff
        ? select("Audience", "audience", [
            ["pick", "Selected students"],
            ["all", "Entire roster"],
            ...d.groups.map((g) => [g.id, g.name]),
          ]) + members()
        : "") +
      input(
        "Start · local time",
        "start",
        "datetime-local",
        local(now() + 300000),
      ) +
      input(
        "Duration (minutes)",
        "minutes",
        "number",
        60,
        'min="1" max="1440"',
      ) +
      select("Repeat", "repeat", ["Once", "Daily", "Weekly", "Custom"]) +
      input("Number of dates", "count", "number", 1, 'min="1" max="60"') +
      input(
        "Custom interval in days",
        "interval",
        "number",
        2,
        'min="1" max="365"',
      ) +
      (staff
        ? select("Format", "format", ["In person", "Online"]) +
          '<div id="place">' +
          input("Location", "place", "text", "", "", true) +
          "</div>" +
          select("Reminder", "reminder", [
            "1 hour",
            "1 day",
            "15 minutes",
            "Off",
          ]) +
          check("Request assessment after session", "assess", true) +
          check("Require parent approval", "approval") +
          '<div id="templateFields" class="template-fields wide">' +
          templateFields(kinds[user.role][0]) +
          "</div>" +
          input(
            "Attach material · PDF or photo",
            "attachment",
            "file",
            "",
            'accept=".pdf,.png,.jpg,.jpeg"',
            true,
          ) +
          input("Materials URL (optional)", "materials", "url", "", "", true)
        : "") +
      area(c ? "Additional notes" : "Additional notes", "notes", true) +
      '<div id="conflicts" class="wide"></div>',
    "Check schedule",
  );
}
const due = (e) =>
  staff && e.assess && e.end <= now() && e.status === "Confirmed" && !e.report;
function eventRow(e) {
  return `<button class="event" data-act="open" data-v="${e.id}"><span class="symbol ${e.role}">${icon(e.role === "coach" ? "goal" : e.role === "teacher" ? "book-open" : "lock")}</span><div><b>${esc(e.title)}</b><p>${esc(when(e.start))} · ${esc(staff ? name(e.child) : e.type)}</p></div>${tag(e.clash ? "Conflict" : e.move ? "New time" : due(e) ? "Assess" : e.status, e.clash || e.move || e.status === "Pending" ? "warn" : e.role)}</button>`;
}
function regular(x) {
  if (staff) return "";
  return ["school", "practice"]
    .map((k) =>
      (child[k + "Days"] || "")
        .toLowerCase()
        .split(/[, ]+/)
        .some(
          (v) =>
            v.slice(0, 3) ===
            x.toLocaleDateString("en-GB", { weekday: "short" }).toLowerCase(),
        )
        ? tag(
            (k === "school" ? "School" : "Training") +
              " · " +
              child[k + "Start"] +
              " – " +
              child[k + "End"],
            k === "school" ? "teacher" : "coach",
          )
        : "",
    )
    .join(" ");
}
function calendar(ev) {
  let start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7) + week * 7);
  return (
    heading(
      "Weekly calendar",
      "School, football and private commitments · " +
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      create(),
    ) +
    card(
      "Week of " + date(start),
      Array.from({ length: 7 }, (_, i) => {
        let x = new Date(start);
        x.setDate(x.getDate() + i);
        return `<div class="weekday"><b>${x.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })}</b><div>${regular(x)} ${list(
          ev.filter((e) => date(e.start) === date(x)),
          eventRow,
          regular(x) ? "" : "Free",
        )}</div></div>`;
      }).join(""),
      `<div>${btn("←", "week", "-1") + btn("Today", "week", "0", "link") + btn("→", "week", "1")}</div>`,
    )
  );
}
function eventDetail(id) {
  const e = activities().find((x) => x.id === id);
  if (!e) return;
  let parent = user.role === "parent",
    active = !["Cancelled", "Completed"].includes(e.status);
  popup(
    e.title,
    `<p>${esc(e.type)} · ${esc(name(e.child))} · ${esc(name(e.owner))}</p><h3>${when(e.start)} — ${when(e.end)}</h3>${tag(e.status)}
 ${Object.entries(e.details || {})
   .map(([k, v]) => `<p><b>${esc(k)}</b> · ${esc(v)}</p>`)
   .join("")}
 <p>${esc([e.subject, e.intensity, e.equipment, e.notes].filter(Boolean).join(" · "))}</p>
 ${e.file ? `<a href="/api/file/${e.file}">Download materials</a>` : ""} ${[e.place, e.materials].map((t) => (t?.startsWith("https://") ? `<a href="${esc(t)}" target="_blank" rel="noopener">${esc(t)}</a>` : esc(t))).join(" ")}
 ${e.clash ? '<p class="notice">Schedule conflict · Another commitment overlaps this time.</p>' : ""}
 ${e.move ? `<p class="notice">Suggested time · ${when(e.move.start)}<br>Waiting for ${e.move.by === e.owner ? "parent" : "staff"} approval.</p>` : ""}
 <div class="actions">${e.finished ? tag("Student marked complete") : user.role === "student" && e.status === "Confirmed" && ["Homework", "Assignment", "Learning plan"].includes(e.type) ? btn("Mark complete", "finish", e.id, "primary") : ""}${active && parent && e.status === "Pending" ? btn("Approve", "approve", id, "primary") + btn("Decline", "decline", id) : ""}
 ${active && e.move && user.id !== e.move.by && (parent || staff) ? btn("Approve new time", "agree", id, "primary") + btn("Keep original", "keep", id) : ""}
 ${active && !e.move && (staff || parent) && e.end > now() ? btn("Find new time", "move", id) : ""}
 ${active && user.id === e.owner ? btn("Cancel activity", "cancel", id) : ""}${due(e) ? btn("Submit assessment", "assess", id, "primary") : ""}</div>`,
  );
}
function assessment(id) {
  const e = activities().find((x) => x.id === id),
    c = user.role === "coach";
  if (!e) return;
  const skills = [
    "Passing",
    "Shooting",
    "Dribbling",
    "Control",
    "Tactics",
    "Teamwork",
    "Discipline",
    "Stamina",
  ];
  const numeric = (t) => input(t, t, "number", "", 'min="0" step="any"', true);
  const ratings = (items) =>
    items
      .map((t) => input(t + " / 5", t, "number", "", 'min="1" max="5"', true))
      .join("");
  let fields = "";
  if (c) {
    if (e.type === "Fitness test")
      fields =
        ["Distance (m)", "Time (seconds)", "Finish speed (m/s)"]
          .map(numeric)
          .join("") + ratings(["Stamina"]);
    else if (
      ["Practice match", "Official match", "Tournament", "Club trial"].includes(
        e.type,
      )
    )
      fields =
        ratings(["Tactics", "Teamwork", "Discipline", "Stamina"]) +
        ["Goals", "Assists"].map(numeric).join("");
    else if (e.type === "Recovery")
      fields = area("Recovery observations", "observations", true);
    else
      fields =
        ratings(
          e.type === "Technical session"
            ? skills.slice(0, 4)
            : e.type === "Tactical session"
              ? ["Tactics", "Teamwork"]
              : skills,
        ) + ["Load minutes", "Effort / 10"].map(numeric).join("");
  } else {
    if (["Exam", "Practice test", "Assignment"].includes(e.type))
      fields =
        input("Marks", "marks", "number", "", 'min="0" step="any"', true) +
        input("Out of", "max", "number", e.max || 100, 'min="1"');
    else
      fields =
        select("Understanding", "understanding", [
          "Developing",
          "Secure",
          "Strong",
        ]) +
        select("Homework", "homework", [
          "Not assigned",
          "Pending",
          "Completed",
        ]);
  }
  form(
    "Assess " + name(e.child) + " · " + e.title,
    "assess",
    '<p class="wide">' +
      esc(e.type) +
      " · Complete the fields relevant to this activity.</p>" +
      select("Attendance", "attendance", [
        "Present",
        "Late",
        "Absent",
        "Excused",
      ]) +
      fields +
      input(
        "Topic or skill",
        "topic",
        "text",
        e.details?.["Lesson topic"] || e.details?.["Training focus"] || "",
      ) +
      input("Target %", "target", "number", 85, 'min="1" max="100"') +
      area("Strengths and comments", "comments") +
      area("What to practise next", "next"),
    "Submit and send report",
    id,
  );
}
function reportRow(r) {
  return `<div class="item"><div><b>${esc(r.topic)} · ${r.score == null ? "Unscored" : r.score + "%"}</b><p>${esc(name(r.child))} · ${when(r.at)} · ${esc(r.attendance)}</p><p>${esc(r.analysis)}</p><p>${esc(r.next)}</p>${r.reply ? `<p><b>Parent feedback</b> · ${esc(r.reply)}</p>` : ""} ${r.file ? `<a href="/api/file/${r.file}">Worksheet</a>` : ""}</div><div><a href="/api/pdf/${r.id}" target="_blank">PDF</a>${user.role === "parent" ? btn(r.reply ? "Update feedback" : "Give feedback", "feedback", r.id, "link") : ""}</div></div>`;
}
function goals(rr) {
  let seen = new Set();
  return list(
    rr
      .filter((r) => {
        let k = r.child + r.role + r.topic;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, page === "Overview" ? 3 : 100),
    (r) =>
      `<section class="goal"><b>${esc((staff ? name(r.child) + " · " : "") + r.topic)}</b><p>${r.score ?? "—"}% · Goal ${r.target}%</p><progress class="${r.role}" max="100" value="${r.score || 0}"></progress><p>${esc(r.next)}</p></section>`,
    "Your next assessment will set a goal.",
  );
}

function scheduleNote(s) {
  if (!s) return "";
  return `<p class="schedule-note">${s.conflicts ? "Schedule conflicts need to be resolved." :
    "No conflicts found in recorded commitments."} ${!s.school || !s.practice ?
    "Some school or training times are missing. Check them with the family." : "School and training times are recorded."}</p>`;
}
function pathwayTimeline(track, level) {
  return `<ol class="pathway-list">${GBPathways[track].map((item, i) => {
    const n = i + 1;
    return `<li class="${n === level ? "current" : n < level ? "complete" : "locked"}">
      <div class="row"><b>${n} · ${esc(item.name)}</b>${tag(n === level ? "Current level" : n < level ? "Completed" : n === level + 1 ? "Next level" : "Upcoming")}</div>
      ${track === "football" ? `<p>India · ${esc(item.India)}</p><p>Dubai · ${esc(item.Dubai)}</p>` :
        `<p>${esc(item.grade)} · ${esc(item.goal)}</p><p>Support · ${esc(item.help)}</p>`}</li>`;
  }).join("")}</ol>`;
}
function pathwaysView() {
  if (staff) return heading("Player pathways", "Confirm the next football level for connected players.") +
    list(roster().filter((k) => k.pathways), (k) => {
      const p = k.pathways, level = p.football;
      return card(esc(k.name), `<p>Level ${level} · ${esc(GBPathways.football[level - 1].name)}</p>
        ${p.study ? `<p>Shared study level · ${esc(GBPathways.study[p.study - 1].name)}</p>` : ""}
        ${scheduleNote(k.pathwaySchedule)}
        <details><summary>View football levels</summary>${pathwayTimeline("football", level)}</details>
        ${level < 5 ? p.confirmed ? tag("Awaiting parent decision") :
          btn("Confirm next level", "pathwayConfirm", k.id, "primary") : tag("Advanced reached")}`);
    }, "Connect a player to begin.");
  const p = child.pathways || { football: 1, study: 1 };
  return heading("Development pathways", "Football and study progress independently. Each starts at level 1.") +
    scheduleNote(child.pathwaySchedule) +
    `<div class="columns"><div>${["football", "study"].map((track) => {
      const level = p[track], next = level + 1;
      const ready = track === "study" || p.confirmed?.level === next;
      return card(track === "football" ? "Football pathway" : "Study pathway",
        pathwayTimeline(track, level) + (level === 5 ? tag("Pathway complete") :
          track === "football" && !ready ? "<p>A connected coach must confirm the next level.</p>" :
          user.role === "parent" ? btn("Choose next level", "pathwayMove", track, "primary") :
            "<p>Your parent chooses when to move to the next level.</p>"));
    }).join("")}</div><div>
      ${user.role === "parent" ? card("Study privacy",
        `<p>Study results remain private. You can share the study level with connected coaches.</p>
        ${btn(p.shareStudy ? "Stop sharing study level" : "Share study level", "pathwayShare", p.shareStudy ? "off" : "on", "link")}`) : ""}
      ${card("Before each move", "<p>The coach confirms football readiness and the parent chooses. Review training and study time before moving either pathway.</p>")}
      ${card("Higher education entry guide", entryGuide())}
    </div></div>`;
}
function entryGuide() {
  const rows = [
    ["India", "Class 12 marks", "CUET, JEE or NEET as applicable", "Sports certificates for sports quota"],
    ["UAE", "Grade 12 certificate and equivalency if requested", "English test such as IELTS", "University rules and sports scholarship"],
    ["UK", "Predicted or final grades", "IELTS or similar and some subject tests", "UCAS form, statement and reference"],
    ["USA", "Grades 9–12 record", "SAT or ACT at many universities, English test at some", "Essays, activities and recommendations"],
    ["US college soccer", "16 core courses and minimum grade average", "As each college asks", "NCAA registration and match videos"],
  ];
  return `<p>Family checklist from the supplied study pathway. Confirm current requirements on official websites. Golden Boots does not provide mentoring, write essays or promise admission.</p>
    ${rows.map(([region, grades, tests, prep]) => `<section class="goal"><b>${esc(region)}</b><p>${esc(grades)}</p><p>Tests · ${esc(tests)}</p><p>Prepare · ${esc(prep)}</p></section>`).join("")}`;
}

function extras() {
  const student = user.role === "student",
    parent = user.role === "parent";
  if (page === "Training")
    return (
      heading(
        "Training changes",
        "Your coach reviews changes before they take effect.",
        !staff ? btn("Request change", "training", "", "primary") : "",
      ) +
      card(
        "Requests",
        list(
          d.training.filter((t) => staff || t.child === child.id),
          (t) =>
            `<div class="item"><div><b>${esc(name(t.child))} · ${esc(t.text)}</b><p>${esc(t.status + " · " + (t.review || ""))}</p></div>${staff && t.status === "Pending" ? btn("Review", "review", t.id) : ""}</div>`,
        ),
      )
    );
  if (page === "Opportunities")
    return (
      heading(
        "Trials & tournaments",
        "Only events posted by connected coaches appear here.",
        staff ? create() : "",
      ) +
      (!staff
        ? card(
            "Your club pathway",
            `<p>Level ${child.pathways.football} · ${esc(GBPathways.football[child.pathways.football - 1].name)} · ${esc(child.position)}</p><p>${esc(child.goal)}</p>${nav("Pathways", "View football pathway")}<ol><li>Practise the target skill</li><li>Request your coach’s review</li><li>Play a tournament</li><li>Check trial requirements</li><li>Attend an approved trial</li></ol>${goals(reports().filter((r) => r.role === "coach"))}<p>Ask your coach for a readiness review. Confirm eligibility and registration with the organizer.</p>`,
          )
        : "") +
      card(
        "Events",
        list(
          activities().filter((e) =>
            ["Tournament", "Club trial"].includes(e.type),
          ),
          eventRow,
        ),
      )
    );
  if (page === "Wellbeing")
    return (
      heading(
        "Food & recovery",
        "Private to your family.",
        btn("Daily check-in", "check", "", "primary"),
      ) +
      card(
        "Your plan",
        `<p>${esc(child.plan.food)}</p><p>${esc(child.plan.rest)}</p>`,
      ) +
      card(
        "Daily log",
        list(
          child.logs,
          (x) =>
            `<p>${esc(x.day)} · ${esc(x.energy)} energy · ${esc(x.sleep)} h sleep · ${esc(x.meal)} · ${esc(x.water)}</p>`,
        ),
      )
    );
  if (page === "Rewards")
    return (
      heading(
        "Your achievements",
        "Earn points through learning, attendance and recovery.",
        btn("Study reflection", "reflection", "", "primary"),
      ) +
      `<article class="pitch"><h1>Level ${1 + Math.floor(child.xp / 100)}</h1><h2>${child.xp} XP · ${child.streak} day streak</h2><progress value="${child.xp % 100}" max="100"></progress></article>` +
      card(
        "Trophy shelf",
        list(
          child.badges,
          (t) => tag("★ " + t),
          "Record your first check-in to unlock a badge.",
        ),
      ) +
      card(
        "Weekly challenge",
        `<p>Check in on three days this week · ${child.weekCount}/3</p><p>Check-in +10 · Reflection +15 · Attended class +20 · Weekly challenge +50. Rest days count.</p>${list(child.points.slice(0, 20), (x) => `<p>${esc(x.day + " · " + x.label)} +${x.xp} XP</p>`)}`,
      )
    );
  if (page === "Settings")
    return (
      heading("Your account", roles[user.role]) +
      card(
        esc(user.name),
        `<div class="photo-settings">${profilePortrait(user, "large-portrait")}${btn("Add or change photo", "photo", "", "primary")}${user.photo ? btn("Remove photo", "removePhoto") : ""}</div><p>${esc(user.email)}</p><p>${d.smtp ? "Email notifications on" : d.cloud ? "Delivery disabled" : "Local mail previews"} · ${d.forms ? "Google Forms · " + esc(d.formStatus) : "In-app assessments"}</p><form data-kind="profile">${select("Avatar", "avatar", ["⚽", "⭐", "🏆", "📚", "🦁", "🚀"], user.avatar)}${staff ? ["org", "subject", "grades", "location", "hours", "qual"].map((k, i) => input(["Institution", "Subjects or specialty", "Grades or age groups", "Location", "Availability", "Qualifications"][i], k, "text", user[k], "", true)).join("") + input("Available days for suggested times", "freeDays", "text", user.freeDays, 'placeholder="Mon, Wed, Fri"', true) + input("Available from", "freeStart", "time", user.freeStart, "", true) + input("Available until", "freeEnd", "time", user.freeEnd, "", true) : ""}${submit("Save profile")}</form>`,
      ) +
      card(
        "Notification status",
        list(
          d.delivery,
          (x) =>
            `<p>${esc(x.subject)} · ${esc({ queued: "Waiting to send", sending: "Sending", accepted: "Accepted by mail server", review: "Needs review", skipped: "Skipped", preview: "Local preview" }[x.status] || x.status)}</p>`,
        ),
      )
    );
  if (page === "Inbox")
    return (
      heading(
        "Inbox",
        "Notifications and conversations",
        btn("New message", "message", "", "primary"),
      ) +
      card(
        "Latest messages",
        list(
          d.inbox,
          (m) =>
            `<section class="goal"><b>${esc(m.title)}</b><p>${esc(m.body)}</p><small>${when(m.at)}</small></section>`,
        ),
        btn("Mark read", "read", "", "link"),
      )
    );
  if (page === "Copilot")
    return (
      heading(
        "Golden Boots Copilot",
        "Answers use " + child.name + "’s schedule and reports.",
      ) +
      card(
        "Ask about your week",
        `<div id="answer"></div>${["Plan my week", "Upcoming exams", "Football goals", "Nutrition", "Schedule conflicts", "Club trials"].map((t) => btn(t, "prompt", t)).join("")}<form data-kind="ask">${input("Your question", "question")}${submit("Ask Copilot")}</form>`,
      )
    );
}
function memberships(id) {
  const g = d.groups.find((x) => x.id === id);
  form(
    "Class or squad",
    "group",
    input("Group name", "name", "text", g?.name) + members(g?.members),
    "Save group",
    id,
  );
}
async function action(a, v) {
  let e = user && activities().find((x) => x.id === v);
  switch (a) {
    case "auth":
      return auth(v);
    case "role":
      role = v;
      return auth("register");
    case "logout":
      await api("logout", {});
      page = "Overview";
      child = null;
      return load();
    case "close":
      return modal.close();
    case "menu":
      $("aside").classList.toggle("show");
      return;
    case "nav":
      if (d.inbox.some((m) => !m.read && m.section === v)) {
        await api("readSection", { section: v });
        d.inbox.filter((m) => m.section === v).forEach((m) => (m.read = true));
      }
      page = v;
      week = 0;
      window.scrollTo(0, 0);
      return load();
    case "week":
      week = v === "0" ? 0 : week + Number(v);
      return render();
    case "photo":
      return form("Add profile photo", "profilePhoto",
        '<label class="wide">Choose a photo<input type="file" name="photoFile" accept="image/jpeg,image/png,image/webp" required></label>' +
        '<div id="photo-preview" class="wide"></div><p>JPEG, PNG or WebP, up to 10 MB.</p>',
        "Save photo", v);
    case "removePhoto":
      if (!confirm("Remove your profile photo?")) return;
      await api("profilePhoto", { remove: true, child: v || user.id });
      await load();
      return toast("Photo removed");
    case "pathwayConfirm": {
      const k = roster().find((x) => x.id === v);
      if (!k?.pathways) return;
      const next = k.pathways.football + 1;
      return form("Confirm " + GBPathways.football[next - 1].name, "pathwayConfirm",
        scheduleNote(k.pathwaySchedule) +
        `<input type="hidden" name="level" value="${next}">` +
        '<label class="check wide"><input type="checkbox" name="reviewed" required>I reviewed school and training time and confirm this player is ready.</label>',
        "Confirm readiness", v);
    }
    case "pathwayMove": {
      const next = child.pathways[v] + 1;
      return form("Choose " + GBPathways[v][next - 1].name, "pathwayMove",
        scheduleNote(child.pathwaySchedule) +
        `<input type="hidden" name="track" value="${v}"><input type="hidden" name="level" value="${next}">` +
        '<label class="check wide"><input type="checkbox" name="reviewed" required>I reviewed school and training time and choose this next level.</label>',
        "Move to next level");
    }
    case "pathwayShare":
      await api("pathwayShare", { child: child.id, share: v });
      await load();
      return toast("Study sharing updated");
    case "child":
      return childForm(v);
    case "team":
      child = kids().find((k) => k.id === v);
      page = "My team";
      return load();
    case "group":
      return memberships(v);
    case "share": {
      let x = await api("share", { id: v });
      return popup(
        "Invitation link",
        input(
          "Share this link with a parent",
          "url",
          "text",
          location.origin + "/?invite=" + x.code,
          "readonly",
        ) + btn("Copy link", "copy"),
      );
    }
    case "copy":
      await navigator.clipboard.writeText($("[name=url]").value);
      return toast("Copied");
    case "invite":
      return form(
        "Invite a professional",
        "invite",
        select("Role", "role", Object.entries(roles).slice(2)) + email(),
        "Send invitation",
      );
    case "event":
      return eventForm();
    case "open":
      return eventDetail(v);
    case "move": {
      let x = await api("suggest", { id: v }).catch(() => ({ start: null }));
      return form(
        "Suggest a new time",
        "move",
        (x.start
          ? "<p>First free slot using the calendars on file. Confirm availability with the other person.</p>"
          : "<p>No suggested slot. Pick a time to request.</p>") +
          input(
            "Proposed start",
            "start",
            "datetime-local",
            x.start ? local(x.start) : "",
          ),
        e.role === "parent" ? "Update time" : "Request approval",
        v,
      );
    }
    case "assess":
      return assessment(v);
    case "bulk": {
      let dueList = activities().filter(due);
      if (!dueList.length) return toast("No sessions awaiting assessment");
      return form(
        "Group results",
        "bulk",
        "<p>Fill in scores for attending students only. Leave others blank.</p>" +
          dueList
            .map((e) =>
              input(
                esc(
                  name(e.child) +
                    " · " +
                    e.title +
                    " · " +
                    when(e.start) +
                    " (%)",
                ),
                "score_" + e.id,
                "number",
                "",
                'min="0" max="100"',
                true,
              ),
            )
            .join("") +
          input("Topic or skill", "topic") +
          input("Target %", "target", "number", 85) +
          area("Group comments", "comments") +
          area("Next steps", "next"),
        "Send individual reports",
      );
    }
    case "feedback":
      return form(
        "Family feedback",
        "feedback",
        select("Progress", "status", ["Fixed", "Needs practice"]) +
          area("Notes", "notes", true) +
          input(
            "Worksheet photo or PDF",
            "attachment",
            "file",
            "",
            'accept=".pdf,.png,.jpg,.jpeg"',
            true,
          ) +
          input("Worksheet link (optional)", "url", "url", "", "", true),
        "Share with staff",
        v,
      );
    case "training":
      return form(
        "Change request",
        "training",
        select(
          "Coach",
          "coach",
          links()
            .filter((l) => l.role === "coach")
            .map((l) => [l.staff, name(l.staff)]),
        ) + area("What needs to change?", "text"),
        "Ask coach",
      );
    case "review":
      return form(
        "Coach review",
        "review",
        select("Decision", "status", [
          "Accepted",
          "Needs changes",
          "Declined",
        ]) + area("Coach feedback", "review"),
        "Send decision",
        v,
      );
    case "reflection":
      return form(
        "Daily reflection",
        "reflection",
        area("What did you learn?", "text"),
        "Save reflection",
      );
    case "check":
      return form(
        "Daily check-in",
        "check",
        input(
          "Hours slept",
          "sleep",
          "number",
          8,
          'min="0" max="24" step=".5"',
        ) +
          select("Energy", "energy", ["Good", "Low", "High"]) +
          input("Meal notes", "meal") +
          input("Hydration notes", "water"),
        "Save check-in",
      );
    case "message":
      return form(
        "New message",
        "message",
        select(
          "Recipient",
          "to",
          choices(d.people.filter((x) => x.id !== user.id)),
        ) + area("Message", "body"),
        "Send",
      );
    case "prompt":
      $("[name=question]").value = v;
      return $("[name=question]").form.requestSubmit();
    case "print":
      return window.print();
    case "remove":
    case "cancel":
      if (
        !confirm(
          a === "remove" ? "End this connection?" : "Cancel this activity?",
        )
      )
        return;
  }
  await api(a, { id: v, child: child?.id });
  modal.close();
  await load();
  toast("Saved");
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-act]");
  if (b) action(b.dataset.act, b.dataset.v).catch((e) => toast(e.message));
});
document.addEventListener("change", (ev) => {
  let el = ev.target;
  if (el.name === "photoFile") {
    const preview = $("#photo-preview");
    preview.replaceChildren();
    if (el.files[0]) {
      preparePhoto(el.files[0]).then((data) => {
        if (el.files[0] && preview.isConnected) {
          const img = document.createElement("img");
          img.className = "profile-photo large-portrait";
          img.src = data;
          img.alt = "Photo preview";
          preview.replaceChildren(img);
        }
      }).catch((err) => toast(err.message));
    }
  }
  if (el.name === "repeat") {
    el.form.elements.count.value = el.value === "Once" ? 1 : 2;
  }
  if (el.name === "switch") {
    child = kids().find((k) => k.id === el.value);
    load();
  }
  if (el.name === "type" && el.form?.dataset.kind === "event")
    setTemplate(el.form);
  if (el.name === "type" && el.form?.elements.assess) {
    el.form.elements.assess.checked = ![
      "Homework",
      "Assignment",
      "Circular",
      "Holiday",
      "Results",
      "Announcement",
      "Parent meeting",
      "Learning plan",
    ].includes(el.value);
  }
  if (el.name === "format")
    $("#place").innerHTML =
      el.value === "Online"
        ? input("Meeting URL", "place", "url", "", 'pattern="https://.*"')
        : input("Location", "place", "text", "", "", true);
  if (el.name === "audience") $("fieldset").hidden = el.value !== "pick";
  if (el.form?.dataset.kind === "event" && el.name !== "policy") {
    el.form.dataset.checked = "";
    $("#conflicts").innerHTML = "";
    el.form.querySelector(".primary").textContent = "Check schedule";
  }
});
async function preparePhoto(file) {
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 10 * 1024 * 1024) throw Error("Choose a JPEG, PNG or WebP under 10 MB.");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally {
    bitmap.close();
  }
}
document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  let f = ev.target,
    k = f.dataset.kind,
    b = f.querySelector(".primary"),
    data = {
      ...Object.fromEntries(new FormData(f)),
      id: f.dataset.id,
      child: child?.id,
      role: f.elements.namedItem("role")?.value || role,
    };
  if (k === "pathwayConfirm") data.child = f.dataset.id;
  if (data.start) data.start = +new Date(data.start);
  b.disabled = true;
  try {
    if (k === "search") {
      filter = data.q;
      await load();
      return;
    }
    if (k === "event" && !f.dataset.checked) {
      let x = await api("checkSchedule", data);
      $("#conflicts").innerHTML =
        "<p>" +
        esc(x.message) +
        "</p>" +
        (x.conflicts && staff
          ? select("Conflicts", "policy", [
              ["skip", "Exclude unavailable dates"],
              ["ask", "Request attendance confirmation"],
            ])
          : "");
      f.dataset.checked = "yes";
      b.textContent = "Publish";
      return;
    }
    if (k === "profilePhoto") {
      data.photo = await preparePhoto(f.elements.photoFile.files[0]);
      delete data.photoFile;
      data.child = f.dataset.id || user.id;
    }
    let file = f.elements.attachment?.files[0];
    delete data.attachment;
    if (file) {
      if (file.size > 3000000) throw Error("Maximum file size is 3 MB.");
      data.file = await new Promise((resolve, reject) => {
        let r = new FileReader();
        r.onload = () => resolve(r.result.split(",")[1]);
        r.onerror = reject;
        r.readAsDataURL(file);
      });
    }
    let x = await api(k, data);
    if (k === "ask") {
      $("#answer").innerText =
        (x.source
          ? x.source + " · " + x.trace.join(", ") + "\n\n"
          : "Local rules summary\n\n") + x.text;
      return;
    }
    if (k === "register" || k === "forgot") {
      sessionStorage.pendingEmail = JSON.stringify([
        k === "forgot" ? "reset" : "verify",
        data.email,
      ]);
      auth(k === "forgot" ? "reset" : "verify");
      $("[name=email]").value = data.email;
      return;
    }
    if (k === "reset") {
      auth();
      toast("Password saved");
      return;
    }
    modal.close();
    await load();
    toast(x.message || "Saved");
  } catch (err) {
    f.querySelector("[role=alert]").innerText = err.message;
  } finally {
    b.disabled = false;
  }
});
async function load() {
  d = await api(
    "state?child=" +
      encodeURIComponent(child?.id || "") +
      "&q=" +
      encodeURIComponent(filter),
  );
  user = d.user;
  if (!user) {
    if (sessionStorage.pendingEmail) {
      let [mode, email] = JSON.parse(sessionStorage.pendingEmail);
      auth(mode);
      $("[name=email]").value = email;
      return;
    }
    return auth();
  }
  sessionStorage.removeItem("pendingEmail");
  render();
  results();
  if (code && user.role === "parent" && child) {
    let c = code;
    code = "";
    delete localStorage.invite;
    history.replaceState(null, "", "/");
    try {
      let result = await api("resolve", { code: c });
      popup(
        "Join " + result.name,
        `<form data-kind="connect">${select("Child", "childChoice", choices(kids()))}<input type="hidden" name="inviteCode" value="${esc(c)}">${submit("Request connection")}</form>`,
      );
    } catch (e) {
      toast(e.message);
    }
  }
  if (deep) {
    let id = deep;
    deep = "";
    history.replaceState(null, "", "/");
    if (staff && activities().some((x) => x.id === id && due(x)))
      assessment(id);
    else eventDetail(id);
  }
}
load().catch((e) => toast(e.message));
window.addEventListener("focus", () => {
  if (
    user &&
    !modal.open &&
    !document.activeElement.matches("input,textarea,select") &&
    !["Settings", "Copilot"].includes(page)
  )
    load().catch((e) => toast(e.message));
});
