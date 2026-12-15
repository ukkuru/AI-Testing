# Publishing playbook: four platforms, zero self competition

## The core decision: four different posts, not one post four times

| Platform | Angle | Length | Job |
|---|---|---|---|
| WordPress | Pillar guide to all 8 tools | ~1,800 words | Rank for "free seo tools" and the tool names |
| Substack | Opinion essay | ~700 words | Build authority, earn subscribers and forwards |
| Blogger | 15 minute technical SEO tutorial | ~750 words | Rank for a different query ("technical seo check free") |
| Tumblr | Short list | ~200 words | Discovery through tags and reblogs |

Why not cross post the same article everywhere? Google picks one copy to show and filters out the rest. Substack and Blogger are strong domains, so the copy that wins could easily be the one that isn't on your site. Four different angles means four chances to rank, plus four separate sets of backlinks to the tool pages.

## Publish order

1. **WordPress first.** Let Google index it before anything else goes live. Request indexing in Search Console.
2. **Blogger** about 3 days later.
3. **Substack** about a week later. Send it as an email too, not just a web post.
4. **Tumblr** on the same day as Substack, or any time after.

## Tag the links on each platform (use your own UTM Builder)

This also lets you show the tool in action. In GA4 you'll see exactly which platform sends traffic.

Convention: `utm_source=<platform>&utm_medium=referral&utm_campaign=free_seo_tools`. All lowercase.

**Substack** (swap the path for each tool link):
`https://qualipulse.tech/free-seo-tools/?utm_source=substack&utm_medium=referral&utm_campaign=free_seo_tools`

**Blogger:**
`https://qualipulse.tech/free-seo-tools/?utm_source=blogger&utm_medium=referral&utm_campaign=free_seo_tools`

**Tumblr:**
`https://qualipulse.tech/free-seo-tools/?utm_source=tumblr&utm_medium=referral&utm_campaign=free_seo_tools`

**WordPress:** if the post lives on qualipulse.tech, **no UTMs**. Internal UTMs overwrite the real source and wreck your attribution. If it's on a separate WordPress.com blog, use `utm_source=wordpress`.

Fastest way: open the [UTM Builder](https://qualipulse.tech/utm-builder/), switch to Bulk, paste all 9 tool URLs, set the source, export the CSV. Do it once per platform.

## Platform notes

**WordPress (block editor):** pasting markdown works: headings and lists convert automatically. Or paste the HTML from `html/` into a Custom HTML block. Put the SEO title and meta description into Rank Math (your site already runs it). Add the FAQ section's JSON-LD using your own FAQ Schema Generator. It's valid markup, but don't promise yourself a rich result (see the post).

**Substack:** paste the markdown and check that headings come through. Add a header image so the email preview doesn't look empty. Fill in the SEO description under post settings.

**Blogger:** the editor does **not** understand markdown. Switch to HTML view and paste the file from `html/03-blogger.html`. Set the Search Description and Custom Permalink in post settings (turn on Search Description first under Settings > Meta tags).

**Tumblr:** use a Text post. In settings you can switch the editor to Markdown, or just paste the HTML. Add the tags. Reblog it from your own account a week later to show it again.

## What could go wrong (stress test)

1. **Thin backlinks.** Links from Tumblr and Blogger carry little weight on their own. The value is referral traffic and getting the tool pages discovered, not a ranking boost. Keep expectations honest.
2. **Self promotion fatigue.** All four posts promote QualiPulse. The Substack essay and the Blogger tutorial work because they teach first. Don't add more CTAs to them.
3. **Claims going out of date.** The posts say Google limits FAQ rich results (true since August 2023) and that Googlebot follows up to 10 redirect hops. Check these once a year.
4. **Tool changes.** If you rename a tool or change a limit (60 links, 50 UTM URLs, 60 calls an hour), update the WordPress pillar first. That's the one people will find.
5. **Your own page competing.** /free-seo-tools/ already targets "free seo tools." The WordPress pillar could cannibalize it. To prevent that: point the pillar's anchor text "free SEO tools" at /free-seo-tools/, link from /free-seo-tools/ back to the pillar as "how to use these tools," and watch Search Console. If both URLs bounce around for the same query, retarget the pillar at "seo tools for software marketers."
