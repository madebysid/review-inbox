# Customer Review Classifier

[Open Customer Review Classifier](https://madebysid.github.io/review-inbox/) · [Download a sample CSV](https://madebysid.github.io/review-inbox/example.csv)

Find which customer complaints recur, read the original comments and download a list of suggested checks for your team. No account, API key or email connection required.

## Try it in 30 seconds

Open the demo and select **Delivery** under **Issues by frequency**. The number 2 means two sample reviews mention delivery. Read both, then use the **Topic** dropdown on a comment to move it to another group. The counts update immediately. Select **Download issues CSV** to see the report.

## Use your own data

Choose **one** way to replace the sample.

| Where your feedback lives | What to do |
| --- | --- |
| Shopify review app or another review provider | Export the **reviews** as a UTF-8 CSV from your review app. Select **Choose CSV file** and open the file. An orders export alone has no review text. |
| Excel or Google Sheets | Select the review cells **including the header row** and copy them. Choose **Paste spreadsheet**, paste, then **Group issues**. To use a file instead, save as CSV UTF-8. Direct .xlsx imports are unsupported. |
| Gmail, Outlook or support tickets | Copy only complaint text, one complaint per line. Remove names, signatures and order numbers. Choose **Paste complaints**, paste, then **Group issues**. Every nonempty line counts as one unrated complaint. |

The page never signs into your inbox, syncs with a store or sends a message. Each import replaces the previous dataset.

### Spreadsheet layout

| rating | body | product |
| --- | --- | --- |
| 2 | The sleeves are too short. | Linen shirt |
| 1 | Delivery took three weeks. | Canvas tote |
| 5 | Love the fabric. | Canvas tote |

Use **rating** (whole number 1 to 5) and **body** (review text). **Product** is optional. Common alternatives include stars, review_body, review_text, product_handle and SKU. Limit 3 MB and 10,000 rows. Invalid rows are skipped and counted.

## Decide what to fix

1. Filter by product if available. For rated data, only 1–3 star reviews enter the issue list. The example above puts two reviews in the queue.
2. Select an issue to inspect its comments. Read the suggested check and correct any mismatches using **Topic**. For example, if several people mention a short sleeve, compare actual garment measurements with the size chart.
3. Select **Download issues CSV**. The file includes all topics for the filtered products, counts, suggested checks and original comments. Open it in Excel or Sheets and assign follow-ups. Check for personal details before sharing.

## Privacy and limitations

Processing happens in your browser. Refreshing or replacing the data clears edits. Download the report first if you need to keep them.

English keyword matching assigns one topic per comment. Unmatched comments go to **Needs review**. Negation and comments about several issues can cause mistakes. Counts include duplicate rows and do not account for sales volume.

## Run locally

Open `index.html` in a browser. Run `node test.cjs` to test the parser, grouping and export. No dependencies.

[MIT license](LICENSE)
