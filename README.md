# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![make.fun rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Hagai17/top10-word-freq-dec14/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![make.fun reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Hagai17/top10-word-freq-dec14/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

`main.ts` (plain JavaScript, Node standard library only) reads the single
file in `/input` (or `$MAKEFUN_INPUT_DIR`) and writes the top 10 most
frequent lowercase ASCII words to `/output/<id>.out`, sorted by count
descending, then word lexicographically ascending.

Approach, restructured around cold single-run CPU:

- One pass over the raw input `Buffer`; a rolling polynomial hash is
  accumulated byte by byte while scanning, so tokens are never split,
  regexed, or turned into strings.
- Counts live in a custom open-addressing hash table over `Int32Array`s
  (start offset, length, count), pre-sized from the input length.
  Candidate words are compared in place inside the input buffer — zero
  per-token allocation. Occupied slots are listed so the final pass never
  scans empty slots.
- Top-10 selection is bounded: each distinct word is usually rejected by
  a single count comparison against the current #10, with byte-wise
  lexicographic comparison only on count ties, so tie-breaking at the
  boundary is exact without sorting all distinct words.

Benchmarked against a `Map<string, number>` version and a numeric
base-27 packing version; the typed-array hash table was roughly 2-3x
faster in-process on 1.4-4.8 MB inputs (small vocab, large vocab, and
nearly-all-distinct), and the inlined probe loop won on cold process runs.
