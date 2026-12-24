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
| **json-array-filter** | 63.9 (1.0x) | 232 (1.0x) | 999 (1.0x) | 926 (1.0x) | 1,900 (1.0x) | 393 (1.0x) | 556 (1.0x) |
| jsonpath-plus | 2,891 (45.3x) | 4,937 (21.3x) | 6,835 (6.8x) | 9,039 (9.8x) | 15,935 (8.4x) | 4,393 (11.2x) | 7,425 (13.4x) |
| jmespath | 443 (6.9x) | 1,530 (6.6x) | 2,465 (2.5x) | 3,114 (3.4x) | 5,820 (3.1x) | 2,239 (5.7x) | 2,583 (4.6x) |
| sift | 428 (6.7x) | 2,061 (8.9x) | 4,116 (4.1x) | 5,492 (5.9x) | 20,525 (10.8x) | 1,955 (5.0x) | 2,091 (3.8x) |

| Utility libraries with their own matchers and combinators | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 63.9 (1.0x) | 232 (1.0x) | 999 (1.0x) | 926 (1.0x) | 1,900 (1.0x) | 393 (1.0x) | 556 (1.0x) |
| lodash, matchers | 91.9 (1.4x) | 1,291 (5.6x) | 3,410 (3.4x) | 4,042 (4.4x) | 7,853 (4.1x) | 2,320 (5.9x) | 2,334 (4.2x) |
| es-toolkit, matchers | 710 (11.1x) | 2,195 (9.5x) | 2,292 (2.3x) | 3,063 (3.3x) | 7,406 (3.9x) | 3,923 (10.0x) | 3,835 (6.9x) |
| underscore, matchers | 186 (2.9x) | - | - | - | - | - | - |
| remeda, matchers | 608 (9.5x) | 1,211 (5.2x) | 1,494 (1.5x) | 1,223 (1.3x) | 2,440 (1.3x) | 669 (1.7x) | 800 (1.4x) |
| ramda, matchers | 515 (8.1x) | 1,314 (5.7x) | 1,575 (1.6x) | 1,981 (2.1x) | 5,110 (2.7x) | 2,048 (5.2x) | 1,718 (3.1x) |

| Utility libraries with a handwritten callback | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 63.9 (1.0x) | 232 (1.0x) | 999 (1.0x) | 926 (1.0x) | 1,900 (1.0x) | 393 (1.0x) | 556 (1.0x) |
| lodash, callback | 89.1 (1.4x) | 303 (1.3x) | 551 (0.6x) | 527 (0.6x) | 694 (0.4x) | 625 (1.6x) | 728 (1.3x) |
| es-toolkit, callback | 60.6 (0.9x) | 150 (0.6x) | 295 (0.3x) | 404 (0.4x) | 645 (0.3x) | 286 (0.7x) | 424 (0.8x) |
| underscore, callback | 84 (1.3x) | 197 (0.9x) | 389 (0.4x) | 461 (0.5x) | 648 (0.3x) | 384 (1.0x) | 763 (1.4x) |
| remeda, callback | 113 (1.8x) | 336 (1.5x) | 578 (0.6x) | 536 (0.6x) | 706 (0.4x) | 719 (1.8x) | 760 (1.4x) |
| ramda, callback | 61.4 (1.0x) | 144 (0.6x) | 296 (0.3x) | 391 (0.4x) | 666 (0.4x) | 300 (0.8x) | 510 (0.9x) |

| Plain JavaScript | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 63.9 (1.0x) | 232 (1.0x) | 999 (1.0x) | 926 (1.0x) | 1,900 (1.0x) | 393 (1.0x) | 556 (1.0x) |
| Array.prototype.filter | 91.4 (1.4x) | 357 (1.5x) | 561 (0.6x) | 536 (0.6x) | 695 (0.4x) | 882 (2.2x) | 776 (1.4x) |

## 1,000,000 objects

Measured 2026-12-24.

| Matches | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all methods | 200,213 | 71,078 | 22,176 | 81,166 | 25,676 | 1,106 | 998,906 |

| Libraries where the filter is data or a query string | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 4.69 (1.0x) | 19.5 (1.0x) | 103 (1.0x) | 95.8 (1.0x) | 201 (1.0x) | 37.4 (1.0x) | 47.7 (1.0x) |
| jsonpath-plus | 263 (56.0x) | 499 (25.5x) | 669 (6.5x) | 763 (8.0x) | 1,595 (7.9x) | 620 (16.6x) | 767 (16.1x) |
| jmespath | 40.4 (8.6x) | 162 (8.3x) | 243 (2.4x) | 304 (3.2x) | 571 (2.8x) | 254 (6.8x) | 298 (6.2x) |
| sift | 42.6 (9.1x) | 210 (10.7x) | 408 (4.0x) | 530 (5.5x) | 2,072 (10.3x) | 230 (6.1x) | 275 (5.8x) |

| Utility libraries with their own matchers and combinators | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 4.69 (1.0x) | 19.5 (1.0x) | 103 (1.0x) | 95.8 (1.0x) | 201 (1.0x) | 37.4 (1.0x) | 47.7 (1.0x) |
| lodash, matchers | 8.74 (1.9x) | 125 (6.4x) | 320 (3.1x) | 377 (3.9x) | 762 (3.8x) | 292 (7.8x) | 269 (5.6x) |
| es-toolkit, matchers | 62.6 (13.3x) | 208 (10.7x) | 215 (2.1x) | 301 (3.1x) | 733 (3.6x) | 528 (14.1x) | 484 (10.1x) |
| underscore, matchers | 16.5 (3.5x) | - | - | - | - | - | - |
| remeda, matchers | 60.9 (13.0x) | 114 (5.8x) | 146 (1.4x) | 115 (1.2x) | 237 (1.2x) | 87.8 (2.3x) | 91.5 (1.9x) |
| ramda, matchers | 49.7 (10.6x) | 126 (6.4x) | 154 (1.5x) | 202 (2.1x) | 488 (2.4x) | 213 (5.7x) | 220 (4.6x) |

| Utility libraries with a handwritten callback | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 4.69 (1.0x) | 19.5 (1.0x) | 103 (1.0x) | 95.8 (1.0x) | 201 (1.0x) | 37.4 (1.0x) | 47.7 (1.0x) |
| lodash, callback | 8.44 (1.8x) | 31.2 (1.6x) | 51.1 (0.5x) | 52 (0.5x) | 67.1 (0.3x) | 74.9 (2.0x) | 88.4 (1.9x) |
| es-toolkit, callback | 4.65 (1.0x) | 14.7 (0.8x) | 26.6 (0.3x) | 42 (0.4x) | 58.5 (0.3x) | 40.2 (1.1x) | 52.1 (1.1x) |
| underscore, callback | 7.04 (1.5x) | 16.5 (0.8x) | 35.6 (0.3x) | 45.4 (0.5x) | 64.2 (0.3x) | 44.4 (1.2x) | 99.2 (2.1x) |
| remeda, callback | 7.89 (1.7x) | 43.3 (2.2x) | 54.1 (0.5x) | 53 (0.6x) | 70.6 (0.4x) | 83.1 (2.2x) | 86.3 (1.8x) |
| ramda, callback | 4.87 (1.0x) | 12.2 (0.6x) | 25.4 (0.2x) | 37.6 (0.4x) | 60.3 (0.3x) | 37.3 (1.0x) | 46.5 (1.0x) |

| Plain JavaScript | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 4.69 (1.0x) | 19.5 (1.0x) | 103 (1.0x) | 95.8 (1.0x) | 201 (1.0x) | 37.4 (1.0x) | 47.7 (1.0x) |
| Array.prototype.filter | 8.42 (1.8x) | 34.4 (1.8x) | 52.6 (0.5x) | 58 (0.6x) | 71.3 (0.4x) | 62.8 (1.7x) | 112 (2.4x) |

## 100,000 objects

Measured 2026-12-24.

| Matches | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all methods | 19,951 | 7,025 | 2,272 | 8,134 | 2,589 | 119 | 99,907 |

| Libraries where the filter is data or a query string | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.319 (1.0x) | 0.733 (1.0x) | 3.26 (1.0x) | 3.74 (1.0x) | 13.7 (1.0x) | 0.951 (1.0x) | 1.44 (1.0x) |
| jsonpath-plus | 27.1 (85.0x) | 46.8 (63.8x) | 62.4 (19.1x) | 75.3 (20.1x) | 152 (11.1x) | 42.7 (44.9x) | 55.1 (38.3x) |
| jmespath | 3.76 (11.8x) | 10.1 (13.7x) | 16 (4.9x) | 21.2 (5.7x) | 59.1 (4.3x) | 12.7 (13.3x) | 17.1 (11.9x) |
| sift | 3.64 (11.4x) | 11.6 (15.8x) | 37.9 (11.6x) | 53.5 (14.3x) | 212 (15.5x) | 8.52 (9.0x) | 10.4 (7.2x) |

| Utility libraries with their own matchers and combinators | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.319 (1.0x) | 0.733 (1.0x) | 3.26 (1.0x) | 3.74 (1.0x) | 13.7 (1.0x) | 0.951 (1.0x) | 1.44 (1.0x) |
| lodash, matchers | 0.719 (2.3x) | 6.18 (8.4x) | 28 (8.6x) | 40.9 (10.9x) | 75.3 (5.5x) | 12.6 (13.3x) | 12.1 (8.4x) |
| es-toolkit, matchers | 5.86 (18.3x) | 16.1 (21.9x) | 11.9 (3.6x) | 26.4 (7.0x) | 68.3 (5.0x) | 30.6 (32.2x) | 25.1 (17.5x) |
| underscore, matchers | 1.45 (4.5x) | - | - | - | - | - | - |
| remeda, matchers | 5.13 (16.1x) | 7 (9.6x) | 6.98 (2.1x) | 5.24 (1.4x) | 18.9 (1.4x) | 1.3 (1.4x) | 2.11 (1.5x) |
| ramda, matchers | 4.71 (14.7x) | 7.2 (9.8x) | 7.38 (2.3x) | 11.6 (3.1x) | 44.7 (3.3x) | 5.57 (5.9x) | 5.84 (4.1x) |

| Utility libraries with a handwritten callback | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.319 (1.0x) | 0.733 (1.0x) | 3.26 (1.0x) | 3.74 (1.0x) | 13.7 (1.0x) | 0.951 (1.0x) | 1.44 (1.0x) |
| lodash, callback | 0.614 (1.9x) | 1.05 (1.4x) | 1.24 (0.4x) | 1.69 (0.5x) | 2.64 (0.2x) | 1.36 (1.4x) | 1.9 (1.3x) |
| es-toolkit, callback | 0.254 (0.8x) | 0.633 (0.9x) | 0.904 (0.3x) | 1.35 (0.4x) | 2.38 (0.2x) | 0.577 (0.6x) | 1.07 (0.7x) |
| underscore, callback | 0.434 (1.4x) | 0.709 (1.0x) | 0.975 (0.3x) | 1.46 (0.4x) | 2.45 (0.2x) | 0.674 (0.7x) | 1.99 (1.4x) |
| remeda, callback | 0.728 (2.3x) | 1.05 (1.4x) | 1.3 (0.4x) | 1.89 (0.5x) | 2.79 (0.2x) | 1.39 (1.5x) | 1.82 (1.3x) |
| ramda, callback | 0.274 (0.9x) | 0.639 (0.9x) | 0.859 (0.3x) | 1.45 (0.4x) | 2.42 (0.2x) | 0.745 (0.8x) | 1.22 (0.8x) |

| Plain JavaScript | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.319 (1.0x) | 0.733 (1.0x) | 3.26 (1.0x) | 3.74 (1.0x) | 13.7 (1.0x) | 0.951 (1.0x) | 1.44 (1.0x) |
| Array.prototype.filter | 0.648 (2.0x) | 1.14 (1.6x) | 1.39 (0.4x) | 1.71 (0.5x) | 2.67 (0.2x) | 1.4 (1.5x) | 1.93 (1.3x) |

## 10,000 objects

Measured 2026-12-24.

| Matches | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| all methods | 1,987 | 719 | 239 | 822 | 228 | 18 | 9,986 |

| Libraries where the filter is data or a query string | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.0189 (1.0x) | 0.0287 (1.0x) | 0.324 (1.0x) | 0.386 (1.0x) | 1.21 (1.0x) | 0.0658 (1.0x) | 0.0933 (1.0x) |
| jsonpath-plus | 2.76 (146.3x) | 4.08 (141.9x) | 5.6 (17.3x) | 6.44 (16.7x) | 22 (18.2x) | 2.94 (44.7x) | 4.59 (49.2x) |
| jmespath | 0.391 (20.7x) | 0.968 (33.7x) | 1.6 (4.9x) | 2.06 (5.3x) | 7.74 (6.4x) | 0.796 (12.1x) | 0.928 (10.0x) |
| sift | 0.352 (18.7x) | 1.12 (39.0x) | 3.64 (11.2x) | 4.84 (12.5x) | 30.6 (25.3x) | 0.681 (10.4x) | 0.709 (7.6x) |

| Utility libraries with their own matchers and combinators | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.0189 (1.0x) | 0.0287 (1.0x) | 0.324 (1.0x) | 0.386 (1.0x) | 1.21 (1.0x) | 0.0658 (1.0x) | 0.0933 (1.0x) |
| lodash, matchers | 0.0683 (3.6x) | 0.568 (19.8x) | 2.12 (6.5x) | 2.77 (7.2x) | 10.1 (8.3x) | 0.822 (12.5x) | 0.928 (9.9x) |
| es-toolkit, matchers | 0.548 (29.0x) | 1.45 (50.6x) | 1.14 (3.5x) | 1.82 (4.7x) | 8.36 (6.9x) | 1.85 (28.2x) | 1.9 (20.4x) |
| underscore, matchers | 0.15 (8.0x) | - | - | - | - | - | - |
| remeda, matchers | 0.494 (26.2x) | 0.668 (23.3x) | 0.673 (2.1x) | 0.484 (1.3x) | 2.46 (2.0x) | 0.094 (1.4x) | 0.127 (1.4x) |
| ramda, matchers | 0.426 (22.6x) | 0.696 (24.2x) | 0.687 (2.1x) | 1.08 (2.8x) | 6.43 (5.3x) | 0.398 (6.1x) | 0.43 (4.6x) |

| Utility libraries with a handwritten callback | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.0189 (1.0x) | 0.0287 (1.0x) | 0.324 (1.0x) | 0.386 (1.0x) | 1.21 (1.0x) | 0.0658 (1.0x) | 0.0933 (1.0x) |
| lodash, callback | 0.0584 (3.1x) | 0.0783 (2.7x) | 0.071 (0.2x) | 0.116 (0.3x) | 0.32 (0.3x) | 0.0889 (1.4x) | 0.114 (1.2x) |
| es-toolkit, callback | 0.0153 (0.8x) | 0.0241 (0.8x) | 0.03 (0.1x) | 0.0709 (0.2x) | 0.261 (0.2x) | 0.0471 (0.7x) | 0.0558 (0.6x) |
| underscore, callback | 0.0721 (3.8x) | 0.0694 (2.4x) | 0.0879 (0.3x) | 0.13 (0.3x) | 0.282 (0.2x) | 0.105 (1.6x) | 0.177 (1.9x) |
| remeda, callback | 0.061 (3.2x) | 0.0733 (2.6x) | 0.0677 (0.2x) | 0.121 (0.3x) | 0.284 (0.2x) | 0.0914 (1.4x) | 0.129 (1.4x) |
| ramda, callback | 0.0155 (0.8x) | 0.0162 (0.6x) | 0.0305 (0.1x) | 0.0608 (0.2x) | 0.265 (0.2x) | 0.0417 (0.6x) | 0.0724 (0.8x) |

| Plain JavaScript | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 | Level 7 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **json-array-filter** | 0.0189 (1.0x) | 0.0287 (1.0x) | 0.324 (1.0x) | 0.386 (1.0x) | 1.21 (1.0x) | 0.0658 (1.0x) | 0.0933 (1.0x) |
| Array.prototype.filter | 0.0615 (3.3x) | 0.0674 (2.3x) | 0.0821 (0.3x) | 0.121 (0.3x) | 0.201 (0.2x) | 0.096 (1.5x) | 0.127 (1.4x) |
