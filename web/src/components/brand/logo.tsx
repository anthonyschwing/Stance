import { cn } from "cn"

/*
  Symbole Stance (assets/stance-symbol.svg) redessiné à plat :
  mêmes formes, une seule couleur, celle de la marque. Aucun dégradé.
*/
export function StanceMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 106 134"
      aria-hidden="true"
      className={cn("h-6 w-auto shrink-0 fill-primary", className)}
    >
      <rect x="0" y="0" width="24" height="108" rx="11" />
      <path d="M40.5 33 a10 10 0 0 1 20 0 V46 a8 8 0 0 1 -8 8 H48.5 a8 8 0 0 1 -8 -8 Z" />
      <rect x="40" y="61" width="21" height="65" rx="10.5" />
      <circle cx="90.4" cy="15" r="14.6" />
      <rect x="79" y="39" width="25" height="95" rx="12.5" />
    </svg>
  )
}

export function StanceLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <StanceMark />
      <span className="font-wordmark text-xl leading-none font-extrabold text-foreground">
        Stance
      </span>
    </span>
  )
}
