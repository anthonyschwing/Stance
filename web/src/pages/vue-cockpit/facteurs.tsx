import { pourcent } from "@/pages/accueil/format"
import { typographier } from "./donnees"

export type Facteur = { cle: string; libelle: string; avec: number; sans: number }

function Barre({ libelle, taux, max }: { libelle: "Avec" | "Sans"; taux: number; max: number }) {
  return (
    <div className="ck-barre">
      <dt>{libelle}</dt>
      <dd>
        <span
          className={libelle === "Avec" ? "ck-trait ck-trait-avec" : "ck-trait"}
          style={{ "--part": max > 0 ? taux / max : 0 } as React.CSSProperties}
        />
        <b>{pourcent(taux)}</b>
      </dd>
    </div>
  )
}

// Part de départs avec et sans, à la même échelle pour toutes les barres.
export function Facteurs({ facteurs }: { facteurs: Facteur[] }) {
  const max = Math.max(...facteurs.flatMap((f) => [f.avec, f.sans]))
  return (
    <div className="ck-facteurs">
      {facteurs.map((f) => (
        <div key={f.cle} className="ck-facteur">
          <h3>{typographier(f.libelle)}</h3>
          <dl>
            <Barre libelle="Avec" taux={f.avec} max={max} />
            <Barre libelle="Sans" taux={f.sans} max={max} />
          </dl>
        </div>
      ))}
    </div>
  )
}
