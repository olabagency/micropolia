const NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿŒœŸ]+([ '-][A-Za-zÀ-ÖØ-öø-ÿŒœŸ]+)*$/;

export const NAME_MIN = 2;
export const NAME_MAX = 24;

/** Même mise en forme que `private.clean_name` : le serveur revérifie toujours. */
export function cleanName(name: string): string {
  return name.normalize('NFC').replace(/’/g, "'").replace(/ +/g, ' ').replace(/^ | $/g, '');
}

export function isValidName(name: string): boolean {
  const cleaned = cleanName(name);
  return cleaned.length >= NAME_MIN && cleaned.length <= NAME_MAX && NAME_PATTERN.test(cleaned);
}
