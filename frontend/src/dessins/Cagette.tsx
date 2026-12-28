import { memo } from "react";
import { t, useLangue } from "../lib/langue";
import { lires } from "../lib/mots";

// De combien chaque produit peut pencher dans la cagette, et sa taille à côté des autres
const ANGLES: Record<string, number> = { aubergine: 30, courgette: 26, banane: 30, carotte: 50, epinard: 46, persil: 26, chou: 60, grenade: 36, tomate: 36, oignon: 40, ail: 34, betterave: 40, celeri: 34, poireau: 44, choufleur: 30, aneth: 34, menthe: 40, concombre: 26, charliston: 34, haricot: 26, gombo: 60, pasteque: 50 };
const TAILLES: Record<string, number> = { chou: 1.22, persil: 1.06, epinard: 1.05, choufleur: 1.12, pasteque: 1.35, aneth: 1.05, celeri: 1.06 };
const LONGS = new Set(["chou", "aubergine", "courgette", "banane", "concombre", "charliston", "haricot", "choufleur", "pasteque"]);
const RANGEES = [
  [36, 0.74, 46, 194],
  [56, 0.82, 41, 199],
  [78, 0.9, 35, 205],
  [100, 0.98, 29, 211],
  [121, 1.05, 24, 216],
] as const;

/** Où tombe chaque pièce. Le désordre est calculé, donc toujours le même : la cagette ne bouge pas d'une visite à l'autre. */
export function ranger(id: string, niveau: number) {
  const angle = ANGLES[id] ?? 70;
  const nombre = niveau === 1 ? 4 : LONGS.has(id) ? 5 : 6;
  return RANGEES.slice(5 - niveau).flatMap(([y, e, x0, x1], k) =>
    Array.from({ length: nombre }, (_, i) => ({
      x: Math.round(x0 + ((x1 - x0) * (i + 0.5 * ((k % 2) * 0.5 + 0.5))) / (nombre - 0.25)),
      y: y + ((i * 11 + k * 5) % 7) - 3,
      angle: ((i * 47 + k * 31 + 13) % angle) - Math.floor(angle / 2),
      echelle: Math.round(e * (TAILLES[id] ?? 1) * 100) / 100,
    })),
  );
}

/** La cagette en bois, son contenu et son ardoise. Plus elle est pleine, moins le produit est cher par rapport à d'habitude. */
export const Cagette = memo(function Cagette({ id, niveau, prix }: { id: string; niveau: number; prix: number | null }) {
  useLangue(); // la cagette est gardée en mémoire : elle doit savoir que la langue a changé
  const texte = prix === null ? t("absent", "none") : lires(prix);
  const corps = texte.length <= 3 ? 40 : texte.length <= 5 ? 33 : 27;
  return (
    <svg aria-hidden="true" className="cagette" viewBox="0 0 240 188">
      <path d="M32 12H208L232 138H8Z" fill="#8E6236" />
      <path d="M42 20H198L216 134H24Z" fill="#5E3E20" />
      <path d="M42 20H79L70 134H24ZM85 20H117L116 134H76ZM123 20H155L164 134H124ZM161 20H198L216 134H170Z" fill="#7A532C" />
      <path d="M32 12H208L210 21H30Z" fill="#C59660" />
      {niveau > 0 && ranger(id, niveau).map((p, i) => <use key={i} href={`#p-${id}`} transform={`translate(${p.x} ${p.y}) rotate(${p.angle}) scale(${p.echelle})`} />)}
      <path d="M4 136H236V166H4Z" fill="#C99A62" />
      <path d="M4 136H236V142H4Z" fill="#DDB582" />
      <path d="M20 152C50 149 64 155 92 151M160 156C186 152 200 157 224 154" stroke="#A97A45" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M10 166H30V184H10ZM210 166H230V184H210Z" fill="#A97A45" />
      <g transform="rotate(-1.5 120 152)">
        <path d="M72 124H168V180H72Z" fill="#B98A55" />
        <path d="M77 129H163V175H77Z" fill="#2A2E2F" />
        <text x="120" y={152 + corps * 0.29} textAnchor="middle" fontSize={corps} fill="#F6F3EA" className="craie">
          {texte}
        </text>
      </g>
    </svg>
  );
});
