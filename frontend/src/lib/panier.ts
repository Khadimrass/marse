import { useSyncExternalStore } from "react";

/** Ce que le téléphone retient : le panier, les produits dont on suit le prix, et le nombre de convives. */
type Memoire = { panier: Record<string, number>; suivis: Record<string, number>; personnes: number };
const CLE = "marse";
const VIDE: Memoire = { panier: {}, suivis: {}, personnes: 4 };

function relire(): Memoire {
  try {
    return { ...VIDE, ...(JSON.parse(localStorage.getItem(CLE) ?? "{}") as Partial<Memoire>) };
  } catch {
    return VIDE;
  }
}
let memoire = relire();
const abonnes = new Set<() => void>();

function changer(suite: Partial<Memoire>) {
  memoire = { ...memoire, ...suite };
  try {
    localStorage.setItem(CLE, JSON.stringify(memoire));
  } catch {
    // Navigation privée : le panier vit le temps de la visite
  }
  for (const f of abonnes) f();
}
if (typeof window !== "undefined") {
  // Deux onglets ouverts gardent le même panier
  window.addEventListener("storage", (e) => {
    if (e.key !== CLE) return;
    memoire = relire();
    for (const f of abonnes) f();
  });
}
export function useMemoire() {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => memoire,
  );
}
const sans = (o: Record<string, number>, id: string) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== id));

export const panier = {
  mettre: (id: string, n: number) => changer({ panier: n > 0 ? { ...memoire.panier, [id]: Math.min(20, Math.round(n * 100) / 100) } : sans(memoire.panier, id) }),
  ajouter: (id: string, n = 1) => panier.mettre(id, (memoire.panier[id] ?? 0) + n),
  remplacer: (tout: Record<string, number>) => changer({ panier: tout }),
  /** On garde le prix du jour où on a commencé à suivre, pour dire de combien il a baissé. */
  suivre: (id: string, prix: number | null) => changer({ suivis: prix === null ? sans(memoire.suivis, id) : { ...memoire.suivis, [id]: prix } }),
  personnes: (n: number) => changer({ personnes: Math.min(12, Math.max(1, n)) }),
};
