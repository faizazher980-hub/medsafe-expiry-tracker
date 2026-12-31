# MedSafe — Medicine Awareness & Expiry Management System

A simple frontend web app to track home medicines, monitor expiry dates, and follow safe storage and disposal practices.

## Problem Statement
People may unknowingly use expired medicines due to poor medicine storage and lack of expiry tracking.

## Features
- **Dashboard:** View total, safe, expiring soon (≤ 30 days), and expired medicines with visual health bars.
- **Medicine Cabinet:** Add, edit, delete, search, filter, and sort medicines by expiry date, name, or quantity.
- **Expiry Timeline:** Groups medicines into Overdue, Next 30 Days, Next 90 Days, and Later.
- **Awareness & Disposal Guide:** Quick tips on expiry/PAO dates, proper storage, and an interactive safety checklist.
- **Offline Storage:** Saves all data automatically in the browser using `localStorage`.

## Tech Stack
- HTML5
- CSS3 (Tailwind CSS CDN + `style.css`)
- Vanilla JavaScript (`app.js`)

## Project Structure
```text
End-sem/
├── index.html
├── style.css
├── app.js
└── README.md
