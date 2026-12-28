import { type PointerEvent, useId, useState } from "react";
import type { Semaine, Suite } from "../lib/api";
import { t } from "../lib/langue";
import { courts, decimal, environ, jourDit, lires, mois } from "../lib/mots";
import { TELEPHONE, useMedia } from "../lib/useMedia";

/** Trois à cinq graduations rondes, de zéro à un peu plus que le maximum. */
export function graduer(max: number): number[] {
  const brut = max / 4;
  const p = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 2.5, 5, 10].map((k) => k * p).find((x) => x >= brut)!;
  return Array.from({ length: Math.ceil(max / pas) + 1 }, (_, i) => Math.round(i * pas * 100) / 100);
}
/** Le nom des mois sous l'axe, là où chacun commence. */
export function reperes(semaines: string[], tous: number, noms: string[]) {
  const debuts = semaines.flatMap((s, i) => (i > 0 && s.slice(5, 7) !== semaines[i - 1].slice(5, 7) ? [{ i, nom: noms[Number(s.slice(5, 7)) - 1] }] : []));
  return debuts.filter((_, k) => k % tous === 0);
}
type Point = [number, number];
/** Une ligne par morceau : une semaine sans prix laisse un trou, on n'invente pas ce qu'il y avait dedans. */
export function traits(points: (Point | null)[]): string {
  return points.reduce((d, p, i) => (p ? `${d}${points[i - 1] ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}` : d), "");
}

export function Courbe({ serie, suite, habitude, nom }: { serie: Semaine[]; suite: Suite[]; habitude: number | null; nom: string }) {
  const petit = useMedia(TELEPHONE);
  const id = useId();
  const [vise, setVise] = useState<number | null>(null);
  const [L, H, g, d, h, b] = petit ? [364, 250, 34, 8, 26, 30] : [1240, 366, 48, 24, 26, 36];
  const pol = petit ? 13 : 16;
  const n = serie.length + suite.length;
  const X = (i: number) => g + (i * (L - g - d)) / (n - 1);
  const max = Math.max(...serie.map((s) => s.prix ?? 0), ...suite.map((s) => s.haut), habitude ?? 0);
  const grades = graduer(max);
  const haut = grades.at(-1)!;
  const Y = (v: number) => H - b - (v / haut) * (H - b - h);
  const debut = serie.length - 1;
  const fini = serie[debut].prix;
  const pts = serie.map((s, i): Point | null => (s.prix === null ? null : [X(i), Y(s.prix)]));
  const depart: Point[] = fini === null ? [] : [[X(debut), Y(fini)]];
  const zone = suite.length ? `${traits([...depart, ...suite.map((s): Point => [X(debut + s.h), Y(s.haut)])])}${suite.toReversed().map((s) => `L${X(debut + s.h).toFixed(1)} ${Y(s.bas).toFixed(1)}`).join("")}Z` : "";
  const cible = vise === null ? null : vise <= debut ? { x: X(vise), v: serie[vise].prix, quand: serie[vise].semaine, s: null } : { x: X(vise), v: suite[vise - debut - 1].milieu, quand: suite[vise - debut - 1].semaine, s: suite[vise - debut - 1] };
  const viser = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round((((e.clientX - r.left) / r.width) * L - g) / ((L - g - d) / (n - 1)));
    setVise(Math.min(n - 1, Math.max(0, i)));
  };
  const texte = cible && (cible.v === null ? t("pas à la halle", "not at the market") : cible.s ? t(`${environ(cible.v)} lires, entre ${environ(cible.s.bas)} et ${environ(cible.s.haut)}`, `${environ(cible.v)} lira, ${environ(cible.s.bas)} to ${environ(cible.s.haut)}`) : `${lires(cible.v)} ${t("lires", "lira")}`);
  const largeur = petit ? 172 : 236;
  const gauche = cible ? Math.min(L - largeur - 2, Math.max(2, cible.x - largeur / 2)) : 0;
  const connus = serie.filter((s) => s.prix !== null);
  const bas = connus.reduce((a, s) => (s.prix! < a.prix! ? s : a), connus[0]);
  const sommet = connus.reduce((a, s) => (s.prix! > a.prix! ? s : a), connus[0]);
  return (
    <svg
      role="img"
      aria-labelledby={id}
      className="courbe"
      viewBox={`0 0 ${L} ${H}`}
      onPointerMove={viser}
      onPointerDown={viser}
      onPointerLeave={() => setVise(null)}
    >
      <title id={id}>{connus.length ? t(`Prix ${nom} sur un an : au plus bas ${lires(bas.prix!)} lires le ${jourDit(bas.semaine)}, au plus haut ${lires(sommet.prix!)} lires le ${jourDit(sommet.semaine)}.`, `Price ${nom} over a year: lowest ${lires(bas.prix!)} lira on ${jourDit(bas.semaine)}, highest ${lires(sommet.prix!)} lira on ${jourDit(sommet.semaine)}.`) : t(`Pas de prix ${nom} depuis un an.`, `No price ${nom} in the last year.`)}</title>
      {grades.map((g_) => (
        <g key={g_}>
          <path d={`M${g} ${Y(g_)}H${L - d}`} stroke="#4A5051" strokeWidth="1.5" />
          <text x={g - 8} y={Y(g_) + 5} textAnchor="end" fontSize={pol} fill="#C6CAC4">
            {decimal(g_)}
          </text>
        </g>
      ))}
      {reperes(serie.map((s) => s.semaine), petit ? 3 : 2, petit ? courts() : mois()).map((m) => (
        <text key={m.i} x={X(m.i)} y={H - 8} fontSize={pol} fill="#C6CAC4">
          {m.nom}
        </text>
      ))}
      {zone && <path d={zone} fill="#F6F3EA" opacity=".2" />}
      {habitude !== null && <path d={`M${g} ${Y(habitude)}H${X(debut)}`} stroke="#A9C977" strokeWidth="2.4" strokeDasharray="3 8" strokeLinecap="round" />}
      <path d={traits(pts)} fill="none" stroke="#F6F3EA" strokeWidth={petit ? 3 : 4} strokeLinejoin="round" strokeLinecap="round" />
      {suite.length > 0 && <path d={traits([...depart, ...suite.map((s): Point => [X(debut + s.h), Y(s.milieu)])])} fill="none" stroke="#F4C614" strokeWidth={petit ? 3 : 4} strokeDasharray="2 9" strokeLinecap="round" />}
      {depart[0] && <circle cx={depart[0][0]} cy={depart[0][1]} r={petit ? 6 : 8} fill="#F4C614" />}
      {cible && (
        <g>
          <path d={`M${cible.x} ${h}V${H - b}`} stroke="#F6F3EA" strokeWidth="1.5" />
          {cible.v !== null && <circle cx={cible.x} cy={Y(cible.v)} r="6" fill="#2A2E2F" stroke="#F6F3EA" strokeWidth="3" />}
          <rect x={gauche} y="0" width={largeur} height={petit ? 44 : 50} rx="5" fill="#F6F3EA" />
          <text x={gauche + 10} y={petit ? 18 : 20} fontSize={pol - 1} fill="#55604F">
            {t("semaine du", "week of")} {jourDit(cible.quand)}
          </text>
          <text x={gauche + 10} y={petit ? 35 : 41} fontSize={pol} fontWeight="700" fill="#1E2B20">
            {texte}
          </text>
        </g>
      )}
    </svg>
  );
}
