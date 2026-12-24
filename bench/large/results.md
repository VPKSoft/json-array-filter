# Results

Written by `npm run bench:large`. Measured on AMD Ryzen 7 9800X3D 8-Core Processor, 62 GB of memory, Node v26.13.0.
Times are medians in milliseconds. The number in brackets is relative to this library, so below 1.0x is faster than it.

| Level | Filter | Conditions |
|---|---|---:|
| 1 | One equality | 1 |
| 2 | Boolean and a nested number range | 3 |
| 3 | List, text and fields up to three levels deep | 5 |
| 4 | Two alternatives with missing data, mixed types and an array | 5 |
| 5 | Four alternatives, most operators, fields up to four levels deep | 17 |
| 6 | One nested comparison that matches almost nothing | 1 |
| 7 | One nested comparison that matches almost everything | 1 |

## 10,000,000 objects

Measured 2026-12-24.

| Matches | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all methods | 2,000,271 | 714,523 | 221,541 | 809,846 | 257,949 | 11,072 | 9,988,968 |

| Libraries where the filter is data or a query string | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 62 (1.0x) | 784 (1.0x) | 1,032 (1.0x) | 943 (1.0x) | 1,897 (1.0x) | 1,612 (1.0x) | 1,777 (1.0x) |
| jsonpath-plus | 2,891 (46.6x) | 4,937 (6.3x) | 6,835 (6.6x) | 9,039 (9.6x) | 15,935 (8.4x) | 4,393 (2.7x) | 7,425 (4.2x) |
| jmespath | 443 (7.1x) | 1,530 (2.0x) | 2,465 (2.4x) | 3,114 (3.3x) | 5,820 (3.1x) | 2,239 (1.4x) | 2,583 (1.5x) |
| sift | 428 (6.9x) | 2,061 (2.6x) | 4,116 (4.0x) | 5,492 (5.8x) | 20,525 (10.8x) | 1,955 (1.2x) | 2,091 (1.2x) |

| Utility libraries with their own matchers and combinators | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 62 (1.0x) | 784 (1.0x) | 1,032 (1.0x) | 943 (1.0x) | 1,897 (1.0x) | 1,612 (1.0x) | 1,777 (1.0x) |
| lodash, matchers | 91.9 (1.5x) | 1,291 (1.6x) | 3,410 (3.3x) | 4,042 (4.3x) | 7,853 (4.1x) | 2,320 (1.4x) | 2,334 (1.3x) |
| es-toolkit, matchers | 710 (11.5x) | 2,195 (2.8x) | 2,292 (2.2x) | 3,063 (3.2x) | 7,406 (3.9x) | 3,923 (2.4x) | 3,835 (2.2x) |
| underscore, matchers | 186 (3.0x) | - | - | - | - | - | - |
| remeda, matchers | 608 (9.8x) | 1,211 (1.5x) | 1,494 (1.4x) | 1,223 (1.3x) | 2,440 (1.3x) | 669 (0.4x) | 800 (0.5x) |
| ramda, matchers | 515 (8.3x) | 1,314 (1.7x) | 1,575 (1.5x) | 1,981 (2.1x) | 5,110 (2.7x) | 2,048 (1.3x) | 1,718 (1.0x) |

| Utility libraries with a handwritten callback | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 62 (1.0x) | 784 (1.0x) | 1,032 (1.0x) | 943 (1.0x) | 1,897 (1.0x) | 1,612 (1.0x) | 1,777 (1.0x) |
| lodash, callback | 89.1 (1.4x) | 303 (0.4x) | 551 (0.5x) | 527 (0.6x) | 694 (0.4x) | 625 (0.4x) | 728 (0.4x) |
| es-toolkit, callback | 60.6 (1.0x) | 150 (0.2x) | 295 (0.3x) | 404 (0.4x) | 645 (0.3x) | 286 (0.2x) | 424 (0.2x) |
| underscore, callback | 84 (1.4x) | 197 (0.3x) | 389 (0.4x) | 461 (0.5x) | 648 (0.3x) | 384 (0.2x) | 763 (0.4x) |
| remeda, callback | 113 (1.8x) | 336 (0.4x) | 578 (0.6x) | 536 (0.6x) | 706 (0.4x) | 719 (0.4x) | 760 (0.4x) |
| ramda, callback | 61.4 (1.0x) | 144 (0.2x) | 296 (0.3x) | 391 (0.4x) | 666 (0.4x) | 300 (0.2x) | 510 (0.3x) |

| Plain JavaScript | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 62 (1.0x) | 784 (1.0x) | 1,032 (1.0x) | 943 (1.0x) | 1,897 (1.0x) | 1,612 (1.0x) | 1,777 (1.0x) |
| Array.prototype.filter | 91.4 (1.5x) | 357 (0.5x) | 561 (0.5x) | 536 (0.6x) | 695 (0.4x) | 882 (0.5x) | 776 (0.4x) |

## 1,000,000 objects

Measured 2026-12-24.

| Matches | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all methods | 200,213 | 71,078 | 22,176 | 81,166 | 25,676 | 1,106 | 998,906 |

| Libraries where the filter is data or a query string | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 4.86 (1.0x) | 85.8 (1.0x) | 110 (1.0x) | 101 (1.0x) | 193 (1.0x) | 226 (1.0x) | 267 (1.0x) |
| jsonpath-plus | 263 (54.1x) | 499 (5.8x) | 669 (6.1x) | 763 (7.6x) | 1,595 (8.3x) | 620 (2.7x) | 767 (2.9x) |
| jmespath | 40.4 (8.3x) | 162 (1.9x) | 243 (2.2x) | 304 (3.0x) | 571 (3.0x) | 254 (1.1x) | 298 (1.1x) |
| sift | 42.6 (8.8x) | 210 (2.4x) | 408 (3.7x) | 530 (5.3x) | 2,072 (10.7x) | 230 (1.0x) | 275 (1.0x) |

| Utility libraries with their own matchers and combinators | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 4.86 (1.0x) | 85.8 (1.0x) | 110 (1.0x) | 101 (1.0x) | 193 (1.0x) | 226 (1.0x) | 267 (1.0x) |
| lodash, matchers | 8.74 (1.8x) | 125 (1.5x) | 320 (2.9x) | 377 (3.7x) | 762 (3.9x) | 292 (1.3x) | 269 (1.0x) |
| es-toolkit, matchers | 62.6 (12.9x) | 208 (2.4x) | 215 (1.9x) | 301 (3.0x) | 733 (3.8x) | 528 (2.3x) | 484 (1.8x) |
| underscore, matchers | 16.5 (3.4x) | - | - | - | - | - | - |
| remeda, matchers | 60.9 (12.5x) | 114 (1.3x) | 146 (1.3x) | 115 (1.1x) | 237 (1.2x) | 87.8 (0.4x) | 91.5 (0.3x) |
| ramda, matchers | 49.7 (10.2x) | 126 (1.5x) | 154 (1.4x) | 202 (2.0x) | 488 (2.5x) | 213 (0.9x) | 220 (0.8x) |

| Utility libraries with a handwritten callback | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 4.86 (1.0x) | 85.8 (1.0x) | 110 (1.0x) | 101 (1.0x) | 193 (1.0x) | 226 (1.0x) | 267 (1.0x) |
| lodash, callback | 8.44 (1.7x) | 31.2 (0.4x) | 51.1 (0.5x) | 52 (0.5x) | 67.1 (0.3x) | 74.9 (0.3x) | 88.4 (0.3x) |
| es-toolkit, callback | 4.65 (1.0x) | 14.7 (0.2x) | 26.6 (0.2x) | 42 (0.4x) | 58.5 (0.3x) | 40.2 (0.2x) | 52.1 (0.2x) |
| underscore, callback | 7.04 (1.4x) | 16.5 (0.2x) | 35.6 (0.3x) | 45.4 (0.5x) | 64.2 (0.3x) | 44.4 (0.2x) | 99.2 (0.4x) |
| remeda, callback | 7.89 (1.6x) | 43.3 (0.5x) | 54.1 (0.5x) | 53 (0.5x) | 70.6 (0.4x) | 83.1 (0.4x) | 86.3 (0.3x) |
| ramda, callback | 4.87 (1.0x) | 12.2 (0.1x) | 25.4 (0.2x) | 37.6 (0.4x) | 60.3 (0.3x) | 37.3 (0.2x) | 46.5 (0.2x) |

| Plain JavaScript | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 4.86 (1.0x) | 85.8 (1.0x) | 110 (1.0x) | 101 (1.0x) | 193 (1.0x) | 226 (1.0x) | 267 (1.0x) |
| Array.prototype.filter | 8.42 (1.7x) | 34.4 (0.4x) | 52.6 (0.5x) | 58 (0.6x) | 71.3 (0.4x) | 62.8 (0.3x) | 112 (0.4x) |

## 100,000 objects

Measured 2026-12-24.

| Matches | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all methods | 19,951 | 7,025 | 2,272 | 8,134 | 2,589 | 119 | 99,907 |

| Libraries where the filter is data or a query string | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.282 (1.0x) | 2.45 (1.0x) | 3.5 (1.0x) | 3.64 (1.0x) | 11.7 (1.0x) | 6.4 (1.0x) | 6.44 (1.0x) |
| jsonpath-plus | 27.1 (96.1x) | 46.8 (19.1x) | 62.4 (17.9x) | 75.3 (20.7x) | 152 (13.0x) | 42.7 (6.7x) | 55.1 (8.5x) |
| jmespath | 3.76 (13.3x) | 10.1 (4.1x) | 16 (4.6x) | 21.2 (5.8x) | 59.1 (5.0x) | 12.7 (2.0x) | 17.1 (2.7x) |
| sift | 3.64 (12.9x) | 11.6 (4.7x) | 37.9 (10.8x) | 53.5 (14.7x) | 212 (18.1x) | 8.52 (1.3x) | 10.4 (1.6x) |

| Utility libraries with their own matchers and combinators | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.282 (1.0x) | 2.45 (1.0x) | 3.5 (1.0x) | 3.64 (1.0x) | 11.7 (1.0x) | 6.4 (1.0x) | 6.44 (1.0x) |
| lodash, matchers | 0.719 (2.5x) | 6.18 (2.5x) | 28 (8.0x) | 40.9 (11.2x) | 75.3 (6.4x) | 12.6 (2.0x) | 12.1 (1.9x) |
| es-toolkit, matchers | 5.86 (20.7x) | 16.1 (6.5x) | 11.9 (3.4x) | 26.4 (7.2x) | 68.3 (5.8x) | 30.6 (4.8x) | 25.1 (3.9x) |
| underscore, matchers | 1.45 (5.1x) | - | - | - | - | - | - |
| remeda, matchers | 5.13 (18.2x) | 7 (2.9x) | 6.98 (2.0x) | 5.24 (1.4x) | 18.9 (1.6x) | 1.3 (0.2x) | 2.11 (0.3x) |
| ramda, matchers | 4.71 (16.7x) | 7.2 (2.9x) | 7.38 (2.1x) | 11.6 (3.2x) | 44.7 (3.8x) | 5.57 (0.9x) | 5.84 (0.9x) |

| Utility libraries with a handwritten callback | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.282 (1.0x) | 2.45 (1.0x) | 3.5 (1.0x) | 3.64 (1.0x) | 11.7 (1.0x) | 6.4 (1.0x) | 6.44 (1.0x) |
| lodash, callback | 0.614 (2.2x) | 1.05 (0.4x) | 1.24 (0.4x) | 1.69 (0.5x) | 2.64 (0.2x) | 1.36 (0.2x) | 1.9 (0.3x) |
| es-toolkit, callback | 0.254 (0.9x) | 0.633 (0.3x) | 0.904 (0.3x) | 1.35 (0.4x) | 2.38 (0.2x) | 0.577 (0.1x) | 1.07 (0.2x) |
| underscore, callback | 0.434 (1.5x) | 0.709 (0.3x) | 0.975 (0.3x) | 1.46 (0.4x) | 2.45 (0.2x) | 0.674 (0.1x) | 1.99 (0.3x) |
| remeda, callback | 0.728 (2.6x) | 1.05 (0.4x) | 1.3 (0.4x) | 1.89 (0.5x) | 2.79 (0.2x) | 1.39 (0.2x) | 1.82 (0.3x) |
| ramda, callback | 0.274 (1.0x) | 0.639 (0.3x) | 0.859 (0.2x) | 1.45 (0.4x) | 2.42 (0.2x) | 0.745 (0.1x) | 1.22 (0.2x) |

| Plain JavaScript | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.282 (1.0x) | 2.45 (1.0x) | 3.5 (1.0x) | 3.64 (1.0x) | 11.7 (1.0x) | 6.4 (1.0x) | 6.44 (1.0x) |
| Array.prototype.filter | 0.648 (2.3x) | 1.14 (0.5x) | 1.39 (0.4x) | 1.71 (0.5x) | 2.67 (0.2x) | 1.4 (0.2x) | 1.93 (0.3x) |

## 10,000 objects

Measured 2026-12-24.

| Matches | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all methods | 1,987 | 719 | 239 | 822 | 228 | 18 | 9,986 |

| Libraries where the filter is data or a query string | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.0206 (1.0x) | 0.227 (1.0x) | 0.305 (1.0x) | 0.32 (1.0x) | 1.41 (1.0x) | 0.438 (1.0x) | 0.436 (1.0x) |
| jsonpath-plus | 2.76 (133.9x) | 4.08 (18.0x) | 5.6 (18.4x) | 6.44 (20.1x) | 22 (15.7x) | 2.94 (6.7x) | 4.59 (10.5x) |
| jmespath | 0.391 (19.0x) | 0.968 (4.3x) | 1.6 (5.2x) | 2.06 (6.4x) | 7.74 (5.5x) | 0.796 (1.8x) | 0.928 (2.1x) |
| sift | 0.352 (17.1x) | 1.12 (4.9x) | 3.64 (11.9x) | 4.84 (15.1x) | 30.6 (21.8x) | 0.681 (1.6x) | 0.709 (1.6x) |

| Utility libraries with their own matchers and combinators | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.0206 (1.0x) | 0.227 (1.0x) | 0.305 (1.0x) | 0.32 (1.0x) | 1.41 (1.0x) | 0.438 (1.0x) | 0.436 (1.0x) |
| lodash, matchers | 0.0683 (3.3x) | 0.568 (2.5x) | 2.12 (7.0x) | 2.77 (8.6x) | 10.1 (7.2x) | 0.822 (1.9x) | 0.928 (2.1x) |
| es-toolkit, matchers | 0.548 (26.6x) | 1.45 (6.4x) | 1.14 (3.8x) | 1.82 (5.7x) | 8.36 (5.9x) | 1.85 (4.2x) | 1.9 (4.4x) |
| underscore, matchers | 0.15 (7.3x) | - | - | - | - | - | - |
| remeda, matchers | 0.494 (24.0x) | 0.668 (2.9x) | 0.673 (2.2x) | 0.484 (1.5x) | 2.46 (1.7x) | 0.094 (0.2x) | 0.127 (0.3x) |
| ramda, matchers | 0.426 (20.7x) | 0.696 (3.1x) | 0.687 (2.3x) | 1.08 (3.4x) | 6.43 (4.6x) | 0.398 (0.9x) | 0.43 (1.0x) |

| Utility libraries with a handwritten callback | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.0206 (1.0x) | 0.227 (1.0x) | 0.305 (1.0x) | 0.32 (1.0x) | 1.41 (1.0x) | 0.438 (1.0x) | 0.436 (1.0x) |
| lodash, callback | 0.0584 (2.8x) | 0.0783 (0.3x) | 0.071 (0.2x) | 0.116 (0.4x) | 0.32 (0.2x) | 0.0889 (0.2x) | 0.114 (0.3x) |
| es-toolkit, callback | 0.0153 (0.7x) | 0.0241 (0.1x) | 0.03 (0.1x) | 0.0709 (0.2x) | 0.261 (0.2x) | 0.0471 (0.1x) | 0.0558 (0.1x) |
| underscore, callback | 0.0721 (3.5x) | 0.0694 (0.3x) | 0.0879 (0.3x) | 0.13 (0.4x) | 0.282 (0.2x) | 0.105 (0.2x) | 0.177 (0.4x) |
| remeda, callback | 0.061 (3.0x) | 0.0733 (0.3x) | 0.0677 (0.2x) | 0.121 (0.4x) | 0.284 (0.2x) | 0.0914 (0.2x) | 0.129 (0.3x) |
| ramda, callback | 0.0155 (0.8x) | 0.0162 (0.1x) | 0.0305 (0.1x) | 0.0608 (0.2x) | 0.265 (0.2x) | 0.0417 (0.1x) | 0.0724 (0.2x) |

| Plain JavaScript | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.0206 (1.0x) | 0.227 (1.0x) | 0.305 (1.0x) | 0.32 (1.0x) | 1.41 (1.0x) | 0.438 (1.0x) | 0.436 (1.0x) |
| Array.prototype.filter | 0.0615 (3.0x) | 0.0674 (0.3x) | 0.0821 (0.3x) | 0.121 (0.4x) | 0.201 (0.1x) | 0.096 (0.2x) | 0.127 (0.3x) |
