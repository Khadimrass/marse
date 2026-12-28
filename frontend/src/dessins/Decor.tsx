import pieces from "./pieces.svg?raw";

/** Les dessins des 26 produits, une seule fois dans la page ; les cagettes s'y réfèrent. */
export function Pieces() {
  // biome-ignore lint: le fichier est le nôtre, pas une saisie
  return <svg aria-hidden="true" width="0" height="0" className="pieces" dangerouslySetInnerHTML={{ __html: `<defs>${pieces}</defs>` }} />;
}

export function Piece({ id, taille = 40 }: { id: string; taille?: number }) {
  return (
    <svg aria-hidden="true" width={taille} height={taille} viewBox="-42 -42 84 84">
      <use href={`#p-${id}`} />
    </svg>
  );
}

export function Auvent() {
  return (
    <div aria-hidden="true" className="auvent">
      <svg width="100%" height="60">
        <defs>
          <pattern id="toile" width="112" height="60" patternUnits="userSpaceOnUse">
            <path d="M0 0H56V36a28 24 0 0 1-56 0Z" fill="#3A6B4C" />
            <path d="M56 0H112V36a28 24 0 0 1-56 0Z" fill="#F1E8D3" />
            <path d="M0 0H112V9H0Z" fill="#000" opacity=".16" />
          </pattern>
        </defs>
        <rect width="100%" height="60" fill="url(#toile)" />
      </svg>
    </div>
  );
}

export function Lampe() {
  return (
    <svg aria-hidden="true" className="lampe" viewBox="0 0 120 172" width="112">
      <path d="M60 0V120" stroke="#1A1C1B" strokeWidth="4" />
      <path d="M50 116H70V128H50Z" fill="#1A1C1B" />
      <path d="M60 124C88 124 106 142 110 162H10C14 142 32 124 60 124Z" fill="#1A1C1B" />
      <path d="M42 162a18 9 0 0 0 36 0Z" fill="#FFE2A3" />
    </svg>
  );
}

export const Planche = ({ haut = 13 }: { haut?: number }) => <div aria-hidden="true" className="planche" style={{ height: haut }} />;

export function Sac({ taille = 55 }: { taille?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 130" width={taille} height={(taille * 13) / 12}>
      <path d="M38 52C36 14 84 14 82 52" stroke="#8E7A4E" strokeWidth="7" fill="none" />
      <use href="#p-carotte" transform="translate(46 46) scale(.9)" />
      <use href="#p-epinard" transform="translate(78 44) scale(.9)" />
      <use href="#p-citron" transform="translate(62 50) scale(.9)" />
      <path d="M12 54H108L100 126H20Z" fill="#CDB98A" />
      <path d="M12 54H108L107 64H13Z" fill="#B39E6C" />
      <path d="M30 64 34 126M50 64 52 126M70 64 68 126M90 64 86 126M15 82H105M17 100H103" stroke="#B39E6C" strokeWidth="2" />
    </svg>
  );
}
