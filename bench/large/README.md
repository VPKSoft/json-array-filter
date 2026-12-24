# Comparison with popular libraries

Filters 10,000, 100,000, 1 million and 10 million objects at seven levels of difficulty. **[The results](results.md)** are written by the benchmark, and the raw numbers with ranges and run counts are in the [results](results) folder. All methods returned the same rows in the same order.

## What the results show

- Against libraries where the filter is data (jsonpath-plus, jmespath and sift), this library is the fastest in every case. The margin is small, at 1 million objects almost nothing, when the filter is a single comparison on a deeply nested field (levels 6 and 7).
- Against the matchers of the utility libraries, it is the fastest on levels 1 to 5. On levels 6 and 7 Remeda takes 0.2 to 0.5 times as long and Ramda about the same time. Remeda has no path matchers, so nested fields are read with small handwritten functions, which helps its times.
- A handwritten callback is faster on every level except the first.
- The size matters: with 10 million objects, which are much larger than the processor's cache, the relative differences between the methods are mostly smaller than with 10,000 or 100,000.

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
- Levels 6 and 7 are the same filter with another limit, so only the number of matches differs: about 0.1 % and 99.9 %.
- No filter looks inside the array of objects, because this library does not support that.
- "Matchers" means functions such as `_.overEvery`, `_.matches` and `_.conforms` in lodash, or `R.where` and `R.allPass` in Ramda. Underscore only matches top-level values, so it has just level 1.
- Every method, level and size runs in a process of its own: 15 warm-up runs on up to 100,000 rows, one on all rows, then 3 to 9 timed runs. Up to 1 million rows there is another half second of warm-up, and each timing repeats the filter until it takes about 20 ms. Real programs that use many different filters in one process can be slower.
- jsonpath-plus uses its default "safe" evaluation. jsonpath-plus and jmespath parse their query on every call, which is included in the times.

## Commands

- `npm run bench:large` runs everything. It takes about 70 minutes and uses 10 to 15 GB of memory.
- `npm run bench:large -- 100000` runs one size.
- `npm run bench:large -- 10000000 sift 5` runs one size, the methods with "sift" in their name and level 5. New results replace the old ones, the others stay.
