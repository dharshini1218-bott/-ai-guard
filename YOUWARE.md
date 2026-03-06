# MedGuard AI – Project Memory

## Project Overview

AI-Powered Preventive Medication Adherence System built as a full-stack SaaS.

## Architecture Decision

- **Frontend Only** (production mode): Uses `localStorage` as the database simulation via `src/services/db.ts`
- **Backend** (separate Node.js server): Located in `/server/`, connects to MongoDB
- The frontend works standalone without the backend (all data in localStorage)

## Tech Stack

- Frontend: React + TypeScript + Vite + TailwindCSS + Recharts + Lucide
- Backend: Node.js + Express + MongoDB + Mongoose + JWT + bcryptjs
- State Management: React Context (AuthContext, AppContext)

## Build Commands

- Frontend: `npm run build` (in project root)
- Frontend Dev: `npm run dev`
- Backend: `cd server && npm install && npm run dev`
- DB Seed: `cd server && npm run seed`

## Import Path Rules

- Files in `src/pages/*.tsx` → use `../` (one level up) for context, services, components, layouts
- Files in `src/components/common/*.tsx` → use `../../` (two levels up) for context, services, types
- Files in `src/components/doctor/*.tsx` → use `../../` (two levels up) for context, services, types
- Files in `src/layouts/*.tsx` → use `../` for context, services, components

## Demo Accounts (localStorage mode)

- Doctor: `doctor@medguard.ai` / `Doctor123`
- Patient: `james@medguard.ai` / `Patient123`
- Patient: `sarah@medguard.ai` / `Patient123`

## Risk Score Formula

```
riskScore = (0.5 × missedLast7Days%) + (0.3 × overallMissed%) + (0.2 × streakWeight)
streakWeight = min(consecutiveMissed / 7 × 100, 100)
Low: 0–39, Medium: 40–69, High: 70–100
```

## Escalation Triggers

1. Overall adherence < 40%
2. OR 3+ consecutive missed doses

- Actions: mark isCritical, add escalationHistory entry, send simulated SMS, notify doctor

## Refill System

```
daysLeft = Math.floor(tabletsRemaining / tabletsPerDay)
Alert when daysLeft < 3
```

## Key Files

- `src/services/db.ts` - localStorage data layer (CRUD for medications/users)
- `src/services/riskService.ts` - Frontend risk calculation
- `src/services/escalationService.ts` - Frontend escalation logic
- `src/services/syncService.ts` - Offline queue sync
- `src/services/seedService.ts` - Demo data seed
- `server/server.js` - Main Express server
- `server/models/Medication.js` - Core MongoDB schema
- `server/services/riskService.js` - Backend risk engine

## Design System

- Dark theme: `bg-slate-950` base, `bg-slate-900` cards
- Gradient cards with color-coded borders
- Risk badges: emerald (low), yellow (medium), red (high) with animated pulse for high
- Progress rings with SVG animation
- Sidebar navigation with active state glow
