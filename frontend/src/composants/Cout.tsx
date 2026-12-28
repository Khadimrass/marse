import type { Plat } from "../lib/api";
import { t } from "../lib/langue";
import { courts, decimal, lires, mois } from "../lib/mots";
import { TELEPHONE, useMedia } from "../lib/useMedia";
import { graduer, reperes } from "./Courbe";

/** Une couleur par produit, celle qu'il a sur l'étal, assez claire pour l'ardoise. */
export const COULEURS: Record<string, string> = { carotte: "#EE7C1E", oignon: "#D9A05B", patate: "#CFB583", ail: "#F3EEDF", betterave: "#C4557D", celeri: "#E2D2A6", epinard: "#4F9A54", chou: "#A9C977", poireau: "#7FC06A", choufleur: "#F6F0DC", persil: "#5DB153", aneth: "#86C46F", menthe: "#57B08B", tomate: "#E2563F", aubergine: "#9B74BC", courgette: "#5F9A47", concombre: "#3FA05A", charliston: "#C3D94A", haricot: "#6DB85B", gombo: "#8DBB5E", citron: "#F4C614" };

/** Le coût du plat semaine après semaine, un légume posé sur l'autre. */
export function Cout({ plat }: { plat: Plat }) {
  const petit = useMedia(TELEPHONE);
  const [L, H, g, b] = petit ? [364, 220, 34, 28] : [1240, 318, 48, 34];
  const ids = plat.lignes.filter((l) => l.cout !== null).map((l) => l.id);
  const n = plat.histoire.length;
  const totaux = plat.histoire.map((s) => ids.reduce((t, i) => t + (s.parts[i] ?? 0), 0));
  const grades = graduer(Math.max(...totaux, 1));
  const X = (i: number) => g + (i * (L - g - 8)) / (n - 1);
  const Y = (v: number) => H - b - (v / grades.at(-1)!) * (H - b - 12);
  const bas = Array<number>(n).fill(0);
  const couches = ids.map((id) => {
    const avant = [...bas];
    plat.histoire.forEach((s, i) => (bas[i] += s.parts[id] ?? 0));
    const dessus = bas.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join("L");
    const dessous = avant.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).toReversed().join("L");
    return { id, d: `M${dessus}L${dessous}Z` };
  });
  return (
    <svg role="img" className="courbe" aria-label={t(`Coût des légumes sur un an, entre ${lires(Math.min(...totaux))} et ${lires(Math.max(...totaux))} lires`, `Cost of the vegetables over a year, between ${lires(Math.min(...totaux))} and ${lires(Math.max(...totaux))} lira`)} viewBox={`0 0 ${L} ${H}`}>
      {grades.map((v) => (
        <g key={v}>
          <path d={`M${g} ${Y(v)}H${L - 8}`} stroke="#4A5051" strokeWidth="1.5" />
          <text x={g - 8} y={Y(v) + 5} textAnchor="end" fontSize={petit ? 13 : 16} fill="#C6CAC4">
            {decimal(v)}
          </text>
        </g>
      ))}
      {couches.map((c) => (
        <path key={c.id} d={c.d} fill={COULEURS[c.id]} stroke="#2A2E2F" strokeWidth="2" />
      ))}
      {reperes(plat.histoire.map((s) => s.semaine), petit ? 3 : 2, petit ? courts() : mois()).map((m) => (
        <text key={m.i} x={X(m.i)} y={H - 6} fontSize={petit ? 13 : 16} fill="#C6CAC4">
          {m.nom}
        </text>
      ))}
    </svg>
  );
}
