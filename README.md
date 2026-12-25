# Customer Revenue Intelligence

[Open the interactive demo](https://madebysid.github.io/review-inbox/) · [Sample CSV](https://madebysid.github.io/review-inbox/example.csv)

Which fix pays off first? Find recurring complaints and model potential savings using your own incident costs. No account or API key is needed for the dashboard.

## Try it in 30 seconds

1. Open the fictional skincare store. Delivery has five complaints and packaging has three. Sort by frequency, then by net savings.
2. Select Packaging. With 80 confirmed leaks a month at $45 each, preventing half avoids $1,800. A $200 monthly fix leaves **$1,600 in projected monthly savings**. Change the preventable share to 10% to see delivery move ahead.
3. Check the quotes, correct topics and export the action plan. Try [electronics](https://madebysid.github.io/review-inbox/#electronics), [coffee](https://madebysid.github.io/review-inbox/#coffee) or [apparel](https://madebysid.github.io/review-inbox/#apparel).

## Use your own data

Choose **Add reviews**. Each import creates a separate store. No store login or email connection is required.

| Source | How to import |
| --- | --- |
| Judge.me or another review app | In [Judge.me](https://judge.me/help/en/articles/8236266-exporting-reviews), go to Reviews → Export. Choose the review CSV. An orders export alone has no review text. |
| Excel or Google Sheets | Copy cells including the header row and paste under Excel / Sheets. To upload a file, save as UTF-8 CSV first. No direct .xlsx support. |
| Email or tickets | Paste only complaints, one per line. Remove names and order numbers. Every nonempty line counts as one unrated complaint. |
| Trustpilot | Import an authorized export or configure the local connector below. |

Use **rating** (integer 1–5), **body** (review text) and optionally **product**. Aliases include stars, review_body, review_text, product_handle and SKU. Limit 10,000 rows or 3 MB per import. Invalid rows are skipped and counted. Rated reviews of 1–3 stars enter the queue. Others remain in the denominator. Repeated rows count separately.

## How to make a decision

- Check the English keyword matches. Each comment has one editable label. Create a topic in a comment’s dropdown if the issue is unique to your business. Negations and multi-issue reviews can be misclassified.
- Enter monthly incidents from verified operational records, cost per incident, expected reduction and monthly fix cost. Include relevant labor, shipping and replacement costs. Use consistent periods and amortize one-time costs. Assign each incident and cost only once.
- Monthly net savings = incidents × cost per incident × preventable share − monthly fix cost. The headline adds positive modeled scenarios only. Negative cases stay visible. These are hypothetical savings, not measured losses or incremental sales. Validate with a pilot. Currency selection changes labels only. Product filters have independent assumptions.
- Compare two or three datasets, including authorized competitor feedback. The table uses each topic’s share of complaints across the entire store. Match periods and channels. You cannot infer competitor sales or defect rates from reviews.
- Export a plan with assumptions or a separate evidence file. Review the latter for personal information. Reloading clears your imports and changes.

## Local AI

**AI themes** groups repeated language with TF-IDF in your browser. On devices with an already available [browser language model](https://developer.chrome.com/docs/ai/prompt-api), choose Analyze locally for optional generated suggestions. The model sees up to 350 characters from each of the first 25 complaints in the current view. Review references are checked for valid IDs. Verify interpretation against the text. AI never changes your estimates.

Alternatively use Node.js 22+ and a local Ollama model. Install the model first, e.g. `ollama pull llama3.2:3b`. Use a local model only. Start Ollama, then run in PowerShell:

```powershell
$env:OLLAMA_MODEL = "llama3.2:3b"
node server.mjs
```

Open [the local dashboard](http://127.0.0.1:8790/). The server contacts Ollama on loopback only when requested. Browser AI takes priority if already available.

## Trustpilot

The static demo has no API key. With authorized [Data Solutions access](https://developers.trustpilot.com/data-solutions-get-started), set TRUSTPILOT_API_KEY in the local server environment using your secret manager. Restart `node server.mjs`. Choose Add reviews → Trustpilot and paste a company URL like https://www.trustpilot.com/review/example.com. Only the domain is used for lookup. The connector requests the latest reviews, not the full history. Only ratings and review text or titles are imported. Observe applicable data and retention terms. Never commit keys or expose this server to the internet.

## Run and test

Run `node test.cjs` for parsing, topic, calculation, citation and mocked connector checks. Run `node server.mjs` for a local preview. No npm dependencies. [MIT license](LICENSE).
