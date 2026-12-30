/**
 * Smoke test for lib/rmp.js against the real RateMyProfessors API.
 * No mocks: this hits the live network endpoint on purpose, since the
 * whole point is to verify our query shapes still match what RMP serves.
 * Run with: node tests/rmp.smoke.mjs
 */
import assert from "node:assert/strict";
import { findSchool, findProfessor, getProfessorRating, YORKU_SCHOOL_IDS } from "../lib/rmp.js";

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

await check('findSchool("York University Keele") resolves the Keele campus record we primarily search', async () => {
    // Note: plain "York University" doesn't reliably surface the Keele
    // campus record in RMP's fuzzy school search (confirmed by hand) -
    // the more specific query is needed to find it.
    const schools = await findSchool("York University Keele");
    assert.ok(Array.isArray(schools) && schools.length > 0, "expected at least one result");
    const keele = schools.find((s) => s.id === YORKU_SCHOOL_IDS[0]);
    assert.ok(keele, `expected primary YORKU_SCHOOL_IDS[0] (${YORKU_SCHOOL_IDS[0]}) to be among the results`);
    assert.match(keele.name, /Keele/);
    assert.equal(keele.city, "Toronto");
});

await check("findProfessor returns shaped results for a known YorkU professor", async () => {
    const results = await findProfessor("Iain Moyles");
    assert.ok(Array.isArray(results) && results.length > 0, "expected at least one match");
    const match = results[0];
    for (const field of ["legacyId", "firstName", "lastName", "avgRating", "numRatings"]) {
        assert.ok(field in match, `expected field "${field}" on professor result`);
    }
});

await check("getProfessorRating finds an exact match for a known YorkU professor", async () => {
    const { match, suggestions } = await getProfessorRating("Iain Moyles");
    assert.ok(match, "expected a non-null exact match for a professor known to exist");
    assert.equal(match.lastName, "Moyles");
    assert.ok(typeof match.avgRating === "number");
    assert.deepEqual(suggestions, []);
});

await check(
    "getProfessorRating does not confuse same-last-name professors (regression: 'Jackie Wang' used to return 'Hui Wang')",
    async () => {
        const { match } = await getProfessorRating("Jackie Wang");
        assert.ok(match, 'expected an exact match for "Jackie Wang"');
        assert.equal(match.firstName, "Jackie");
        assert.equal(match.lastName, "Wang");
        assert.notEqual(match.firstName, "Hui");
        assert.notEqual(match.firstName, "Ping");
        assert.notEqual(match.firstName, "Gordon");
    }
);

await check("getProfessorRating returns no match (and no false guess) for a nonsense name", async () => {
    const { match, suggestions } = await getProfessorRating("Zzzqxv Nonexistentperson123");
    assert.equal(match, null);
    assert.deepEqual(suggestions, []);
});

console.log(`\n${failures === 0 ? "All RMP smoke tests passed." : `${failures} test(s) FAILED.`}`);
process.exit(failures === 0 ? 0 : 1);
