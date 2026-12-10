# Brief: build one QualiPulse free tool page (client side only)

You build ONE tool in /home/user/AI-Testing/qualipulse/free-tools/tools/<slug>/ . Do not touch the live site, WordPress, git remotes or any other tool folder. Do not use any WordPress or Firecrawl or SEO tools. Write only inside your own tools/<slug>/ folder plus the generated files build.py writes under out/<slug>.*.

## Files you produce
1. `tools/<slug>/tool.html`: an HTML fragment (no <html>/<body>) with the tool UI, a scoped <style> and a <script>. Prefix every class and id with a short unique prefix for your tool (for example `mdc-`) so nothing collides with the site CSS. No external libraries, no CDN, no network calls, no cookies. Vanilla JS only. If you use localStorage, wrap every access in try/catch and make the tool work without it.
2. `tools/<slug>/spec.json` with keys: slug, breadcrumb, eyebrow, h1_html (may contain one <span> for the second line, see the site style: `Meta Description Length Checker <span>with SERP Preview</span>`), lede (HTML, one or two sentences, includes the primary keyword), meta_title (50 to 60 chars, includes primary keyword), meta_description (140 to 160 chars, includes primary keyword), focus_keyword, secondary_keywords (list), sections (list of {h2, html}), faq (list of [question, answer]), related (list of {slug,label} from the other four tools plus none else).
3. Run `python3 /home/user/AI-Testing/qualipulse/free-tools/build.py <slug>` to produce out/<slug>.blocks.html, out/<slug>.preview.html and out/<slug>.report.md. Fix until the report passes.

## Design system (already inside the page template, just reuse)
CSS variables: --navy #0A2240, --teal #00897B, --teal-ink #00695C, --teal-bg #E6F4F2, --mint #00CEA6, --mist #F4F6F8, --line #E1E7EE, --body #45566B, --muted #5C6B7D, --rust #9A3412, --pass #0B6B3A, --f-head (Sora), --f-body (Inter). Existing classes: `.wrap` (max width container), `.card` (white, 1px line border, radius 24px), `.btn` plus `.btn-mint` / `.btn-ghost`, `.eyebrow`. Look at out/<slug>.preview.html in Chromium to see the look. Wrap the tool in a `.card` with generous padding (24px to 32px). Match the site feel: navy headings, teal accents, rounded 12px inputs, 48px tall tap targets.

## Usability and UX requirements (these are graded)
- Works at 360px wide and at 1280px wide with no horizontal scroll. Two column layout on desktop where useful, stacked on mobile.
- Every input has a visible `<label>` (not placeholder only), helpful hint text, and sensible `autocomplete="off"` / `inputmode` / `type`.
- Results update live as the user types (debounce 150ms) or on one obvious primary button, whichever fits the tool. No page reloads.
- Empty state explains what to do. A "Try an example" button fills realistic sample data. A "Clear" button resets everything.
- Errors are specific, shown next to the field, and use `role="alert"` or `aria-live="polite"`. Never fail silently. Never throw to the console.
- A Copy button for every copyable output that gives visible confirmation ("Copied") and falls back to selecting the text if the clipboard API is blocked.
- Keyboard: full tab order, visible focus ring (2px teal outline), Enter submits where it makes sense, buttons are real `<button type="button">`.
- Accessibility: colour contrast at least 4.5:1, status is never colour only (add text or icon), `aria-live` for results, no keyboard traps, respect `prefers-reduced-motion`.
- No dark patterns, no email gate, no popups. The page is free to use with no sign up.
- Everything runs in the browser. State clearly in one short line near the tool that nothing is sent to any server.
- Accurate output is the priority. If a number is an estimate, label it "estimate" and say how it is computed. Do not invent statistics, market data, studies or testimonials anywhere on the page.

## Copy requirements
- Total visible text on the page (build.py counts it, including tool labels) between 500 and 750 words.
- The primary keyword density must land between 0.8% and 1.2% as measured by build.py. Never stuff. If a count is off, rewrite sentences naturally rather than adding the phrase mechanically. The primary keyword must appear in: the H1, the lede (first 100 words), the meta title, the meta description, at least one H2, and the FAQ. Secondary keywords should each appear naturally at least once where they fit.
- Sections to write (H2 each): how to use the tool in 3 to 5 numbered steps; how to read the results or what the numbers mean; one section with 3 to 5 practical tips or common mistakes; optionally one short "why it matters" section. Then 4 to 6 FAQs with direct, accurate answers (2 to 4 sentences each). Include 2 to 3 internal links in the copy to existing pages using full URLs: https://qualipulse.tech/seo-pricing/ , https://qualipulse.tech/ai-seo-services/ , https://qualipulse.tech/seo-for-saas-startups/ , https://qualipulse.tech/saas-technical-seo-checklist/ . Choose only ones that fit naturally. No external links unless essential for a fact, in which case use an authoritative source (Google Search Central, Schema.org, Google Analytics help) and add rel="noopener".
- Voice: conversational, practical, written by a practitioner. Encouraging. Short sentences.
- STRICT style rules for all copy and code comments: never use an em dash, an en dash, a double hyphen, or a hyphen used as a dash. Never use these words: Foster, Utilize, Professionals, Game-changer, Synergize, Leverage (as a verb), Robust, Indeed, Furthermore, Thus, Additionally, Consequently, Paradigm shift, Innovative, Holistic, Essentially, Arguably, "In today's digital era", Optimal, Optimize, Facilitate, Implement, Strategic, Comprehensive, Plethora, Myriad, Vast array, Cutting-edge, State-of-the-art, "First and foremost", "Needless to say". Avoid emoji. Use they/them for any person.
- Do not mention any client, person or company names other than QualiPulse and products the tool is about.

## Testing you must do before reporting
Use the preinstalled Playwright (`require('playwright')`, chromium.launch() with no options). Write your test script inside your tools/<slug>/ folder as `test.js`. Test: load out/<slug>.preview.html (file:// URL); capture console errors (must be none, ignore failed font or external requests); exercise the tool with at least 6 realistic inputs including edge cases and bad input; assert the outputs are correct; screenshot at 390x844 and 1280x900 into tools/<slug>/shots/ and LOOK at both screenshots (use the Read tool on the png) and fix layout problems; tab through the controls and confirm focus is visible. Run build.py last and confirm density in range.

## Report back (short)
Files written, the primary keyword and its measured density, word count, what you tested and the results, anything you could not verify or that the owner should check (facts, limits, assumptions). Do not paste code.
