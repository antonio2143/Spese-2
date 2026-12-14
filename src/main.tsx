import { createRoot } from "react-dom/client";
import App from "./App";
import "./app.css";
import "./mobile.css";

createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.VITE_ARTIFACT !== "1" && "serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js");
