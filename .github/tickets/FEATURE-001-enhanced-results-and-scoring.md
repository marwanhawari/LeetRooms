---
name: Feature Request
about: Enhanced Room Results, Point Scoring (+100 / -5), and User Submission Reports
title: '[FEATURE] Enhanced Room Scoring (+100/-5) and Detailed User Submission Reports'
labels: 'enhancement, feature, ui/ux, server, extension'
assignees: ''
---

## 🚀 Feature Description
Provide room creators with an option to enable **Enhanced Results** during room creation. When enabled, LeetRooms records all submission attempts, tracks attempt status and code snippets, applies a point-based scoring system (+100 for Accepted, -5 for Failed Attempt), and allows participants to inspect a detailed submission report for any player by clicking their username on the Scoreboard.

## 🎯 Value & Motivation
Competitive coding rooms benefit from more granular feedback beyond binary pass/fail indicators. Point-based scoring rewards accuracy while penalizing brute-force guessing, and detailed submission reports increase transparency and learning opportunities among room members.

## 📋 Key Specifications
1. **Room Settings Toggle**: Add `enableEnhancedResults` checkbox in room creation/settings modal.
2. **Attempt History**: Remove single-submission constraints in database to store all attempts per user per question.
3. **Scoring System**:
   - `+100` points per successful `Accepted` submission.
   - `-5` points per `Attempted` (failed) submission.
   - Dynamic real-time total score calculation: `(Accepted * 100) + (Failed * -5)`.
4. **Enhanced Scoreboard**:
   - Sort players descending by total score.
   - Display rank indicators (🥇, 🥈, 🥉, `#N`) and total score chips.
5. **User Submission Report Modal**:
   - Clicking a player's username opens a modal displaying total score, accepted count, failed attempt count, per-question scores, attempt history, and direct LeetCode submission links.

## 🛠️ Status
- **Implemented & Released**: Included in Prisma schema updates, server REST endpoints, and extension UI.
