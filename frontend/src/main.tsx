import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { INTROUVABLE } from "./lib/api";
import "./style.css";

const client = new QueryClient({ defaultOptions: { queries: { staleTime: 60 * 60 * 1000, gcTime: Number.POSITIVE_INFINITY, retry: (n, e) => n < 3 && e.message !== INTROUVABLE, networkMode: "offlineFirst", refetchOnWindowFocus: false } } });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);

// Hors ligne au milieu du marché : le site et les prix déjà vus restent disponibles
if ("serviceWorker" in navigator && import.meta.env.PROD) addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
