import puppeteer from "puppeteer";
import { createInterface } from "node:readline/promises";
import { openVsbAndWaitForLogin } from "./lib/vsb.js";
import { getProfessorRating } from "./lib/rmp.js";

function formatRating(rating) {
    const takeAgain =
        typeof rating.wouldTakeAgainPercent === "number" && rating.wouldTakeAgainPercent >= 0
            ? `${rating.wouldTakeAgainPercent.toFixed(1)}%`
            : "N/A";

    return (
        `\n${rating.firstName} ${rating.lastName} - ${rating.department}\n` +
        `  Average rating:     ${rating.avgRating}/5 (${rating.numRatings} rating${rating.numRatings === 1 ? "" : "s"})\n` +
        `  Average difficulty: ${rating.avgDifficulty}/5\n` +
        `  Would take again:   ${takeAgain}`
    );
}

async function main() {
    console.log("YorkU Course Helper\n");

    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ["--start-maximized"],
    });
    const page = await browser.newPage();

    console.log("Opening the Visual Schedule Builder...");
    console.log("Please log in with your Passport York credentials in the browser window.");

    const { url, title } = await openVsbAndWaitForLogin(page, {
        onWaiting: () => process.stdout.write("."),
    });

    console.log(`\n\nLogin detected! Now at: "${title}" (${url})`);
    console.log(
        "\nNote: automatic course-availability scraping isn't wired up yet - see the TODOs in lib/vsb.js.\n" +
            "Run `npm run inspect:vsb` to help capture the real page structure so that can be built next.\n"
    );

    const rl = createInterface({ input: process.stdin, output: process.stdout });

    const name = await rl.question(
        "Enter a professor's name to look up their RateMyProfessors rating (or press Enter to skip): "
    );
    if (name.trim()) {
        console.log(`Looking up "${name.trim()}" on RateMyProfessors...`);
        try {
            const rating = await getProfessorRating(name.trim());
            console.log(rating ? formatRating(rating) : "No RateMyProfessors results found for that name.");
        } catch (err) {
            console.error("RateMyProfessors lookup failed:", err.message);
        }
    }

    await rl.question("\nPress Enter to close the browser and exit.");
    rl.close();
    await browser.close();
}

main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
