# qualipulse.tech 2027 update: final report (2026-12-08)

Scope approved by the owner: retitle to 2027 after refreshing claims; three slugs renamed with 301s; header slug left alone; pricing pages year only; footer left for 1 Jan 2027.
Per page before and after text, sources and review items: changes/<id>.md. Pre-edit copies: backups/<id>-raw-before.json. Full rendered site backup: backup-rendered-content-2026-12-08.json (82 items). Restore path for any page: WordPress revisions.

## Slug changes and 301 redirects (verified live)
| ID | Old URL | New URL |
|---|---|---|
| 1331 | /seo-optimization-service-2026/ | /seo-optimization-service-2027/ |
| 1328 | /seo-services-guide-2026/ | /seo-services-guide-2027/ |
| 1321 | /seo-in-content-writing-the-2026/ | /seo-in-content-writing-the-2027/ |

- Each old URL returns one 301 hop to a 200 page. No chains.
- Redirects are held by two layers: WordPress old slug redirect and the live plugin qualipulse-year-redirects (priority 0, explicit 301). Deactivate the plugin to undo.
- New pages: self referencing canonical on the new slug, title tag and H1 on 2027, JSON-LD ids and headlines updated.
- Internal links updated: blog page 548 (cards and JSON-LD for all three), 1331 (link to 1328), 1325 (link to 1321).
- Not renamed on purpose: 1367 best-saas-seo-agencies-stop-buying-traffic-in-2026 (sits in the header on all 81 pages). Title and H1 moved to 2027, slug still says 2026.

## Retitled to 2027 with refreshed claims
1331, 1328, 1321 (above), 1367, 1316, 1370, 1506 (title, H1, JSON-LD). 1316 facts refreshed from Google I/O 2026 sources, 1328 zero click and ranking factor wording refreshed from SparkToro and Google.
Year only, no price refresh: 1617, 1509, 1995.
Wording and bylines moved to "going into 2027" with Updated Dec 8, 2026: 1374, 1272, 1263, 1260, 1040, 1036, 1025.
Meta titles and descriptions: updated where they carried a year; left alone where they had none (noted in each changes file).

## Verification
- All edited pages return 200 with self referencing canonicals.
- Sitemap: post-sitemap.xml now lists /seo-services-guide-2027/ and /seo-in-content-writing-the-2027/ and no old 2026 slugs for them (cache cleared on plugin activation).
- Open: /seo-optimization-service-2027/ (1331) is NOT in post-sitemap.xml, while every other published post is. Page is indexable (robots index, follow). Likely a Rank Math exclusion setting or stale per post entry. Check Rank Math Sitemap Settings, Exclude Posts. Not fixed here.

## External links
Hrefs and anchors on the three renamed posts compared in code and on live pages: identical. No external links edited elsewhere.

## Pages requiring manual review
- Every price and dollar figure under a 2027 label is unverified: 1617, 1509, 1995, 1316 FAQ, 1331 and 1328 cost sections (headings now say 2027 while figures are 2026; consider keeping those two headings at 2026 until checked).
- 1509: meta description says $699/month while the page says $460, and starts with the typo "ontent".
- 1364: title "Cut Waste by 40% in 2026" has an unsupported 40% claim, left as is.
- 1049 (Draft.dev alternatives) needs a real refresh, meta still says 2026.
- 1515: empty meta description. 1025: stale _elementor_data meta. 1260: live title and H1 differ from the WP post title.
- Related cards on other pages still say "in 2026" and no longer match the retitled 1506.
- 13.7% AI Overviews vs AI Mode stat needs a source check.
- 1512, 1518, 1521: provider lists and prices not re-verified, year left in body and some meta on purpose.

## Not changed on purpose
Footer "© 2026" (synced pattern 1713, all 82 pages): change on 1 Jan 2027. "Updated <date> 2026" stamps, Aug to Nov 2026 data windows, Terms and Privacy dates, case study and testimonial dates, header slug 1367.

## Errors and notes
- One agent overwrote backups/1325-raw-before.json by mistake; restored from git, block backup kept as 1325-link-fix-block5-before.json.
- A first write of 1331 dropped the "Get a free AI SEO audit" button; caught by the block hash check and restored.
- Some raw backups were rebuilt from the rendered backup; use revisions to restore.
- A cache layer may serve old HTML for a short time.
