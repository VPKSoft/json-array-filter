# Comparison on 10 million objects

Measured 2026-12-24 on AMD Ryzen 7 9800X3D 8-Core Processor, 62 GB of memory, Node v26.13.0. Times are medians in milliseconds, and below 1.0x is faster than this library. All methods returned the same rows in the same order. The raw numbers, with ranges and run counts, are in [results/10000000.json](results/10000000.json).

| Level | Filter | Conditions | Matches |
|---|---|---:|---:|
| 1 | One equality | 1 | 2,000,271 |
| 2 | Boolean and a nested number range | 3 | 714,523 |
| 3 | List, text and fields up to three levels deep | 5 | 221,541 |
| 4 | Two alternatives with missing data, mixed types and an array | 5 | 809,846 |
| 5 | Four alternatives, most operators, fields up to four levels deep | 17 | 257,949 |

## Filters written as data

The same kind of tool as this library: the filter is an object or a string that can be stored or sent.

| ms (relative to this library) | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 |
|---|---:|---:|---:|---:|---:|
| **json-array-filter (this library)** | 62 (1.0x) | 784 (1.0x) | 1,032 (1.0x) | 943 (1.0x) | 1,897 (1.0x) |
| jsonpath-plus | 2,891 (46.6x) | 4,937 (6.3x) | 6,835 (6.6x) | 9,039 (9.6x) | 15,935 (8.4x) |
| jmespath | 443 (7.1x) | 1,530 (2.0x) | 2,465 (2.4x) | 3,114 (3.3x) | 5,820 (3.1x) |
| sift | 428 (6.9x) | 2,061 (2.6x) | 4,116 (4.0x) | 5,492 (5.8x) | 20,525 (10.8x) |

## Matchers and combinators of the utility libraries

For example `_.overEvery`, `_.matches` and `_.conforms` in lodash, or `R.where` and `R.allPass` in Ramda. Underscore only matches top-level values, so it has just level 1. Remeda has no path matchers, so nested fields are read with small handwritten functions, which helps its times.

| ms (relative to this library) | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 |
|---|---:|---:|---:|---:|---:|
| **json-array-filter (this library)** | 62 (1.0x) | 784 (1.0x) | 1,032 (1.0x) | 943 (1.0x) | 1,897 (1.0x) |
| lodash, matchers | 92 (1.5x) | 1,291 (1.6x) | 3,410 (3.3x) | 4,042 (4.3x) | 7,853 (4.1x) |
| es-toolkit, matchers | 710 (11.5x) | 2,195 (2.8x) | 2,292 (2.2x) | 3,063 (3.2x) | 7,406 (3.9x) |
| underscore, matchers | 186 (3.0x) | - | - | - | - |
| remeda, matchers | 608 (9.8x) | 1,211 (1.5x) | 1,494 (1.4x) | 1,223 (1.3x) | 2,440 (1.3x) |
| ramda, matchers | 515 (8.3x) | 1,314 (1.7x) | 1,575 (1.5x) | 1,981 (2.1x) | 5,110 (2.7x) |

## Handwritten callbacks

The condition is ordinary JavaScript, and the library only runs the loop.

| ms (relative to this library) | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 |
|---|---:|---:|---:|---:|---:|
| **json-array-filter (this library)** | 62 (1.0x) | 784 (1.0x) | 1,032 (1.0x) | 943 (1.0x) | 1,897 (1.0x) |
| Array.prototype.filter | 91 (1.5x) | 357 (0.5x) | 561 (0.5x) | 536 (0.6x) | 695 (0.4x) |
| lodash, callback | 89 (1.4x) | 303 (0.4x) | 551 (0.5x) | 527 (0.6x) | 694 (0.4x) |
| es-toolkit, callback | 61 (1.0x) | 150 (0.2x) | 295 (0.3x) | 404 (0.4x) | 645 (0.3x) |
| underscore, callback | 84 (1.4x) | 197 (0.3x) | 389 (0.4x) | 461 (0.5x) | 648 (0.3x) |
| remeda, callback | 113 (1.8x) | 336 (0.4x) | 578 (0.6x) | 536 (0.6x) | 706 (0.4x) |
| ramda, callback | 61 (1.0x) | 144 (0.2x) | 296 (0.3x) | 391 (0.4x) | 666 (0.4x) |

## Libraries

The five general libraries with the most npm downloads that filter a plain array of objects, and the three most downloaded query libraries tested here. Weekly downloads for 16 to 22 December 2026:

| Library | Version | Downloads |
|---|---|---:|
| lodash | 4.18.1 | 214.9 M |
| es-toolkit (`es-toolkit/compat`, as the main entry has no `filter`) | 1.54.0 | 99.0 M |
| underscore | 1.13.9 | 48.9 M |
| remeda | 2.62.4 | 18.9 M |
| ramda | 0.33.0 | 17.8 M |
| jsonpath-plus | 11.3.0 | 18.8 M |
| jmespath | 0.16.0 | 12.5 M |
| sift | 17.1.4 | 9.1 M |

Left out although they have more downloads than some of these: lodash-es (the same code as lodash), rxjs (streams), immutable (its own collections), effect (an application framework) and fuse.js (fuzzy search). Most npm downloads come from other packages' dependencies, so they do not show how many people chose a library.

## Method

- The rows have nested objects, missing and null parts, a field with mixed types, an array of strings and an array of objects. They are deterministic and parsed from JSON.
- No filter looks inside the array of objects, because this library does not support that.
- Every method and level runs in a process of its own: 15 warm-up runs on 100,000 rows, one on all rows, then 3 to 9 timed runs. Real programs that use many different filters in one process can be slower.
- jsonpath-plus uses its default "safe" evaluation. jsonpath-plus and jmespath parse their query on every call, which is negligible at this size.

Run it with `npm run bench:large`. It takes about 45 minutes and uses 10 to 15 GB of memory. `npm run bench:large -- 100000` is a quick check with fewer rows.
