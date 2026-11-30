const ERRORS = ['invalid_name', 'reserved_name', 'name_taken', 'character_limit_reached'] as const;

/** Traduit un refus du serveur sans jamais afficher le message brut. */
export function characterErrorKey(message: string | undefined) {
  return `character.errors.${ERRORS.find((code) => code === message) ?? 'unknown'}` as const;
}
