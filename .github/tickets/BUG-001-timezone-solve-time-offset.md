---
name: Bug Report
about: Documenting solve-time calculation corruption due to timezone offset shift
title: '[BUG] Submission Solve-Time Calculations Corrupted by Local Timezone Offset Shift'
labels: 'bug, server, extension'
assignees: ''
---

## 🐛 Bug Description
When players submit solutions in a LeetRooms session, the calculated solve time shown in the Scoreboard tooltip was corrupted by the user's local system timezone offset. In certain timezones, this produced negative time values (e.g., `-330m`) or unexpected hour shifts (e.g., +5.5 hours).

## 🔍 Root Cause
In `submissions.handler.ts` and `PlayersButton.tsx`, `Date.prototype.getTimezoneOffset() * 60000` was being added to `playerEnteredAt.getTime()` while `submissionTime.getTime()` remained standard UTC epoch milliseconds. Because `getTime()` already returns standard UTC epoch time, shifting one timestamp by the local timezone offset corrupted the delta calculation.

## 🛠️ Fix Applied
- Removed `getTimezoneOffset()` mutation from `calculateTimeDifference`.
- Standardized timestamp subtraction: `new Date(submittedAt).getTime() - new Date(playerEnteredAt).getTime()`.

## 🧪 Verification
- Tested timestamps across UTC and non-UTC system timezones.
- Scoreboard tooltips now display clean elapsed times (e.g., `12m 45s`).
