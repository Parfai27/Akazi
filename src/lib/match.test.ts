import assert from "node:assert/strict";
import test from "node:test";
import { cleanPrefs, type AlertPrefs } from "./alert-prefs";
import { roleKeys } from "./duplicates";
import { matcherFor } from "./match";
import { requirementsIn, studiedBy, studiedLabels } from "./study-fields";

type Where = "kigali" | "remote";
const role = (title: string, advert = "", where: Where = "kigali") => ({
  title,
  place: where,
  workMode: where === "remote" ? "remote" : "onsite",
  requirements: requirementsIn(advert),
});
const person = (studies: string, prefs?: Partial<AlertPrefs>, cvText = "") => ({
  studies,
  cvText,
  prefs: prefs ? JSON.stringify(cleanPrefs({ places: ["rwanda", "remote"], ...prefs })) : "",
});
const fits = (who: ReturnType<typeof person>, title: string, advert = "", where?: Where) => Boolean(matcherFor(who)(role(title, advert, where)));

test("sends a role only when its title or its requirements name the studies", () => {
  const civil = person("Civil Engineering");
  assert.ok(fits(civil, "Civil Engineer"));
  assert.ok(fits(civil, "Head of Water Production", "Key duties\nBachelor's degree in water engineering, Civil Engineering, or a related field;"));
  assert.ok(!fits(civil, "Manager, Water Treatment Plant", "Bachelor's Degree in Water Engineering, Chemical Engineering, or a related field"));
  for (const title of ["Senior Engineer", "Software Engineer", "Maintenance Control Center Duty Manager", "Civil Society Officer", "Head of Planning"]) {
    assert.ok(!fits(civil, title), title);
  }
  assert.ok(!fits(civil, "Field Officer", "You will work with our civil engineering team every day."), "a passing mention is not a requirement");
});

test("says what the advert asks for", () => {
  const match = matcherFor(person("Accounting"))(role("Loan Officer", "Hold at least a Bachelor's Degree (A0) in Finance, Accounting or Economics."));
  assert.equal(match?.asksFor, "Accounting");
  assert.equal(matcherFor(person("Software Engineering"))(role("Analyst", "Degree in computer science"))?.asksFor, "Computer science");
});

test("is not fooled by words that only look like a degree", () => {
  assert.ok(!fits(person("Law"), "Software Engineer", "Build LLM-powered features into everyday workflows"));
  assert.ok(fits(person("Law"), "Compliance Associate", "LLB required;"));
  assert.ok(!fits(person("Architecture"), "Engineering Manager", "A degree and a feel for sound software architecture"));
  assert.ok(!fits(person("Finance"), "Assistant", "10 years of experience, particularly in the fields of design, financial management and procurement"));
  assert.ok(!fits(person("Procurement"), "IT Associate", "Support equipment procurement, licence renewals and inventory planning."));
  assert.ok(!fits(person("Business Administration"), "Admissions Manager", "Represent the university at postgraduate and MBA fairs"));
  assert.ok(!fits(person("Education"), "Grants Manager", "Degree in a relevant field, or equivalent combination of education and practical experience."));
});

test("reads a list of degrees under a heading line, and ignores an employer's own courses", () => {
  assert.ok(fits(person("Nursing"), "Research Assistant", "Bachelor's degree in one of:\nNursing, Midwifery"));
  assert.ok(!fits(person("Software Engineering"), "Registrar", "We offer a bachelor's degree in Software Engineering."));
});

test("keeps close-sounding fields apart", () => {
  assert.ok(!fits(person("Nursing"), "Pharmacist", "Bachelor's degree in Pharmacy"));
  assert.ok(!fits(person("Nursing"), "Poultry Health Field Support Consultant"));
  assert.ok(!fits(person("Business Administration"), "Storekeeper", "Diploma in Stores Management"));
  assert.ok(!fits(person("Architecture"), "Cloud Architect"));
  assert.ok(!fits(person("Accounting"), "IT Auditor"));
  assert.ok(fits(person("Accounting"), "Internal Auditor"));
  assert.ok(!fits(person("Education"), "Clerk", "Education: High school diploma or G.E.D."));
  assert.ok(!fits(person("Education"), "Fleet Officer", "Copies of education and training certificates, diplomas and degrees."));
  assert.ok(!fits(person("Education"), "Analyst", "Bachelor's degree or equivalent education"));
  assert.ok(fits(person("Education"), "Facilitator", "A bachelor's degree in Social Sciences, Education, or a related field"));
});

test("treats one field under different names as the same field", () => {
  assert.ok(fits(person("Software Engineering"), "Analyst", "Bachelor's degree in Computer Science or IT"));
  assert.ok(fits(person("IT"), "ICT Officer"));
});

test("reads studies from a CV only beside a degree", () => {
  const cv = "John Example. Managed marketing and law projects. Education: Bachelor of Science in Civil Engineering, University of Rwanda, 2024.";
  assert.deepEqual(studiedLabels(studiedBy({ studies: "", cvText: cv })), ["Civil Engineering"]);
  assert.ok(!fits(person("", undefined, cv), "Marketing Manager"));
});

test("matches a course the list does not know only by its exact words", () => {
  assert.ok(fits(person("Theology"), "Chaplain", "Degree in Theology"));
  assert.ok(!fits(person("Theology"), "Accountant"));
  assert.ok(!fits(person(""), "Accountant"));
});

test("follows the place and level a person picks", () => {
  const picky = person("Accounting", { places: ["rwanda"], experience: "new" });
  assert.ok(fits(picky, "Junior Accountant"));
  assert.ok(!fits(picky, "Junior Accountant", "", "remote"));
  assert.ok(!fits(picky, "Director of Accounting", "Degree in Accounting"));
});

test("names one opening the same way whatever source it comes from", () => {
  const first = roleKeys({ title: "Head of Non Revenue Water", company: "Water and Sanitation Corporations Group Ltd (Wasac)" });
  const again = roleKeys({ title: "Head of Non-Revenue Water.", company: "WASAC" });
  assert.ok(first.some((key) => again.includes(key)));
  const short = roleKeys({ title: "Head of Non Revenue Water (NRW)", company: "WASAC" });
  assert.ok(first.some((key) => short.includes(key)), "the initials in brackets add nothing");
  assert.ok(!roleKeys({ title: "Officer (IT)", company: "A" }).some((key) => roleKeys({ title: "Officer (HR)", company: "A" }).includes(key)));
});
