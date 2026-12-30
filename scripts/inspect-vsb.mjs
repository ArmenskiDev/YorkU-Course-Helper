/**
 * One-off DOM inspector for YorkU's Visual Schedule Builder (VSB).
 *
 * VSB sits behind Passport York SSO, so this tool cannot log in or
 * scrape on its own - only YOU can get past that login screen. This
 * script just opens a real, visible browser and lets you drive it
 * manually (log in, click around to where you'd pick a term/course),
 * and on demand it snapshots the page's structure (form fields,
 * selects, buttons, ids, relevant class names) to a local file.
 *
 * Share the resulting .vsb-inspector-output/ files back so the real
 * scraping selectors in lib/vsb.js can be written against the actual
 * page instead of guesses.
 *
 * IMPORTANT - PRIVACY: before sharing any snapshot file, skim it.
 * Password fields are redacted automatically, but if your name/email
 * appears anywhere in the page UI it will be captured as visible text.
 * Feel free to hand-redact anything you don't want to share.
 *
 * Usage: npm run inspect:vsb
 */
import puppeteer from "puppeteer";
import { createInterface } from "node:readline/promises";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUTPUT_DIR = ".vsb-inspector-output";
const START_URL = "https://schedulebuilder.yorku.ca";

// Runs inside the page/frame - keep this self-contained (no outer references).
function extractPageSummary() {
    const KEYWORDS = /term|session|course|code|seat|section|available|schedule|radio|subject|catalog/i;

    const textOf = (el) => (el.textContent || "").trim().slice(0, 80);

    const forms = [...document.forms].map((f) => ({
        id: f.id,
        name: f.name,
        action: f.action,
        method: f.method,
    }));

    const selects = [...document.querySelectorAll("select")].map((s) => ({
        id: s.id,
        name: s.name,
        className: s.className,
        options: [...s.options].map((o) => ({
            value: o.value,
            text: o.textContent.trim(),
            selected: o.selected,
        })),
    }));

    const inputs = [...document.querySelectorAll("input")].map((i) => ({
        id: i.id,
        name: i.name,
        type: i.type,
        className: i.className,
        placeholder: i.placeholder,
        value: i.type === "password" ? "[redacted]" : i.value,
    }));

    const buttons = [...document.querySelectorAll("button, input[type=button], input[type=submit]")].map((b) => ({
        id: b.id,
        className: b.className,
        text: textOf(b) || b.value || "",
    }));

    const idElements = [...document.querySelectorAll("[id]")]
        .slice(0, 300)
        .map((e) => ({ tag: e.tagName.toLowerCase(), id: e.id }));

    const keywordMatches = [...document.querySelectorAll("*")]
        .filter((e) => (e.id && KEYWORDS.test(e.id)) || (typeof e.className === "string" && KEYWORDS.test(e.className)))
        .slice(0, 200)
        .map((e) => ({
            tag: e.tagName.toLowerCase(),
            id: e.id,
            className: typeof e.className === "string" ? e.className : "",
            text: textOf(e),
        }));

    const iframes = [...document.querySelectorAll("iframe")].map((f) => ({
        id: f.id,
        src: f.src,
        className: f.className,
    }));

    return {
        url: location.href,
        title: document.title,
        forms,
        selects,
        inputs,
        buttons,
        idElements,
        keywordMatches,
        iframes,
    };
}

async function snapshot(page, label, index) {
    const safeLabel = label.replace(/[^a-z0-9_-]+/gi, "_").slice(0, 40) || "snapshot";
    const dirName = `${String(index).padStart(2, "0")}-${safeLabel}`;
    const dirPath = path.join(OUTPUT_DIR, dirName);
    await mkdir(dirPath, { recursive: true });

    const frames = page.frames();
    const frameSummaries = [];

    for (const [i, frame] of frames.entries()) {
        let summary;
        try {
            summary = await frame.evaluate(extractPageSummary);
        } catch (err) {
            summary = { url: frame.url(), error: `could not evaluate in this frame: ${err.message}` };
        }
        frameSummaries.push(summary);

        try {
            const html = await frame.content();
            await writeFile(path.join(dirPath, `frame-${i}.html`), html, "utf8");
        } catch {
            // cross-origin or detached frame - skip raw HTML, summary (if any) is still saved below
        }
    }

    await writeFile(path.join(dirPath, "summary.json"), JSON.stringify(frameSummaries, null, 2), "utf8");

    console.log(`\nSaved snapshot "${label}" -> ${dirPath}/`);
    frameSummaries.forEach((s, i) => {
        if (s.error) {
            console.log(`  frame ${i}: ${s.url} (${s.error})`);
            return;
        }
        console.log(
            `  frame ${i}: ${s.url}\n` +
                `    forms=${s.forms.length} selects=${s.selects.length} inputs=${s.inputs.length} ` +
                `buttons=${s.buttons.length} keywordMatches=${s.keywordMatches.length} iframes=${s.iframes.length}`
        );
    });
}

async function main() {
    await mkdir(OUTPUT_DIR, { recursive: true });

    console.log("Launching a visible browser window...");
    const browser = await puppeteer.launch({
        headless: false,
        defaultViewport: null,
        args: ["--start-maximized"],
    });
    const page = await browser.newPage();

    console.log(`Navigating to ${START_URL} ...`);
    await page.goto(START_URL, { waitUntil: "domcontentloaded" });

    console.log("\n============================================================");
    console.log(" Log into Passport York in the opened browser window now.");
    console.log(" Then navigate to wherever you'd normally pick a term and");
    console.log(" search/select a course to see its availability.");
    console.log("============================================================\n");

    const rl = createInterface({ input: process.stdin, output: process.stdout });
    let index = 1;
    let quit = false;
    rl.on("close", () => {
        quit = true;
    });

    try {
        while (!quit) {
            const answer = await rl.question(
                'Press Enter with a short label to snapshot the CURRENT page (e.g. "after-login", "term-picker", "course-results"), or type "q" to quit: '
            );
            if (quit) break;
            const trimmed = answer.trim();
            if (trimmed.toLowerCase() === "q") break;

            const label = trimmed || `snapshot-${index}`;
            try {
                await snapshot(page, label, index);
                index++;
            } catch (err) {
                console.error("Failed to capture snapshot:", err.message);
            }
        }
    } finally {
        rl.close();
        await browser.close();
        console.log(`\nDone. ${index - 1} snapshot(s) saved under ${OUTPUT_DIR}/`);
        console.log("Skim those files for anything private, then share them back.");
    }
}

main().catch((err) => {
    console.error("Inspector exited unexpectedly:", err.message);
    process.exit(1);
});
