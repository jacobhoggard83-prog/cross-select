# 🧩 Chevy Chase Crossword Tracker

The official office tool for the Chevy Chase team to organize, delegate, and track daily crossword puzzle sessions. This application leverages the **Google Gemini API** to intelligently form balanced teams and provide fresh daily brain-teasers.

## ✨ Features

-   **AI-Powered Team Delegation:** Automatically organizes participating staff into balanced teams of 2–4 players.
-   **🎨 Pantone Theme:** Every team is assigned a unique Pantone color identity and a creative, crossword-themed motto.
-   **🏆 Victory Tracking:** Record wins for the winning team and climb the office leaderboard.
-   **📅 Daily Challenges:** fresh crossword clues generated daily by AI to keep the team sharp.
-   **📜 Round History:** Maintains a log of previous sessions and winners.
-   **👤 Member Management:** Easy interface to add, edit, or remove staff members with custom avatars.
-   **🔒 Admin Mode:** Sensitive operations (deleting members, clearing history) are protected behind an admin login (`ChevyChaseStaff`).

## 🛠️ Tech Stack

-   **Frontend:** React 19 (ES Modules)
-   **Styling:** Tailwind CSS
-   **Icons:** Lucide React
-   **AI Engine:** Google Gemini API (`gemini-3-flash-preview`)
-   **Typography:** Inter (UI) & Lora (Serif accents)
-   **Storage:** Browser LocalStorage (No database required for local office use)

## 🚀 Getting Started

1.  **Environment Setup:** Ensure your `process.env.API_KEY` is configured with a valid Google Gemini API key.
2.  **Installation:** Since the app uses ES modules directly, it serves via standard modern browser environments.
3.  **Admin Login:** To access destructive features, use the password: `ChevyChaseStaff`.

## 🤖 AI Implementation

The app uses the `@google/genai` SDK to:
-   **Generate Teams:** Uses structured JSON output to map member IDs to AI-generated "Pantone" identities.
-   **Enforce Rules:** Strictly adheres to the 2–4 players per team constraint through specialized prompt engineering.
-   **Curate Challenges:** Generates context-aware crossword clues with hints and categories.

## 📁 Project Structure

-   `App.tsx`: The main application controller and state manager.
-   `services/geminiService.ts`: Integration layer for Google GenAI calls.
-   `types.ts`: Centralized TypeScript interfaces.
-   `components/Button.tsx`: Reusable UI component with variants.
-   `metadata.json`: App manifest and permissions.

---
*Created with ❤️ for the Chevy Chase office.*
