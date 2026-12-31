import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
test("Golden Boots · fresh accounts through both report cards", async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "golden-boots-qa-"));
  const port = 32000 + Math.floor(Math.random() * 5000),
    url = "http://127.0.0.1:" + port + "/api/";
  const proc = spawn(process.execPath, ["server.mjs"], {
    env: { ...process.env, GB_DATA: dir, GB_PORT: port + "" },
    stdio: "inherit",
  });
  t.after(() => proc.kill());
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(url + "state")).ok) break;
    } catch {}
    await wait(250);
  }
  const cookies = {};
  async function req(who, act = "state", body) {
    let r = await fetch(url + act, {
      method: body ? "POST" : "GET",
      headers: {
        "content-type": "application/json",
        cookie: cookies[who] || "",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (r.headers.get("set-cookie"))
      cookies[who] = r.headers.get("set-cookie").split(";")[0];
    if (act.startsWith("pdf/")) {
      assert.equal(r.status, 200);
      assert.ok((await r.arrayBuffer()).byteLength > 600);
      return;
    }
    let x = await r.json();
    assert.ok(r.ok, act + " " + x.error);
    return x;
  }
  const password = "test-pass-124!",
    email = (role) => role + "@test.example.test";
  const preview = () =>
    fs
      .readdirSync(dir + "/Mail")
      .filter((a) => a.endsWith(".txt"))
      .map((a) => fs.readFileSync(dir + "/Mail/" + a, "utf8"));
  for (let role of ["parent", "teacher", "coach"])
    await req(role, "register", {
      name: "QA " + role,
      role,
      email: email(role),
      password,
      confirm: password,
      subject: "Maths",
    });
  await wait(5500);
  for (let role of ["parent", "teacher", "coach"]) {
    let code = preview()
      .find((x) => x.startsWith(email(role)))
      .slice(-6);
    await req(role, "verify", { email: email(role), code });
  }
  await req("parent", "child", {
    email: email("student"),
    name: "Sam",
    consent: "on",
    password,
    school: "School",
    subjects: "Maths",
    position: "Forward",
    grade: "8",
  });
  await req("student", "login", { email: email("student"), password });
  let data = await req("parent"),
    child = data.people[0].id;
  const photo = "data:image/jpeg;base64," + Buffer.from([255, 216, 255, 224, 255, 217]).toString("base64");
  await req("parent", "profilePhoto", { child, photo });
  assert.equal((await req("student")).user.photo, photo);
  await assert.rejects(req("student", "profilePhoto", { child: (await req("parent")).user.id, photo }));
  await req("parent", "profilePhoto", { child, remove: true });
  assert.equal((await req("student")).user.photo, "");
  let start = Date.now() + 4000;
  for (let role of ["teacher", "coach"]) {
    let id = data.directory.find((u) => u.role === role).id;
    await req("parent", "connect", { child, id });
    let l = (await req(role)).links[0];
    await req(role, "accept", { id: l.id });
    if (role === "coach") {
      let family = (await req("parent")).people.find((p) => p.id === child);
      assert.equal(family.pathways.football, 1);
      assert.equal(family.pathways.study, 1);
      let player = (await req("coach")).people.find((p) => p.id === child);
      assert.equal(player.pathways.study, undefined);
      await assert.rejects(req("parent", "pathwayMove", {
        child, track: "football", level: 2, reviewed: "on",
      }));
      await assert.rejects(req("student", "pathwayMove", {
        child, track: "study", level: 2, reviewed: "on",
      }));
      await req("coach", "pathwayConfirm", { child, level: 2, reviewed: "on" });
      await req("parent", "pathwayMove", { child, track: "football", level: 2, reviewed: "on" });
      await assert.rejects(req("parent", "pathwayMove", {
        child, track: "study", level: 3, reviewed: "on",
      }));
      await req("parent", "pathwayMove", { child, track: "study", level: 2, reviewed: "on" });
      player = (await req("coach")).people.find((p) => p.id === child);
      assert.equal(player.pathways.football, 2);
      assert.equal(player.pathways.study, undefined);
      await req("parent", "pathwayShare", { child, share: "on" });
      assert.equal((await req("coach")).people.find((p) => p.id === child).pathways.study, 2);
      await req("parent", "pathwayShare", { child, share: "off" });
    }
    await req(role, "group", { name: "Team", ["kid_" + child]: "on" });
    let group = (await req(role)).groups[0];
    let event = {
      title: role + " session",
      type: role === "teacher" ? "Class" : "Team training",
      audience: group.id,
      start,
      minutes: 1,
      repeat: "Once",
      approval: "on",
      assess: "on",
      policy: "ask",
    };
    let result = await req(role, "checkSchedule", event);
    if (role === "coach") assert.equal(result.conflicts, 1);
    await req(role, "event", event);
    let e = (await req(role)).events[0];
    await assert.rejects(req("student", "approve", { id: e.id }));
    await req("parent", "approve", { id: e.id });
    await assert.rejects(req(role, "assess", { id: e.id }));
  }
  assert.equal((await req("student")).events.length, 2);
  await req("student", "check", { child, sleep: 8, energy: "Good" });
  await req("student", "reflection", { text: "Maths" });
  assert.equal((await req("student")).people[0].xp, 25);
  await req("student", "training", {
    child,
    coach: (await req("coach")).user.id,
    text: "Passing",
  });
  await req("coach", "review", {
    id: (await req("coach")).training[0].id,
    status: "Accepted",
    review: "Approved",
  });
  console.log(
    "Verified family, staff, conflict, approval, wellbeing and reward flows. Waiting for real end time.",
  );
  await wait(Math.max(0, start + 70000 - Date.now()));
  for (let role of ["teacher", "coach"]) {
    assert(
      preview().some(
        (t) => t.startsWith(email(role)) && t.includes("Assessments"),
      ),
    );
    let e = (await req(role)).events[0];
    let a = {
      id: e.id,
      attendance: "Present",
      topic: role,
      comments: "Good",
      next: "Practise",
      target: 90,
      ...(role === "teacher" ? { marks: 42, max: 50 } : { Passing: "4" }),
    };
    await req(role, "assess", a);
    await assert.rejects(req(role, "assess", a));
  }
  for (let role of ["parent", "student"]) {
    let rr = (await req(role)).reports;
    assert.deepEqual(
      rr.map((x) => x.score),
      [80, 84],
    );
    await req(role, "pdf/" + rr[0].id);
  }
  await wait(5500);
  for (let role of ["parent", "student"])
    assert.equal(
      preview().filter(
        (t) => t.startsWith(email(role)) && t.includes("Report card"),
      ).length,
      2,
    );
  let teacher = (await req("teacher")).user.id;
  let assignment = {
    type: "Homework",
    title: "Worksheet",
    audience: "all",
    start: Date.now() + dayOffset(4),
    repeat: "Weekly",
    count: 2,
    minutes: 25,
    assess: "",
    file: Buffer.from("%PDF-1.4").toString("base64"),
  };
  function dayOffset(n) {
    return 86400000 * n;
  }
  await req("teacher", "event", assignment);
  let rows = (await req("student")).events.filter((x) => x.type === "Homework");
  assert.equal(rows.length, 2);
  await req("student", "finish", { id: rows[0].id });
  await assert.rejects(req("student", "finish", { id: rows[0].id }));
  let orig = rows[1],
    shift = { id: orig.id, start: orig.start + dayOffset(1) };
  await req("parent", "move", shift);
  assert.equal(
    (await req("student")).events.find((e) => e.id === orig.id).start,
    orig.start,
  );
  await assert.rejects(req("parent", "agree", shift));
  await req("teacher", "agree", shift);
  assert.equal(
    (await req("student")).events.find((e) => e.id === orig.id).start,
    shift.start,
  );
  const link = (await req("parent")).links.find((l) => l.staff === teacher);
  await req("parent", "remove", { id: link.id });
  assert.equal((await req("teacher")).reports.length, 0);
  await assert.rejects(req("teacher", "event", assignment));
  console.log(
    "Recurrence, homework, two-party rescheduling and disconnect passed.",
  );
  console.log(
    "Both staff prompts, both family copies, PDF and duplicate checks passed.",
  );
});
