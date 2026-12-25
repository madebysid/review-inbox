# Review Inbox

[Try a sample store](https://madebysid.github.io/review-inbox/) · [Example CSV](example.csv)

A store operator has 500 reviews and one meeting with the fulfilment team. Which complaints recur? Which product is affected? Which comments support a change?

Load a UTF-8 CSV from your review provider, filter by product and inspect the comments behind each issue. Reassign a comment if the suggestion is wrong. Export the filtered low ratings, counts and suggested checks to share with your team. Check the export for personal details before sharing.

## Input

Use comma-separated fields with headers. Include rating (integer 1 to 5), body (review text) and optionally product. Also recognizes review_body, review_text, stars, product_handle, SKU and other common aliases. Limit 3 MB or 10,000 reviews. The example has 12 reviews, of which 9 enter the queue and 4 mention sizing.

## Method and limitations

- Runs locally in a browser. No store credentials, API key, external scripts, uploads or saved history. Closing or reloading clears edits.
- A rating of 1–3 enters the queue. A word-overlap score gives more weight to words specific to a topic and normalizes by vocabulary size. Unmatched reviews go to Needs review.
- English only. One label per review. Negation, sarcasm and multiple complaints can lead to wrong assignments. Counts reflect rows, including duplicates, without adjusting for sales volume. Recheck the original text.
- This is a standalone CSV tool. It does not install on Shopify, change orders or send customer messages.

Open index.html directly. Run `node test.cjs` to test parsing, matching and export. No dependencies.

## Inspiration

The [Awesome LLM Apps collection](https://github.com/Shubhamsaboo/awesome-llm-apps) inspired a focused workflow for CSV data. [Unwind AI’s coverage of personal agents](https://www.theunwindai.com/p/meta-s-new-personal-agent-is-free-up-to-100m-tokens-per-week) inspired the review step. The code here is original and uses no language model.

MIT license.
