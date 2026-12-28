import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./index.css";

// Migrate old bookmarks locally: URL fragments never reach the HTTP server.
if (/^#\/[a-z0-9]/i.test(location.hash)) {
  history.replaceState(null, "", location.hash.slice(1));
  document.getElementById("initial-page")?.remove();
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
