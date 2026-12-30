/**
 * Smoke test for lib/rmp.js against the real RateMyProfessors API.
 * No mocks: this hits the live network endpoint on purpose, since the
 * whole point is to verify our query shapes still match what RMP serves.
 * Run with: node tests/rmp.smoke.mjs
 */
import assert from "node:assert/strict";
import { findSchool, findProfessor, getProfessorRating, YORKU_SCHOOL_ID } from "../lib/rmp.js";

let failures = 0;

async function check(label, fn) {
    try {
        await fn();
        console.log(`PASS - ${label}`);
    } catch (err) {
        failures++;
        console.error(`FAIL - ${label}`);
        console.error(`       ${err.message}`);
    }
}

await check("findSchool('York University') includes the real York University, Toronto", async () => {
    const schools = await findSchool("York University");
    assert.ok(Array.isArray(schools) && schools.length > 0, "expected at least one result");
    const toronto = schools.find((s) => s.id === YORKU_SCHOOL_ID);
    assert.ok(toronto, `expected hardcoded YORKU_SCHOOL_ID (${YORKU_SCHOOL_ID}) to be among the results`);
    assert.equal(toronto.name, "York University");
});

await check("findProfessor returns shaped results for a known YorkU professor", async () => {
    const results = await findProfessor("Iain Moyles");
    assert.ok(Array.isArray(results) && results.length > 0, "expected at least one match");
    const match = results[0];
    for (const field of ["legacyId", "firstName", "lastName", "avgRating", "numRatings"]) {
        assert.ok(field in match, `expected field "${field}" on professor result`);
    }
});

await check("getProfessorRating picks the most-rated candidate", async () => {
    const result = await getProfessorRating("Iain Moyles");
    assert.ok(result, "expected a non-null result for a professor known to exist");
    assert.equal(result.lastName, "Moyles");
    assert.ok(typeof result.avgRating === "number");
});

await check("getProfessorRating returns null for a nonsense name", async () => {
    const result = await getProfessorRating("Zzzqxv Nonexistentperson123");
    assert.equal(result, null);
});

console.log(`\n${failures === 0 ? "All RMP smoke tests passed." : `${failures} test(s) FAILED.`}`);
process.exit(failures === 0 ? 0 : 1);
