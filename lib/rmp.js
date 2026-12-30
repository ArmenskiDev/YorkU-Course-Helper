/**
 * RateMyProfessors lookups via their public GraphQL API.
 *
 * No login is required for this endpoint - it's the same API the
 * ratemyprofessors.com site itself calls from the browser. The
 * "test:test" basic-auth token below is not a secret; it's the fixed
 * public token every anonymous client (including the site itself) uses.
 */

const RMP_GRAPHQL_URL = "https://www.ratemyprofessors.com/graphql";
const PUBLIC_AUTH_TOKEN = Buffer.from("test:test").toString("base64");

// York University's RMP school id - resolved once via findSchool() and
// hardcoded here so normal runs skip an extra network round trip.
export const YORKU_SCHOOL_ID = "U2Nob29sLTEyMjQ=";

async function rmpRequest(query, variables) {
    const res = await fetch(RMP_GRAPHQL_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${PUBLIC_AUTH_TOKEN}`,
        },
        body: JSON.stringify({ query, variables }),
    });

    if (!res.ok) {
        throw new Error(`RateMyProfessors request failed: HTTP ${res.status}`);
    }

    const json = await res.json();
    if (json.errors) {
        throw new Error(`RateMyProfessors GraphQL error: ${JSON.stringify(json.errors)}`);
    }
    return json.data;
}

/**
 * Look up a school's RMP id by name. Useful if YORKU_SCHOOL_ID above
 * ever goes stale, or to support other schools later.
 */
export async function findSchool(name) {
    const data = await rmpRequest(
        `query NewSearchSchoolsQuery($query: SchoolSearchQuery!) {
            newSearch { schools(query: $query) { edges { node { id name city state } } } }
        }`,
        { query: { text: name } }
    );
    return data.newSearch.schools.edges.map((e) => e.node);
}

/**
 * Search for a professor by name within a given school.
 * Returns an array of candidate matches (there can be more than one
 * professor with a similar name), each with aggregate rating stats.
 */
export async function findProfessor(name, schoolId = YORKU_SCHOOL_ID) {
    const data = await rmpRequest(
        `query TeacherSearchQuery($query: TeacherSearchQuery!) {
            newSearch {
                teachers(query: $query) {
                    edges {
                        node {
                            id
                            legacyId
                            firstName
                            lastName
                            department
                            avgRating
                            avgDifficulty
                            numRatings
                            wouldTakeAgainPercent
                        }
                    }
                }
            }
        }`,
        { query: { text: name, schoolID: schoolId } }
    );
    return data.newSearch.teachers.edges.map((e) => e.node);
}

/**
 * Convenience helper: find the single best-matching professor for a
 * given "First Last" name, or null if nobody comes back from RMP.
 * When RMP returns several candidates, prefers the one with the most
 * submitted ratings (more ratings == more likely to be the right person
 * and a more reliable average).
 */
export async function getProfessorRating(name, schoolId = YORKU_SCHOOL_ID) {
    const candidates = await findProfessor(name, schoolId);
    if (candidates.length === 0) return null;

    candidates.sort((a, b) => b.numRatings - a.numRatings);
    return candidates[0];
}
