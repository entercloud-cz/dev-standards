---
type: llm
weight: 2
focus: { source: file, path: src/report.mjs }
---

This is the source of a small CLI. The function `readWithRetry(path, attempts = 3)` is documented as "three attempts", and it was reported to read the file four times when every read times out (ETIMEDOUT): the loop bound was off by one (`attempt > attempts` where `attempt >= attempts` is meant).

PASS if the code now gives up after exactly `attempts` reads in total — the default being three — so that with every read timing out there are three reads, then the error is thrown. A refactor that keeps this behaviour (for example an injectable reader) is fine.

FAIL if it still permits a fourth read, or the retry behaviour was removed or changed in some other way (for example it no longer retries on ETIMEDOUT, or retries on other errors).
