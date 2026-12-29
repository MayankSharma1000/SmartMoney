import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import CrashScreen from "./components/CrashScreen";
import { NoticeProvider } from "./context/Notice";
import { SessionProvider } from "./context/Session";

import "./styles/tokens.css";
import "./styles/app.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <CrashScreen>
      <BrowserRouter>
        <SessionProvider>
          <NoticeProvider>
            <App />
          </NoticeProvider>
        </SessionProvider>
      </BrowserRouter>
    </CrashScreen>
  </React.StrictMode>
);
