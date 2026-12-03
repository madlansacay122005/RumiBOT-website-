# RumiBOT — AI ReUse Finder

RumiBOT is a responsive, browser-based school-material reuse dashboard. Open this folder in VS Code and use Live Server to launch `index.html`. Inventory data is stored in this browser's `localStorage`; the first visit starts with a small editable sample collection.

## Identification modes

The app starts in **Demo mode**. It uses the student's written description and selected category to produce clearly labeled example assessments and reuse ideas. Uploaded images can be previewed, but are not analyzed in demo mode.

To connect real image recognition, set `window.RumiBotConfig.identifyEndpoint` in `js/app.js` to a secure server-side endpoint you control. The browser sends a JSON `POST` containing:

- `description`, `category`, and `quantity`
- `image`, when selected, as a data URL

The endpoint should return JSON with `name`, `category`, `status` (`Reusable`, `Needs Improvement`, or `Not Reusable`), `condition`, `explanation`, and a non-empty `suggestions` array. Each suggestion may be a string or an object with `title`, `description`, `difficulty`, and `icon`.

Keep provider credentials on the server. Do not put private AI API keys in this static site's JavaScript. If the endpoint is not configured, results remain explicitly identified as description-based demo results.
