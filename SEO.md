# Search (SEO) for shamsmarket.com

Read this before changing the page title, the headline, the address or phone, the facts for search engines,
or before adding a page. It follows the order of Dulait's (2026) guide to SEO with Claude (pick the
searches that bring customers, make the page deserve to rank, get named by others, then repeat slowly),
corrected where Google's own rules or better evidence say otherwise. The sources are listed at the end.

Shams Market is a local business, so most of its search visibility comes from its Google Business Profile
(the listing with the map, hours and reviews), not from this website. Google ranks local results on
"relevance, distance, and popularity" (Google, n.d.-c). The website's job is to agree with that listing exactly,
to say plainly what the store sells, in the words customers use, and to load fast.

## What moves search for this store

Ranked by the strength of the evidence, as of October 2026.

1. **The Google Business Profile.** The categories chosen affect local ranking (Google, n.d.-b), and the
   primary category is the factor local search specialists rank highest (Shaw, 2025). Being open at the time
   of the search lifts a listing (Hawkins, 2023). The number of reviews and their ratings count (Google, n.d.-c),
   and a steady flow of new ones appears to help ranking (Hawkins, 2025b). Services chosen from
   Google's own list help for matching searches (Hawkins, 2026).
2. **The rating customers see.** 68% of consumers will only use a business rated four stars or more
   (Murphy, 2026). The store is at 3.8 from 1,136 reviews (2026-10-08). Only real reviews, asked for the
   right way (rule 12), move this.
3. **The same name, address, phone and hours everywhere:** the Google listing, this site, Yelp, Zabihah,
   Apple Maps, Bing Places. Google may change a listing when other sources disagree with it (Google, n.d.-a).
4. **A page that fully answers the search, in the customers' words.** A Google engineer described links,
   the words on the page and clicks as the basic relevance signals (U.S. Department of Justice, 2025). Google
   records whether searchers go back to the results and how quickly, and its Navboost system learns from 13
   months of click-and-query data (United States v. Google LLC, 2024). A page that settles the search is the
   goal.
5. **Being named by others:** local press, community pages, food guides, directories people use. None of the
   independent Sacramento food pages found on 2026-10-08 names Shams Market.
6. **Speed on phones.** Google's "good" marks: largest image or text shown within 2.5 s, response to a tap
   within 200 ms, layout shift under 0.1 (Google, 2025b). They count, but relevance comes first.

AI answers draw on the same places. Google's AI Overviews and AI Mode need nothing extra on the page: no
special files, no special markup, no rewriting for AI (Google, 2025a, 2026a). Gemini uses Google Search and Maps;
Microsoft Copilot uses Bing and Bing Places; ChatGPT uses several search providers and, since July 2026,
Yelp's listings and reviews (Mills, 2026); Perplexity has its own index and has used Yelp and Tripadvisor data
(McKay, 2024; Washenko, 2025).
With an AI summary on the results page, people clicked a result in 8% of visits, against 15% without one
(Chapekis & Lieb, 2025), so being named inside the answer matters more each year.

## The searches the store wants to be found for

| Search | Where the page answers it | Monthly searches |
| --- | --- | --- |
| afghan grocery store sacramento, afghan market sacramento | title, "Inside the market" | not measured |
| halal meat sacramento, halal butcher sacramento | title, "Halal butcher" card | not measured |
| afghan bakery sacramento, afghan naan | headline, "Bakery" card | not measured |
| afghan restaurant sacramento, kabob sacramento | "From our kitchen" (Afghan restaurant and Halal restaurant categories added to the Google listing 2026-10-08) | not measured |
| halal market that accepts EBT | the four facts under the photo, "Groceries" card | not measured |
| shams market menu, shams kabob menu | "From our kitchen" (four dishes; Google suggested both searches on 2026-10-08, so a full menu would be used) | not measured |
| shams market hours, address, phone | "Find us on Auburn Blvd" | not measured |

"Not measured" means nobody has pulled the number from Google Search Console or a keyword tool. Never put a
guessed number in this table. A blank is better than a plausible number.

## Rules

1. **Match the Google listing character for character.** The address is `3510 Auburn Blvd #2, Sacramento, CA 95821`
   and the phone is `(916) 514-1471`, exactly as on the Google Business Profile. If Shams changes either one on
   Google, change it here the same day, everywhere (`tools/check.py` checks every copy).
2. **Title:** what people search for first, then the city, then the name. Google sets no length limit, but it cuts
   long titles off on phones, so keep it to 60 characters. **Description:** 155 characters at most. Its job is to
   earn the click: what you get, that EBT is accepted, the hours. `og:title` and `og:description` repeat them.
3. **One `<h1>`,** and it names Sacramento.
4. **The facts for search engines** are two `application/ld+json` blocks: the store (with its hours, address,
   map position and listings) and the website (which sets the site name Google shows). They hold only true
   facts that agree with the page and the Google listing; the price range came from Shams, and the map position
   and listing links from the listings themselves. No star ratings: Google shows no stars for a business's markup
   of reviews about itself (Google, 2026b). No FAQ markup: Google stopped showing FAQ results on 2026-05-07
   (Google, 2026d).
5. **Never invent a fact.** No made-up prices, awards, years in business, search volumes or rankings. If
   something is not known, ask Shams or leave it out.
6. **Nothing hidden from visitors.** No keyword lists, no text in the page's colors, no sentences written for
   AI systems and no instructions to them; Google's spam policy now covers attempts to manipulate AI answers
   (Google, 2026c). Text read aloud only by screen readers to help blind visitors is allowed (Google, 2026c),
   which covers the store's name in the headline and the full weekday names in the hours.
7. **A new page needs two things from Shams first:** the facts (for a menu page, the dishes and prices) and
   something a visitor cannot get from the other results, such as his own photos. One search, one page. Never
   copy a page and swap a town or a word: Google calls that doorway abuse (Google, 2026c). At most one new page
   a week.
8. **When a page is added:** link to it from a sentence on the home page, add it to `docs/sitemap.xml`, ask
   Google to index it in Search Console (URL inspection, then Request indexing), and run `python3 tools/indexnow.py`
   with its path for Bing.
9. **Before publishing a rewrite, list what the old version had that the new one does not:** sections, links,
   buttons, the map, the facts blocks. Nothing is dropped silently.
10. **After a search change, wait.** Do not judge it or undo it for 60 days. A dip in the first weeks is normal.
11. **Do not** delete a page or one of the old-address folders, change `robots.txt` or the canonical link, buy
    links, trade links in bulk, or email other websites. No `llms.txt` or other special file is needed: Google
    says a site needs nothing extra to appear in its AI answers (Google, 2026a), and no AI company has said it
    reads that file.
12. **Reviews.** Ask every customer the same way: the "Review us on Google" link on the page, or the QR code
    Google makes in the Business Profile. Google forbids offering anything for a review, asking only happy
    customers, pressuring people to write one while they are in the store, and asking them to include specific
    words or items, and staff review quotas (Google, n.d.-d). Never ask family, staff or friends to review the
    store, never reward staff for reviews, and ask steadily rather than in bursts: Google removes reviews with a
    conflict of interest or an unusual pattern. The US rule on fake reviews also bans paying for reviews that
    must say something good (or bad), undisclosed reviews by owners, staff and their relatives, and suppressing
    bad ones (Federal Trade Commission, 2024). Shams's own scheduled review-replies task answers new reviews;
    keep its replies specific to each review.
13. **Speed.** The top photo loads first: its `preload` line has `fetchpriority="high"` and the same list of sizes
    as the photo (`tools/check.py` compares them). Every photo has a width and a height. Nothing from another
    server holds up the first screen: the typefaces are stored in `docs/assets/fonts`. After a layout change,
    run PageSpeed Insights on the phone setting and keep the largest paint under 2.5 s.

## Who may do what

- **Claude may, without asking:** read Search Console, Bing and search results, fix anything `tools/check.py`
  reports, keep the address, phone and hours in step with the Google listing, make the page faster without
  changing what it shows, run `tools/indexnow.py`, and add an entry to the log below.
- **Ask Shams first:** changing words visitors read, changing the title or headline, adding a page, and every
  change to the Google Business Profile or any other listing. (A change Shams asks for himself is made without
  asking again.)
- **Never:** delete pages, edit `robots.txt` or the canonical link, send email outside, buy anything, post
  anything in his name, post or edit review replies outside his own review-replies task, or touch any repository
  other than this one.

## Google, Bing and the AI tools

- **Google Search Console:** verified as `https://www.shamsmarket.com/` in Shams's Google account through the
  file `docs/google4219baa0cb6fee68.html` (do not delete or rename it). Sitemap submitted 2026-10-08. The
  Generative AI performance report (open to every site since 2026-08-31) shows how often the site appears in
  AI Overviews and AI Mode (Google, n.d.-e). Settings, "Search generative AI control" must stay on "Include".
- **Bing:** the IndexNow key is `docs/e6b48a8d8394d39b672ce4170b761de1.txt`; `tools/indexnow.py` uses it. Bing
  Webmaster Tools is not set up yet: Shams signs in at bing.com/webmasters and imports the site from Google
  Search Console. Its AI Performance report counts citations in Copilot (Microsoft, 2026).
- **Google Business Profile link:** the website field is tagged
  `https://www.shamsmarket.com/?utm_source=google&utm_medium=organic&utm_campaign=gbp-listing` (2026-10-08, Shams's
  yes). In Search Console, Performance, the Pages tab can then show clicks from the map listing apart from ordinary
  results, though the tagged address does not always appear (Hawkins, 2025a). Visitors land on the same page.
- **Checks:** Google's Rich Results Test should show one valid "Local businesses" item. PageSpeed Insights, phone
  setting, one run each on 2026-10-08: before the speed work 90 (first paint 2.6 s, largest paint 2.7 s); after it
  100 (first paint 0.9 s, largest paint 1.7 s, layout shift 0), with accessibility, best practices and SEO at 100.
  Report: https://pagespeed.web.dev/analysis/https-www-shamsmarket-com/8zirgtblsn?form_factor=mobile
- **AI crawlers:** `robots.txt` allows every crawler, including OAI-SearchBot (ChatGPT search), PerplexityBot,
  Claude-SearchBot and Bingbot. Keep it that way; blocking them keeps the store out of their answers.

## Listings that must match the site

| Where | State on 2026-10-08 | Who fixes it |
| --- | --- | --- |
| Google Business Profile ("Shams Market and Restaurant") | Matches. With Shams's yes on 2026-10-08: added the categories Afghan restaurant and Halal restaurant (Grocery store stays primary; Bakery, Butcher shop, Produce market kept), 11 services under Grocery store, a 736-character description, and the tagged website link. Google accepted the categories, description and link within about 15 minutes; the services were still in review that night. Menu still empty: it needs the dishes and prices. Dine-in, takeout and price-range fields had not appeared yet. | Shams, or Claude with his yes |
| Yelp (yelp.com/biz/shams-market-sacramento) | Shows 9 AM to 8 PM; the site says 9 PM | Shams (Yelp for Business) |
| Zabihah | 8:30 AM to 9 PM, a Tuesday error, no `#2`, no phone, no website | Shams |
| MapQuest | Shows 9 AM to 8 PM | Updates from data providers |
| Apple Maps (Apple Business Connect) | Not checked; feeds Maps and Siri | Shams |
| Bing Places | Not checked; feeds Bing and Copilot | Shams |

## The monthly review

Once a month, not more often. A scheduled task, "Shams Market monthly search check", runs these steps at 8:45 AM
Pacific on the 9th of each month (first run 2026-10-09), adds a line to the log and changes nothing else.


1. **Search Console:** compare the last 28 days with the 28 before: which searches bring visits, which show the
   page without a click, any page problem, and the Generative AI report.
2. **Google Business Profile, Performance:** the searches that found the listing, calls, direction requests,
   website clicks, and the reviews that came in (count, average, replies within a week).
3. **The searches in the table above,** in a private window: who is in the map results, whether Shams Market is,
   and what the AI Overview names. Then ask ChatGPT, Gemini, Perplexity and Copilot, logged out, "best Afghan
   grocery store in Sacramento", "where to buy halal meat in Sacramento" and "best Afghan restaurant in
   Sacramento", and note whether the store is named and which sources are cited. Answers change from month to
   month; the direction over several months is what counts.
4. **The listings table:** do Google, Yelp, Zabihah, Apple and Bing show the same name, address, phone and hours?
5. Give Shams at most five actions, ordered by what brings customers, and add a dated line to the log.

## Log

- 2026-10-08: New site launched on GitHub Pages, replacing the Wix site.
- 2026-10-08: Search pass. Title and description rewritten around "Afghan grocery" and "halal butcher" in
  Sacramento. Headline now names Sacramento. Address changed to `3510 Auburn Blvd #2` to match the Google listing.
  Added the Google map of the store and a "Review us on Google" link. Facts for search engines: added the map
  position, the bakery, EBT, and the Yelp and Zabihah listings. Verified in Search Console, submitted the
  sitemap, requested indexing. Leave these alone until 2026-12-08.
- 2026-10-08: Second pass, from deeper research. Speed: the top photo loads first and phones get a 1,400 px
  version instead of 2,000 px; wide screens get smaller card photos; the typefaces are stored on the site instead
  of Google Fonts. Added a 192 px icon, the WebSite facts block (site name), the IndexNow key and
  `tools/indexnow.py`, and "Also known as kabuli pulao" under qabuli palaw. `tools/check.py` now checks every
  phone number and written time, the map title, the top photo and the search files. Rules 4, 6, 8, 11, 12 and 13
  and the monthly review updated. Leave the title, headline and description alone until 2026-12-08.
- 2026-10-08: With Shams's yes, on the Google Business Profile: categories Afghan restaurant and Halal restaurant,
  11 services, the 736-character description and the tagged website link (see the listings table). Shams gave the
  price range of a kitchen meal, $10 to $20 a person, now `priceRange` in the facts for search engines. He is not
  sure the meat is zabiha, so the butcher card stays "halal". The kitchen keeps store hours.
- 2026-10-09: First monthly check (one day after launch, so mostly a baseline). `tools/check.py` passed. www 200,
  bare domain 301 to www, http 301 to https; `shamsmarket.net` still a 302 over http and "Coming Soon" over https;
  nameservers still Wix's. Search Console: Performance and Page indexing "processing data", so clicks, impressions,
  queries, pages and the Generative AI report not measured; AI control "Include" (inherited). Business Profile:
  3.8 from 1,136 reviews (no change); May to Oct 2026 totals 10,176 interactions, 40,150 profile views, 20,960
  searches (top: "grocery store" 4,778); calls, directions and website clicks not measured (those tabs did not load).
  Both new categories, all 11 services, the description and the tagged link are live. Google, signed-in Chrome
  with pws=0 (not a private window): shamsmarket.com shows the new title and is the 2nd web result for afghan
  grocery store sacramento, afghan bakery sacramento and halal market sacramento ebt (AI Overview for the EBT
  search cites Shams Market); absent from page 1 for halal meat sacramento and afghan restaurant sacramento. Not
  in the top three map results for any of the five (afghan grocery: Afghan Super Market, Afghan Halal Market,
  Halal Mart; halal meat: Sunrise, Red Sea, Salam; restaurant: Hawasana Bolani, Aria, Rose Halal; bakery: Afghan
  Supermarket & Bakery, Golden Bread House, Middle East Bakery; EBT: Halal Mart, Sunrise, All Mart). Perplexity
  (logged out) named Shams Market "best overall" Afghan grocery, citing shamsmarket.com; not named for halal meat
  or Afghan restaurant. ChatGPT and Gemini skipped (only Shams's signed-in accounts), Copilot needs sign-in.
  Listings: Bing matches fully (name, `#2`, phone, 9 to 9) but its web result still shows the old Wix snippet;
  Apple Maps matches hours and phone, no `#2`, unclaimed, 57% of 63; Yelp still 9 AM to 8 PM, 3.1 from 58;
  Zabihah unchanged (8:30, Tuesday ends 9 AM, garbled Dari text, says "certified halal").
- 2026-11-09: Monthly check. `tools/check.py` passed. www 200, bare domain 301 to www; `shamsmarket.net` still a 302 to
  http://shamsmarket.com over http and "Coming Soon" over https; nameservers still Wix's. Search Console, last 28 days
  against the 28 before (the earlier window is mostly the old Wix site, so the rise is not a clean comparison): clicks 57
  against 6, impressions 3,390 against 514, CTR 1.7% against 1.2%, average position 11.6 against 8.1. Top queries by
  clicks: shams market 13, shams market sacramento 4, مطعم شمس 2. Shown without clicks: afghan market sacramento 51
  impressions, halal market sacramento 22, afghan restaurant sacramento 11. Pages: home 30 clicks, tagged gbp-listing
  address 27 clicks and 1,583 impressions, /product-page/hijabs 1. Page indexing: 5 indexed, 4 "Page with redirect"
  (expected). Generative AI report since 2026-10-08: 406 impressions (home 333, tagged address 71). AI control "Include"
  (inherited). Business Profile: 3.8 from 1,152 reviews (+16); Jun to Nov 2026 totals 9,856 interactions, 40,377 profile
  views, 21,472 searches (top: "grocery store" 4,688), 3,509 calls, 6,016 directions, 331 website clicks; October against
  September: calls 650/647, directions 1,072/1,128, website clicks 42/62; October interactions 1,764. Both new categories,
  the 11 services, the description and the tagged link are live; hours 9 to 9; no special hours set. Google, signed-in
  Chrome with pws=0 (not a private window), no AI Overview appeared on any of the five: web results 3rd for afghan grocery
  store sacramento (2nd last month), 2nd for afghan bakery sacramento (same), 4th for halal market sacramento ebt (2nd last
  month); absent from page 1 for halal meat sacramento and afghan restaurant sacramento. Not in the top three map results
  for any (afghan grocery: Afghan Halal Market, Afghan Super Market, Afghan Supermarket & Bakery; halal meat: Sunrise, Royal
  International, Halal Mart; restaurant: Aria, Barg, Ansaf; bakery: Afghan Supermarket & Bakery, Golden Bread House, Afghan
  Halal Market; EBT: Sunrise, Halal Mart, Halal Mini Mart). Perplexity (logged out) named Shams Market first pick for Afghan
  grocery, citing shamsmarket.com; not named for halal meat (Shan, Red Sea, Afghan Halal Market, Sunrise, Halal Mart) or
  Afghan restaurant (Aria, citing the Sacramento Bee; Darbar). ChatGPT and Gemini skipped (only Shams's signed-in accounts),
  Copilot needs sign-in. Listings: Yelp now 9 to 9 (fixed), 3.1 from 57, no `#2`; Bing matches, 3/5 from 58 Yelp reviews,
  and now shows the new description; Apple Maps 9 to 9, phone matches, no `#2`, unclaimed, 58% of 66; Zabihah unchanged
  (8:30, Tuesday ends 9 AM, garbled Dari text, no `#2`, no phone, no website).
- 2026-12-09: Monthly check. `tools/check.py` passed. www 200, bare domain 301 to www, http 301 to https; `shamsmarket.net`
  still a 302 to http://shamsmarket.com over http and "Coming Soon" over https; nameservers still Wix's (ns0/ns1.wixdns.net).
  Search Console, Nov 10 to Dec 7 against Oct 13 to Nov 9: clicks 65 against 60, impressions 4,570 against 3,380, CTR 1.4%
  against 1.8%, average position 10.3 against 11.6. Top queries by clicks: shams market 12, shams market sacramento 6, shams
  kabob 3, shams restaurant menu 2. Shown without clicks: afghan market sacramento 59 impressions (position 5.9), afghan
  store sacramento 18, halal meat sacramento 10, afghan restaurant sacramento 6 (position 27.3); halal market sacramento 18
  impressions, 1 click. Pages: home 33 clicks and 3,329 impressions, tagged gbp-listing address 31 clicks and 1,864
  impressions; old Wix addresses still shown (/product-page/hijabs 96 impressions, /shop 59), all redirecting. Page
  indexing: 4 indexed, 7 "Page with redirect" (expected). Generative AI report, last 28 days: 509 impressions, 5 clicks
  (home 324 and 5, tagged address 225 and 0); since 2026-10-08: 937 impressions, 15 clicks. AI control "Include"
  (inherited). Business Profile: 3.8 from 1,159 reviews (+7); Jul to Dec 2026 totals 10,287 interactions, 41,383 profile
  views, 22,013 searches (top: "grocery store" 4,647), 3,745 calls, 6,226 directions, 316 website clicks; November against
  October: interactions 2,149/1,764, calls 831/650, directions 1,265/1,072, website clicks 53/42. Both new categories, the 11
  services, the description, the tagged link and 9-to-9 hours are live; no special hours set (Google prompts for Christmas
  Eve); Google added a TikTok profile, tiktok.com/@shams_market, to the listing by itself; menu still empty. Google,
  signed-in Chrome with pws=0 (not a private window; the map distances, 13 to 31 mi, show the browser was not in
  Sacramento, so map results are not a local view): web results 2nd for afghan grocery store sacramento (3rd last month),
  1st for afghan bakery sacramento (2nd), about 3rd for halal market sacramento ebt (4th), whose AI Overview names Shams
  Market and cites shamsmarket.com; absent from page 1 for halal meat sacramento and afghan restaurant sacramento (AI
  Overview: Aria, Baam e Dunia, Barg; a Tripadvisor "Shams Kabob" listing shows in the images). Top three map results:
  afghan grocery: Afghan Halal Market, Afghan Super Market & Homegoods, Halal Mart; halal meat: Royal International, Sunrise,
  Halal Mart; bakery: Halal Mart, Afghan Supermarket & Bakery, Afghan Halal Market; EBT: Halal Mart, Sunrise, Halal Mini
  Mart; restaurant: not measured (the map block did not load in the page text). Perplexity (logged out) named Shams Market
  first for Afghan grocery, citing shamsmarket.com; the other two questions not measured (Perplexity asked to sign up).
  ChatGPT and Gemini skipped (only Shams's signed-in accounts), Copilot needs sign-in. Listings: Bing matches (name, `#2`,
  phone, hours, new description), 3/5 from 57 Yelp reviews, but its sitelinks still list old Wix pages; Apple Maps 9 to 9,
  phone matches, no `#2`, unclaimed, 58% of 66; Yelp 9 to 9 (per its search snippet), 3.1 from 57, no `#2`; Zabihah
  unchanged (8:30 per its search snippet); MapQuest shows "Ste 10".

## Sources

Chapekis, A., & Lieb, A. (2025, July 22). *Google users are less likely to click on links when an AI summary
appears in the results*. Pew Research Center. https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/

Dulait, N. (2026, October 8). *How to use Claude Opus 5.5 for SEO so well it feels illegal* [Article]. X.
https://x.com/NicholasDulait/status/2108212094214529135

Federal Trade Commission. (2024). Trade regulation rule on the use of consumer reviews and testimonials, 16 C.F.R.
pt. 465. *Federal Register, 89*(163), 68034–68079. https://www.govinfo.gov/content/pkg/FR-2024-08-22/pdf/2024-18519.pdf

Google. (n.d.-a). *Understand Google updates on your Business Profile*. Google Business Profile Help.
Retrieved October 8, 2026, from https://support.google.com/business/answer/3480441

Google. (n.d.-b). *Manage your business category*. Google Business Profile Help. Retrieved October 8, 2026, from
https://support.google.com/business/answer/7249669

Google. (n.d.-c). *Tips to improve your local ranking on Google*. Google Business Profile Help. Retrieved
October 8, 2026, from https://support.google.com/business/answer/7091

Google. (n.d.-d). *Prohibited & restricted content*. Maps User Generated Content Policy Help. Retrieved
October 8, 2026, from https://support.google.com/contributionpolicy/answer/7400114

Google. (n.d.-e). *Generative AI performance report (Search)*. Search Console Help. Retrieved October 8, 2026,
from https://support.google.com/webmasters/answer/16984139

Google. (2025a). *AI features and your website*. Google Search Central. https://developers.google.com/search/docs/appearance/ai-features

Google. (2025b). *Understanding Core Web Vitals and Google search results*. Google Search Central.
https://developers.google.com/search/docs/appearance/core-web-vitals

Google. (2026a). *Optimizing your website for generative AI features on Google Search*. Google Search Central.
https://developers.google.com/search/docs/fundamentals/ai-optimization-guide

Google. (2026b). *Review snippet (Review, AggregateRating) structured data*. Google Search Central.
https://developers.google.com/search/docs/appearance/structured-data/review-snippet

Google. (2026c). *Spam policies for Google web search*. Google Search Central.
https://developers.google.com/search/docs/essentials/spam-policies

Google. (2026d). *Latest documentation updates*. Google Search Central. https://developers.google.com/search/updates

Hawkins, J. (2023, December 7). *Google just added business hours as a new local pack ranking factor*. Sterling Sky.
https://www.sterlingsky.ca/google-added-a-new-ranking-factor/

Hawkins, J. (2025a, January 7). *Google Search Console advanced reporting: Unlock local SEO insights from Search
Console*. Sterling Sky. https://www.sterlingsky.ca/search-console-tracking-local-pack/

Hawkins, J. (2025b, July 28). *Review recency: Does it impact ranking?* [Case study]. Sterling Sky.
https://www.sterlingsky.ca/google-review-recency-ranking/

Hawkins, J. (2026, September 22). *GBP services: Do services in Google Business Profiles impact ranking?* Sterling Sky.
https://www.sterlingsky.ca/services-in-google-business-profile-impact-ranking/

McKay, C. (2024, March 12). *Perplexity enhances AI search engine with direct Yelp data integration*. Maginative.
https://www.maginative.com/article/perplexity-enhances-ai-search-engine-with-direct-yelp-data-integration/

Microsoft. (2026, February 10). *Introducing AI Performance in Bing Webmaster Tools public preview*. Bing Webmaster Blog.
https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview

Mills, M. (2026, July 23). Exclusive: Yelp partners with ChatGPT to surface reviews. *Axios*.
https://www.axios.com/2026/07/23/yelp-reviews-chatgpt-geo-partnership

Murphy, R. (2026, February 11). *Local consumer review survey 2026*. BrightLocal.
https://www.brightlocal.com/research/local-consumer-review-survey/

Shaw, D. (2025, November 6). *Local search ranking factors 2026*. Whitespark. https://whitespark.ca/local-search-ranking-factors/

United States v. Google LLC, No. 1:20-cv-03010-APM (D.D.C. Aug. 5, 2024) (memorandum opinion).
https://storage.courtlistener.com/recap/gov.uscourts.dcd.223205/gov.uscourts.dcd.223205.1033.0_2.pdf

U.S. Department of Justice. (2025, February 18). *Call with Google engineer HJ Kim* [Exhibit PXR0356, redacted public
version, United States v. Google LLC]. https://www.justice.gov/atr/media/1398871/dl

Washenko, A. (2025, January 9). Perplexity will now show hotel information from TripAdvisor. *Engadget*.
https://www.engadget.com/ai/perplexity-will-now-show-hotel-information-from-tripadvisor-202923788.html
