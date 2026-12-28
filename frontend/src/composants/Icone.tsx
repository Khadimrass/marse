const TRACES = {
  plus: "M6 14h16M14 6v16",
  moins: "M6 14h16",
  fermer: "M7 7l14 14M21 7L7 21",
  bas: "M7 11l7 7 7-7",
  chercher: "M12.5 20a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM18 18l6 6",
  retour: "M17 6l-8 8 8 8",
  suivre: "M14 5a7 7 0 0 0-7 7v5l-2 4h18l-2-4v-5a7 7 0 0 0-7-7ZM12 24h4",
  defaire: "M5 6v6h6M6 12a9 9 0 1 1-1 5",
} as const;

export type NomIcone = keyof typeof TRACES;
export function Icone({ nom, taille = 24, trait = 2.2 }: { nom: NomIcone; taille?: number; trait?: number }) {
  return (
    <svg aria-hidden="true" className="icone" width={taille} height={taille} viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth={trait} strokeLinecap="round" strokeLinejoin="round">
      <path d={TRACES[nom]} />
    </svg>
  );
}
