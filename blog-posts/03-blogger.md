# Blogger / Blogspot (step by step tutorial)

**Angle:** a hands on how to. It targets a narrower search intent than the pillar ("technical SEO check" / "website health check free"), so it doesn't compete with your WordPress post. It covers three technical tools in depth instead of all eight briefly.

**Title:** How to Run a 15 Minute Technical SEO Check for Free
**Search description (Blogger "Search Description" field, 150 chars):** A free 15 minute technical SEO check: test robots.txt, trace redirect chains and find broken links. Step by step, no sign up, no software to install.
**Labels:** technical seo, seo checklist, free seo tools, website audit
**Custom permalink:** technical-seo-check-free

## The post

You don't need a full site audit to find the problems that hurt rankings most. Three checks catch a surprising share of them:

1. Can search engines crawl your important pages?
2. Do your URLs redirect cleanly?
3. Are your best pages full of dead links?

Here's how to run all three in about 15 minutes with free browser tools from QualiPulse. No account, no download.

## Before you start

Write down five URLs:

1. Your homepage
2. Your pricing or main product page
3. Your blog index
4. Your two highest traffic blog posts (check Google Analytics or Search Console)

These pages earn most of your traffic and leads. If something is broken, it costs you most here.

## Step 1: Check robots.txt (about 4 minutes)

Robots.txt is a small file at the root of your site that tells crawlers what they can and can't fetch. One wrong line can hide a whole folder from Google.

**How to check it:**

1. Open the [Robots.txt Tester](https://qualipulse.tech/robots-txt-tester/)
2. Paste your first URL
3. Pick **Googlebot** as the crawler
4. Press **Fetch and test robots.txt**
5. Read the verdict. If it says blocked, look at the **winning rule**. That's the exact line to fix.
6. Repeat for the other four URLs

**What to look for:**

1. A `Disallow: /` line under `User-agent: *`. That blocks everything. It usually leaks in from a staging site.
2. Blocked folders like /blog/ or /resources/ that should be public
3. Case mistakes. /Blog/ and /blog/ are different paths to a crawler.

You can edit the rules inside the tool and retest instantly, so you can confirm your fix works before you touch the live file.

**Bonus:** switch to the **Validate a sitemap** tab and press the button. It checks your XML sitemap for errors, bad URLs, date formats and size limits.

**One thing to remember:** blocking a page in robots.txt does not remove it from Google. To keep a page out of results, use a noindex tag instead.

## Step 2: Trace your redirects (about 5 minutes)

Every time a URL changes, a redirect gets added. Over a few redesigns, these stack into chains: A goes to B, B goes to C, C finally loads. Each hop adds delay and muddies which URL should rank.

**How to check it:**

1. Open the [Redirect Checker](https://qualipulse.tech/redirect-checker/)
2. Paste a URL. Try the **http://** and **non www** versions of your homepage too, since those are where chains usually hide.
3. Choose **Desktop**, then run it again on **Mobile**
4. Press **Check redirects**
5. Read the verdict at the top: Good, Okay or Needs work

**How to read the result:**

| What you see | What it means | What to do |
|---|---|---|
| One 301, then 200 | Clean permanent redirect | Nothing |
| 302 on a permanent move | Google may keep the old URL | Change it to 301 |
| Three or more hops | Redirect chain | Point the first URL straight to the final one |
| The same URL twice | Redirect loop | Fix right away, the page won't load |
| Ends in 404 | Redirect to a dead page | Point it to a live, relevant page |

## Step 3: Find broken links (about 6 minutes)

A broken link on your top blog post is a reader who hits a dead end and leaves.

**How to check it:**

1. Open the [Broken Link Checker](https://qualipulse.tech/broken-link-checker/)
2. Paste one of your top blog post URLs
3. Choose **All links**. Tick **Also check image links** if the post has many screenshots.
4. Press **Check links on this page**
5. Filter to **Broken**
6. Press **Download CSV** so you have a fix list

It checks up to 60 unique links per page, which covers almost any blog post.

**Before you delete anything:** a status of **403, 429 or 999** usually means the other site blocks automated checkers. LinkedIn does this a lot. Open those links in your browser first. If they load, they're fine.

Also fix the **Redirects** group. Those links still work, but updating them to the final address is cleaner.

## Your 15 minute checklist

Copy this into your notes and run it monthly:

1. Robots.txt: five key URLs allowed for Googlebot
2. Sitemap: validates with no errors
3. Redirects: homepage, http, non www and pricing all land in one hop
4. No 302s on permanent moves
5. Broken links: zero on your top two posts

## When to go deeper

This check won't catch everything. It doesn't measure page speed, Core Web Vitals or duplicate content across your whole site. If all three steps come back clean and traffic is still flat, the issue is more likely content or competition than crawling.

QualiPulse has more [free SEO tools](https://qualipulse.tech/free-seo-tools/) for the content side, including a meta description checker, readability checker and FAQ schema generator.
