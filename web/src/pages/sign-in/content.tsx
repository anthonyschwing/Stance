import type { Lang } from "@/lib/i18n"

/*
  Textes de la page de connexion, EN et FR.
  EN repris de signin.html. Les chiffres (98 %, 48 h, 3×), le témoignage
  et les badges SOC 2 / GDPR / SSO ont été retirés (option A validée) :
  invérifiables en l'état.
*/

type L<T = string> = Record<Lang, T>

export const signIn = {
  back: { EN: "Back to home", FR: "Retour à l'accueil" },
  title: { EN: "Welcome back", FR: "Bon retour" },
  sub: {
    EN: "Sign in to your workforce intelligence platform.",
    FR: "Connectez-vous à votre plateforme d'analyse RH.",
  },
  roleLabel: { EN: "I am signing in as", FR: "Je me connecte en tant que" },
  roleRH: { EN: "HR / People team", FR: "Équipe RH" },
  roleDirection: { EN: "Direction / COMEX", FR: "Direction / COMEX" },
  email: { EN: "Work email", FR: "Email professionnel" },
  emailPh: { EN: "you@company.com", FR: "vous@entreprise.com" },
  password: { EN: "Password", FR: "Mot de passe" },
  forgot: { EN: "Forgot password?", FR: "Mot de passe oublié ?" },
  submit: { EN: "Sign in to Stance", FR: "Se connecter à Stance" },
  or: { EN: "or", FR: "ou" },
  guest: { EN: "Continue as guest and explore the demo", FR: "Continuer en invité et explorer la démo" },
  newTo: { EN: "New to Stance?", FR: "Nouveau sur Stance ?" },
  request: { EN: "Request access", FR: "Demander un accès" },
  brandTitle: { EN: "Your workforce, understood in full.", FR: "Vos équipes, comprises dans leur ensemble." },
  brandLead: {
    EN: "Stance turns fragmented HR data into a single live picture of your workforce, so every people leader can act before problems escalate.",
    FR: "Stance réunit des données RH éparses en une vue unique et à jour de vos équipes, pour que chaque responsable puisse agir avant que les problèmes ne s'aggravent.",
  },
} satisfies Record<string, L>
