# The method, written down before the final score

Written on December 31, 2026, before any forecast was scored against a bulletin later than December 2021.

1. Question: from the latest bulletin, how many months until the line passes a priority date that is N months ahead of it?
2. Starting guess: N divided by the line's average pace over its whole record so far, since the last time it was current. The pace is never taken as slower than 0.25 months of dates a month.
3. Range: at every earlier month, for every line in both tables, compare the same guess with how long it then took. A stretch that had not got there yet counts as "longer than so far" (Kaplan-Meier). The 10% and 90% points of that spread, times the starting guess, are the range.
4. Limit: a range is given only if N is 24 months or less and this line has already covered N months at least 3 separate times, with no overlap. Otherwise: "too far to say".
5. No range if the 90% point is not reached, or if the line has a date for fewer than 12 months in a row.
6. Compared with: N divided by the pace of the last 12 months.
7. Final score: starting months January 2022 to July 2026, outcomes to January 2027, one run. Bands: 1 to 6, 7 to 12, 13 to 18, 19 to 24 months.
8. A band is shown to users only if the truth fell inside at least 75% of the time and the median miss is no worse than the 12-month pace.

What was seen beforehand: while checking the table for errors, the builder listed the months in which a line went back or became current, later years included. Several methods were tried on starting months October 2018 to June 2021, with outcomes to December 2021 only.
