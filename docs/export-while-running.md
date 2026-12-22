# Export is disabled while a list runs (22 Dec 2026)

**What happened.** A prospect with a 5,000-contact LinkedIn export ran a 12-row list (LinkedIn URL → email).
22 s in, with 1 row done, he clicked Export. `ensureSubscribedForExport()` opened the export wall and
`downloadResults(true)` handed him a 1-row file. The run went on to 6 rows (4 emails) and stopped at the credit wall,
but he had already written to support that the tool "only processed the first row" and "matched zero".
PostHog: 1 case in 60 days (`bulk_results_gated_shown` with `gate_reason` export_* and processed < total).

**Change (validated by ChatGPT, "Oui, déploie", 22 Dec 19:10).**
- `#bulkExportBtn` is disabled during `processBulk()` and reads "Export when done"; `lfSetExportRunning(false)` restores it.
- `downloadResults()` returns early while `isBulkProcessing` (non-preview): alert "Still enriching: X of Y rows done.
  Export once the list finishes." + event `bulk_export_clicked_while_running`.
- Nothing else moves: credit wall, export wall after the run, 5-row preview, annual first.

`tests/export-while-running.test.mjs` pins it.
