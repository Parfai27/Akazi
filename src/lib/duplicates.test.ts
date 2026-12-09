import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  distinctOpenings,
  duplicateOf,
  employerKeys,
  sameOpening,
  titleKey,
  type DuplicateCandidate,
} from "./duplicates";

let next = 0;
function posting(sourceId: string, company: string, title: string, extra: Partial<DuplicateCandidate> = {}) {
  next += 1;
  return {
    publicId: `${sourceId}-${next}`,
    sourceId,
    company,
    title,
    deadlineAt: null,
    postedAt: null,
    firstSeenAt: "2026-12-01T00:00:00.000Z",
    ...extra,
  } satisfies DuplicateCandidate;
}

const WASAC_FULL = "Water and Sanitation Corporations Group Ltd (Wasac)";

describe("titleKey", () => {
  it("sets aside case, punctuation and plurals", () => {
    assert.equal(titleKey("Branch Managers"), titleKey("Branch Manager"));
    assert.equal(titleKey("Executive Advisor to the CEO."), titleKey("executive advisor to the ceo"));
    assert.equal(titleKey("Senior Data Analyst, Finance"), titleKey("Senior Data Analyst – Finance"));
    assert.equal(titleKey("Field Officers (Vacancies)"), titleKey("field officer vacancy"));
  });

  it("keeps different roles apart", () => {
    assert.notEqual(titleKey("Branch Manager"), titleKey("Assistant Branch Manager"));
    assert.notEqual(titleKey("Business Analyst"), titleKey("Business Analysts Lead"));
    assert.equal(titleKey("Business Analyst"), "business analyst");
  });
});

describe("employerKeys", () => {
  it("knows WASAC by its full name and its bracketed short name", () => {
    const keys = employerKeys(WASAC_FULL);
    assert.ok(keys.has("wasac"));
    assert.ok(keys.has("water and sanitation corporation"));
    assert.ok(employerKeys("WASAC").has("wasac"));
  });

  it("drops legal suffixes and reads initials of long names", () => {
    assert.ok(employerKeys("MTN Rwanda Ltd").has("mtn"));
    assert.ok(employerKeys("Rwanda Social Security Board").has("rssb"));
    assert.ok(employerKeys("African Leadership University").has("alu"));
  });
});

describe("sameOpening", () => {
  const rightSeat = posting("right-seat", "WASAC", "Executive Advisor to the CEO");

  it("matches a recruiter's own posting with LinkedIn's 'Client - Title' copy", () => {
    const linkedin = posting("linkedin", "Right Seat", "WASAC - Executive Advisor to the CEO");
    assert.ok(sameOpening(rightSeat, linkedin));
  });

  it("matches WASAC under its full name on kigalistore, with a plural title", () => {
    const direct = posting("right-seat", "WASAC", "Branch Manager");
    const kigalistore = posting("kigalistore", WASAC_FULL, "Branch Managers");
    assert.ok(sameOpening(direct, kigalistore));
  });

  it("matches the other live WASAC repeats seen on 9 December 2026", () => {
    const legal = posting("right-seat", "WASAC", "Head, Legal, Risk & Compliance");
    const legalLinkedIn = posting("linkedin", "Right Seat", "WASAC - Head, Legal, Risk & Compliance");
    assert.ok(sameOpening(legal, legalLinkedIn));
    const hr = posting("right-seat", "WASAC", "HR Business Partners");
    const hrStore = posting("kigalistore", WASAC_FULL, "HR Business Partners");
    assert.ok(sameOpening(hr, hrStore));
  });

  it("does not match different titles at the same employer", () => {
    const kigalistore = posting("kigalistore", WASAC_FULL, "Branch Managers");
    assert.equal(sameOpening(rightSeat, kigalistore), false);
  });

  it("does not match the same title at different employers", () => {
    const other = posting("kigalistore", "Bank of Kigali", "Executive Advisor to the CEO");
    assert.equal(sameOpening(rightSeat, other), false);
    const recruiterOnly = posting("linkedin", "Right Seat", "Executive Advisor to the CEO");
    assert.equal(sameOpening(rightSeat, recruiterOnly), false);
  });

  it("never merges two postings from one source", () => {
    const again = posting("right-seat", "WASAC", "Executive Advisor to the CEO");
    assert.equal(sameOpening(rightSeat, again), false);
  });
});

describe("duplicateOf", () => {
  it("shows each WASAC role once, from the most direct source", () => {
    const advisor = posting("right-seat", "WASAC", "Executive Advisor to the CEO");
    const advisorLinkedIn = posting("linkedin", "Right Seat", "WASAC - Executive Advisor to the CEO");
    const branch = posting("right-seat", "WASAC", "Branch Manager");
    const branchStore = posting("kigalistore", WASAC_FULL, "Branch Managers");
    const branchLinkedIn = posting("linkedin", "Right Seat", "WASAC - Branch Manager");
    const unrelated = posting("kigalistore", "Bank of Kigali", "Branch Manager");
    // Aggregator copies first, to show the order they arrive in does not decide which is kept.
    const all = [advisorLinkedIn, branchLinkedIn, branchStore, unrelated, advisor, branch];

    const hidden = duplicateOf(all);
    assert.equal(hidden.get(advisorLinkedIn.publicId), advisor.publicId);
    assert.equal(hidden.get(branchStore.publicId), branch.publicId);
    assert.equal(hidden.get(branchLinkedIn.publicId), branch.publicId);
    assert.equal(hidden.size, 3);

    assert.deepEqual(
      distinctOpenings(all).map((job) => job.publicId),
      [unrelated.publicId, advisor.publicId, branch.publicId],
    );
  });

  it("prefers kigalistore's copy over LinkedIn's when no direct source has the role", () => {
    const linkedin = posting("linkedin", "Right Seat", "WASAC - Branch Manager");
    const store = posting("kigalistore", WASAC_FULL, "Branch Managers");
    assert.equal(duplicateOf([linkedin, store]).get(linkedin.publicId), store.publicId);
  });

  it("keeps several openings with one title at one source, such as one role in many cities", () => {
    const a = posting("canonical", "Canonical", "Software Engineer");
    const b = posting("canonical", "Canonical", "Software Engineer");
    const c = posting("linkedin", "Canonical", "Software Engineer");
    const hidden = duplicateOf([a, b, c]);
    assert.equal(hidden.size, 1);
    assert.ok(hidden.has(c.publicId));
  });
});
