import { useRef, useState } from "react"
import { pourcent } from "@/pages/accueil/format"
import { useLecture } from "@/pages/commun/lecture"
import type { Groupe, Groupes } from "@/pages/groupes/groupes"
import { typographier } from "@/pages/vue-cockpit/donnees"

const ANCIENNETE: Record<string, string> = {
  "0-2": "qui ont deux ans d’ancienneté ou moins",
  "3-5": "qui ont entre 3 et 5 ans d’ancienneté",
  "6-10": "qui ont entre 6 et 10 ans d’ancienneté",
  "11-plus": "qui ont 11 ans d’ancienneté ou plus",
}

// Le même message pour tout le groupe. Aucun chiffre de départ : il inquiéterait sans rien apporter.
const rediger = (g: Groupe) => `Bonjour,

Nous proposons un échange à toutes les personnes du service ${g.service} ${ANCIENNETE[g.trancheCle]}. Tout le groupe reçoit ce même message : personne n’a été choisi en particulier.

Cet échange d’environ 30 minutes sert à parler de votre travail : ce qui va, ce qui pèse, et ce que vous aimeriez changer.

Il est facultatif. Vous pouvez refuser sans vous justifier, et sans conséquence. Ce que vous confiez au RH n’est pas transmis à votre manager sans votre accord.

Si vous le souhaitez, répondez à ce message pour choisir un moment.

[Votre prénom et votre nom]`

function Message({ groupe }: { groupe: Groupe }) {
  const [texte, setTexte] = useState(() => rediger(groupe))
  const [copie, setCopie] = useState("")
  const zone = useRef<HTMLTextAreaElement>(null)
  async function copier() {
    try {
      await navigator.clipboard.writeText(texte)
      setCopie("Message copié.")
    } catch {
      zone.current?.select()
      setCopie("Copie bloquée par le navigateur. Le texte est sélectionné\u00a0: copiez-le au clavier.")
    }
  }
  return (
    <div>
      <label className="ec-etiquette" htmlFor="invitation">
        Le message, le même pour tous
      </label>
      <textarea
        id="invitation"
        ref={zone}
        rows={18}
        value={texte}
        onChange={(e) => {
          setTexte(e.target.value)
          setCopie("")
        }}
      />
      <div className="ec-copier">
        <button type="button" className="ac-bouton" onClick={copier}>
          Copier le message
        </button>
        <span role="status">{copie}</span>
      </div>
      <p className="ck-note">Relisez-le avant de l’envoyer&nbsp;: ses promesses vous engagent. Stance n’envoie rien.</p>
    </div>
  )
}

export function Invitation() {
  const { donnees } = useLecture<Groupes>("/api/v2/groupes")
  const [cle, setCle] = useState(() => new URLSearchParams(location.search).get("groupe"))
  if (!donnees?.groupes.length) return null
  const groupe = donnees.groupes.find((g) => g.cle === cle) ?? donnees.groupes[0]
  const choisir = (c: string) => {
    setCle(c)
    history.replaceState(null, "", `/echange?groupe=${encodeURIComponent(c)}`)
  }
  return (
    <section className="ck-section" aria-labelledby="inviter">
      <div className="ac-cadre ec-duo">
        <div>
          <h2 id="inviter">1. Invitez tout le groupe</h2>
          <div className="ec-choix">
            <label>
              Groupe
              <select value={groupe.cle} onChange={(e) => choisir(e.target.value)}>
                {donnees.groupes.map((g) => (
                  <option key={g.cle} value={g.cle}>
                    {g.service}, {g.tranche}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="ec-invites">
            <b>{groupe.presents.toLocaleString("fr-FR")} salariés présents à inviter</b>, sans exception.
          </p>
          {groupe.facteurs.length > 0 && (
            <>
              <h3>Ce qui ressort dans ce groupe</h3>
              <ul className="ec-liste">
                {groupe.facteurs.map((f) => (
                  <li key={f.cle}>
                    <b>{typographier(f.libelle)}</b>
                    <br />
                    {pourcent(f.avec.partDeparts)} de départs avec, {pourcent(f.sans.partDeparts)} sans
                  </li>
                ))}
              </ul>
              <p className="ck-note">À garder en tête, sans rien supposer de la personne en face de vous.</p>
            </>
          )}
          <p className="ec-retour">
            <a href={`/groupes/${groupe.cle}`}>Revoir ce groupe</a>
          </p>
        </div>
        <Message key={groupe.cle} groupe={groupe} />
      </div>
    </section>
  )
}
