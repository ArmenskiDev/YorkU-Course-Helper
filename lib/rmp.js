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

/**
 * RateMyProfessors splits York University into several separate school
 * records (one per campus), and which one a given professor's reviews
 * are filed under isn't predictable - e.g. a search scoped only to the
 * generic "York University" record missed a professor with 21 reviews
 * because they were filed under "York University - Keele Campus"
 * instead. So we search across all of them and merge the results.
 * Resolved once via findSchool() and hardcoded here to skip the extra
 * network round trip on every run.
 */
export const YORKU_SCHOOL_IDS = [
    "U2Nob29sLTE0OTU=", // York University - Keele Campus (main campus; most reviews live here)
    "U2Nob29sLTEyMTI1", // York University - Glendon Campus
    "U2Nob29sLTE5Mzcy", // York University Markham Campus
    "U2Nob29sLTEyMjQ=", // York University (generic/legacy record)
];

// Kept for backwards compatibility with anything expecting a single id.
export const YORKU_SCHOOL_ID = YORKU_SCHOOL_IDS[0];

function normalizeName(name) {
    return name.trim().replace(/\s+/g, " ").toLowerCase();
}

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
 * Look up a school's RMP id by name. Useful if the hardcoded
 * YORKU_SCHOOL_IDS above ever go stale, or to support other schools.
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

async function findProfessorAtSchool(name, schoolId) {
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
 * Search for a professor by name across one or more schools (defaults
 * to every known York University campus record - see YORKU_SCHOOL_IDS).
 * Returns deduplicated candidate matches; RMP's search is a fuzzy
 * token match, so this can include people who merely share a first or
 * last name with the query, not just the person you meant.
 */
export async function findProfessor(name, schoolIds = YORKU_SCHOOL_IDS) {
    const ids = Array.isArray(schoolIds) ? schoolIds : [schoolIds];
    const results = await Promise.all(ids.map((id) => findProfessorAtSchool(name, id)));

    const byId = new Map();
    for (const candidate of results.flat()) {
        byId.set(candidate.id, candidate);
    }
    return [...byId.values()];
}

/**
 * Find the single confident match for a "First Last" professor name.
 *
 * RMP's search matches loosely on individual name tokens, so searching
 * "Jackie Wang" can also return "Hui Wang" or "Ping Wang" - picking
 * whoever simply has the most ratings among those would silently
 * attribute a real professor's reputation to a completely different
 * person. So this only auto-picks a candidate whose full name matches
 * the query exactly (case/whitespace-insensitive); if several same-named
 * people match exactly, the one with more ratings is preferred as the
 * likelier/more-established record.
 *
 * When nothing matches exactly, returns the closest candidates instead
 * of guessing, so the caller can show "did you mean?" rather than
 * silently reporting the wrong person's rating.
 *
 * @returns {Promise<{ match: object|null, suggestions: object[] }>}
 */
export async function getProfessorRating(name, schoolIds = YORKU_SCHOOL_IDS) {
    const candidates = await findProfessor(name, schoolIds);
    if (candidates.length === 0) {
        return { match: null, suggestions: [] };
    }

    const target = normalizeName(name);
    const exactMatches = candidates.filter(
        (c) => normalizeName(`${c.firstName} ${c.lastName}`) === target
    );

    if (exactMatches.length > 0) {
        exactMatches.sort((a, b) => b.numRatings - a.numRatings);
        return { match: exactMatches[0], suggestions: [] };
    }

    const suggestions = [...candidates].sort((a, b) => b.numRatings - a.numRatings).slice(0, 5);
    return { match: null, suggestions };
}
