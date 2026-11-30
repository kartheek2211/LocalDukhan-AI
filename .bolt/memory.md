# Project memory

## Product intent & audience

- Offline-first retail/kirana store management prototype for small shopkeepers (Indian context: udhaar/khata terminology).
- Four screens via bottom navigation: Voice & Stock, Customer Guide, Expiry & Order, Friend & Khata.
- Voice commands for stock in/out and credit (udhaar) entries; supports Hindi-English mix (e.g. "Ramesh ki 200 rupees sugar udhaar").
- Goal: production-worthy, fully featured prototype runnable with zero config (`docker compose up`, port 5173, no `.env` required).

## Brand personality & voice

- Practical, shopkeeper-friendly; blends English with Hindi terms (udhaar, khata) naturally.
- Clear status language: "Do not pick", "Do not sell", "Remove from Shelf", "Mark paid".

## Visual design & UX direction

- Bottom navigation bar with four tabs, each screen self-contained with demo pills.
- Inventory list: stock levels + expiry date badges (expired, expiring soon).
- 2D store map with numbered walking-order steps sorted by row/rack from entrance.
- Camera scan with live preview; quick-simulate fallback button when camera unavailable.
- AI advisor screen: Cash vs Udhaar summary cards, udhaar list with one-tap toggle, trend charts, interactive chat.
- Header shows "Key not set" badge when API key unconfigured.
- Components kept lean: orphaned files removed (e.g. `InsightCard` replaced by inline `InsightRow`).

## Decisions, constraints & rationale

- Stack: Vite + React + TypeScript + Tailwind CSS + Lucide React icons; `@/` path alias to `src/`.
- No extra UI/icon packages installed unless explicitly requested.
- Persistence via localStorage; fully offline operation.
- Typecheck and build must pass after every change; orphaned/unused imports and files are removed to keep tree clean.
- Pre-seeded demo data (12 inventory items including Bread, Curd) for immediate prototype usability.
- API key optional — app degrades gracefully with visible badge when not set.

## Open questions & assumptions

- API key provider/purpose not yet specified (likely an LLM for advisor chat) — assumed optional.
- Store layout (rows/racks) is assumed static/predefined for walking-order logic.
- Camera scanning is simulated/fallback; real barcode parsing not confirmed.
- Reset button scoped to screen 4 only — unclear if it should reset all app state.