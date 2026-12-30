import { createInterface } from "node:readline/promises";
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
        `  Would take again:   ${takeAgain}\n`
    );
}

function formatSuggestions(suggestions) {
    const lines = suggestions.map(
        (s) => `  - ${s.firstName} ${s.lastName} (${s.department}) - ${s.avgRating}/5, ${s.numRatings} rating(s)`
    );
    return (
        "No exact name match. RMP's search is fuzzy, so it also turned up people who just share a name fragment " +
        "- not auto-picking one of these to avoid showing you the wrong professor's rating:\n" +
        lines.join("\n") +
        "\nIf one of these is who you meant, search their full name exactly as shown above.\n"
    );
}

function printSummary(results) {
    if (results.length < 2) return;
    console.log("\n=== Summary (sorted by rating, highest first) ===");
    [...results]
        .sort((a, b) => b.avgRating - a.avgRating)
        .forEach((r) => {
            console.log(`${r.firstName} ${r.lastName} (${r.department}): ${r.avgRating}/5 - ${r.numRatings} rating(s)`);
        });
}

async function main() {
    console.log("YorkU Course Helper");
    console.log("Look up RateMyProfessors ratings for as many professors as you want, one at a time.\n");

    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const results = [];
    let closed = false;
    rl.on("close", () => {
        closed = true;
    });

    try {
        while (!closed) {
            const prompt = results.length
                ? 'Enter another professor\'s name (or press Enter to finish): '
                : "Enter a professor's name (or press Enter to skip): ";
            const name = (await rl.question(prompt)).trim();
            if (closed || !name) break;

            console.log(`Looking up "${name}" on RateMyProfessors...`);
            try {
                const { match, suggestions } = await getProfessorRating(name);
                if (match) {
                    console.log(formatRating(match));
                    results.push(match);
                } else if (suggestions.length > 0) {
                    console.log(formatSuggestions(suggestions));
                } else {
                    console.log("No RateMyProfessors results found for that name.\n");
                }
            } catch (err) {
                console.error(`RateMyProfessors lookup failed: ${err.message}\n`);
            }
        }
    } finally {
        rl.close();
    }

    printSummary(results);

    console.log(
        "\nNote: showing which courses a professor is teaching this semester needs VSB course-search scraping, " +
            "which isn't wired up yet (it requires a real YorkU login to even see that page). " +
            "See README.md / lib/vsb.js for how to help finish that."
    );
}

main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
