/** Bleu pour les hommes, rose pour les femmes. Le libellé double toujours la couleur. */
export const SEX_STYLES = {
  male: {
    label: 'place.male',
    row: 'border-homme bg-homme-tint text-homme-text',
    chip: 'bg-homme text-white',
  },
  female: {
    label: 'place.female',
    row: 'border-femme bg-femme-tint text-femme-text',
    chip: 'bg-femme text-white',
  },
} as const;

export const sexStyle = (sex: string) => SEX_STYLES[sex === 'female' ? 'female' : 'male'];
