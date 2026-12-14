import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { installResponsiveTables } from "./utils/responsiveTables";

installResponsiveTables();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <div dir="rtl">
      <App />
    </div>
  </StrictMode>,
);
