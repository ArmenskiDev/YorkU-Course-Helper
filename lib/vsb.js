/**
 * Visual Schedule Builder (VSB) automation.
 *
 * VSB (https://schedulebuilder.yorku.ca) sits entirely behind Passport
 * York SSO - there is no anonymous access, so this module can only
 * drive a browser up to and past the login step. It cannot log in on
 * your behalf (and shouldn't: that would mean storing your YorkU
 * password somewhere).
 *
 * The term-selection / course-search / availability-scraping pieces
 * below are intentionally stubbed out: the real page structure is
 * unknown until someone logs in and captures it. Run `npm run
 * inspect:vsb` to do that, then replace these stubs with real
 * selectors based on the captured output.
 */

export const VSB_URL = "https://schedulebuilder.yorku.ca";
const LOGIN_HOST = "passportyork.yorku.ca";

function hostnameOf(url) {
    try {
        return new URL(url).hostname;
    } catch {
        return "";
    }
}

/**
 * Navigates to VSB and polls until the page has moved off the Passport
 * York login host, i.e. until a human has finished logging in (and any
 * 2FA step) in the visible browser window. Resolves with the URL/title
 * we land on.
 */
export async function openVsbAndWaitForLogin(page, { pollIntervalMs = 2000, onWaiting } = {}) {
    await page.goto(VSB_URL, { waitUntil: "domcontentloaded" });

    while (hostnameOf(page.url()) === LOGIN_HOST) {
        onWaiting?.(page.url());
        await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
    }

    return { url: page.url(), title: await page.title() };
}

function notImplemented(feature) {
    throw new Error(
        `${feature} isn't implemented yet - the real VSB page structure is unknown.\n` +
            "Run `npm run inspect:vsb`, log in, capture a snapshot at the relevant screen, " +
            "and use that to fill in the real selectors in lib/vsb.js."
    );
}

/** @param {import('puppeteer').Page} page */
export async function listAvailableTerms(page) {
    notImplemented("listAvailableTerms()");
}

/** @param {import('puppeteer').Page} page */
export async function searchCourse(page, subjectCode, courseNumber) {
    notImplemented("searchCourse()");
}

/** @param {import('puppeteer').Page} page */
export async function getCourseAvailability(page, subjectCode, courseNumber) {
    notImplemented("getCourseAvailability()");
}
