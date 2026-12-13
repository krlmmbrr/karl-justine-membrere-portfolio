/* ============================================================
   MAIN.TSX — React Application Entry Point
   ============================================================ */

import React from "react";
import { createRoot } from "react-dom/client";

import "./index.css";
import "./Home.css";

import Portfolio from "./Home";

/* ============================================================
   APPLICATION MOUNT
   ============================================================ */

const rootElement = document.getElementById("root");

if (!rootElement) {
    throw new Error(
        'Root element #root was not found in index.html. ' +
        'Make sure <div id="root"></div> exists inside the <body>.'
    );
}

/* ============================================================
   RENDER APPLICATION
   ============================================================ */

createRoot(rootElement).render(
    <React.StrictMode>
        <Portfolio />
    </React.StrictMode>
);
