import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { setupServiceWorker } from "./serviceWorker";

setupServiceWorker();

createRoot(document.getElementById("root")!).render(<App />);
