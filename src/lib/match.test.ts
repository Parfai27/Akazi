import assert from "node:assert/strict";
import test from "node:test";
import { cleanPrefs, kindsFromStudies, type AlertPrefs } from "./alert-prefs";
import { matchScore } from "./match";

const role = (title: string, where: "kigali" | "remote" = "kigali") => ({
  title,
  place: where,
  workMode: where === "remote" ? "remote" : "onsite",
  postedAt: null,
});
const person = (studies: string, prefs?: Partial<AlertPrefs>, cvText = "") => ({
  studies,
  cvText,
  prefs: prefs ? JSON.stringify(cleanPrefs({ places: ["rwanda", "remote"], ...prefs })) : "",
});
const fits = (title: string, who: ReturnType<typeof person>, where?: "kigali" | "remote") => matchScore(role(title, where), who) > 0;

test("sends a civil engineer civil and water work, not software, mechanical or office roles", () => {
  const civil = person("Civil Engineering", undefined, "Civil engineer. References: Technical Director, Projects Manager. Microsoft Office.");
  for (const title of ["Civil Engineer", "Site Engineer", "Head of Water Production", "Construction Supervisor", "Engineer"]) assert.ok(fits(title, civil), title);
  for (const title of ["Software Engineer", "Mechanical Engineer", "Head of Planning & M&E", "HR Officer", "Senior Product Marketing Manager"]) {
    assert.ok(!fits(title, civil), title);
  }
  assert.ok(!fits("Multigres Engineer", civil, "remote"), "an unnamed remote engineering role is usually software");
});

test("sends a software graduate software work only", () => {
  const software = person("Software Engineering", undefined, "Developer. References: Senior Manager, Director of operations. Customer service.");
  assert.ok(fits("Junior Backend Developer", software));
  for (const title of ["Accounts Receivables Junior Accountant", "HR Officer", "Mechanical Engineer", "Senior Marketing Manager"]) assert.ok(!fits(title, software), title);
});

test("follows the place, level and kinds a person picks", () => {
  const picky = person("Accounting", { places: ["rwanda"], experience: "new" });
  assert.ok(fits("Junior Accountant", picky));
  assert.ok(!fits("Junior Accountant", picky, "remote"));
  assert.ok(!fits("Finance Director", picky));
  const picked = person("Accounting", { kinds: ["marketing"] });
  assert.ok(fits("Communications Officer", picked));
  assert.ok(!fits("Accountant", picked));
});

test("keeps professions within health apart", () => {
  const nurse = person("Nursing");
  assert.ok(fits("Registered Nurse", nurse));
  assert.ok(!fits("Pharmacist", nurse));
  assert.ok(!fits("Dentist", nurse));
});

test("puts the person's own profession first and leaves out look-alike roles seen on the live site", () => {
  const civil = person("Civil Engineering");
  for (const title of ["Maintenance Control Center Duty Manager", "Battery & Diagnostics Technicians", "EV Technicians"]) {
    assert.ok(!fits(title, civil), title);
    assert.ok(fits(title, person("Electrical Engineering")), title);
  }
  assert.ok(matchScore(role("Head of Water Production"), civil) > matchScore(role("Senior Engineer"), civil));
  const nurse = person("Nursing");
  assert.ok(!fits("Poultry Health Field Support Consultant", nurse));
  assert.ok(matchScore(role("Therapeutic Efficacy Study Nurse Coordinator"), nurse) > matchScore(role("Health Collaborative Manager"), nurse));
});

test("matches studies no rule knows only by name, and never on nothing", () => {
  assert.deepEqual(kindsFromStudies("Theology"), []);
  assert.ok(fits("Theology Instructor", person("Theology")));
  assert.ok(!fits("Accountant", person("Theology")));
  assert.ok(!fits("Accountant", person("")));
});

test("reads kinds from studies, from a job page link and from unusable input", () => {
  assert.deepEqual(kindsFromStudies("Computer Science"), ["tech"]);
  assert.deepEqual(kindsFromStudies("Engineering and construction"), ["engineering"]);
  assert.equal(cleanPrefs({ kinds: ["nonsense", "legal"], frequency: "hourly", places: [] }).kinds[0], "legal");
  assert.deepEqual(cleanPrefs(null).places, ["rwanda", "remote"]);
});
