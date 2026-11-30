export const fr = {
  common: {
    loading: 'Chargement…',
    retry: 'Réessayer',
    back: 'Retour',
    signOut: 'Se déconnecter',
  },
  nav: { label: 'Navigation principale', home: 'Accueil', menu: 'Menu' },
  theme: { label: 'Thème', system: 'Système', light: 'Clair', dark: 'Sombre' },
  config: {
    title: 'Configuration à terminer',
    body: 'Copie .env.example en .env.local, ajoute l’URL et la clé publique de ton projet Supabase de développement, puis relance npm run dev.',
  },
  age: {
    title: 'Micropolia est réservé aux adultes',
    body: 'Le jeu aborde des thèmes adultes, comme le crime ou la mort. Confirme ton âge pour continuer.',
    adult: 'J’ai 18 ans ou plus',
    minor: 'J’ai moins de 18 ans',
    note: 'Si tu crées un compte, on garde la date de cette déclaration, jamais ta date de naissance.',
    refusedTitle: 'Tu ne peux pas créer de compte',
    refusedBody:
      'Micropolia est réservé aux personnes de 18 ans ou plus. Aucune donnée n’a été enregistrée.',
  },
  signUp: {
    title: 'Crée ton compte',
    submit: 'Créer mon compte',
    attested: 'Tu as déclaré avoir 18 ans ou plus.',
    haveAccount: 'Déjà un compte ?',
    link: 'Se connecter',
  },
  signIn: {
    title: 'Content de te revoir',
    submit: 'Se connecter',
    noAccount: 'Pas encore de compte ?',
    link: 'Créer un compte',
  },
  fields: {
    email: 'Adresse e-mail',
    password: 'Mot de passe',
    passwordHint: 'Au moins {{min}} caractères.',
  },
  checkEmail: {
    title: 'Vérifie tes e-mails',
    body: 'Si cette adresse peut être utilisée, tu vas recevoir un lien de confirmation. Pense à regarder dans les indésirables.',
    resend: 'Renvoyer l’e-mail',
    resent: 'Demande envoyée. L’e-mail peut mettre quelques minutes à arriver.',
    toSignIn: 'Aller à la connexion',
  },
  confirmation: {
    doneTitle: 'Dernière étape',
    doneBody: 'Si ton adresse est confirmée, il ne te reste plus qu’à te connecter.',
    errorTitle: 'Ce lien ne fonctionne plus',
    errorBody:
      'Il a peut-être expiré ou déjà servi. Essaie de te connecter : si ton adresse n’est pas confirmée, tu pourras demander un nouveau lien.',
  },
  account: {
    errorTitle: 'Impossible de charger ton compte',
    errorBody: 'Vérifie ta connexion, puis réessaie.',
    missingTitle: 'Ton compte est incomplet',
    missingBody:
      'Ta déclaration d’âge est introuvable : tu ne peux pas entrer dans la cité avec ce compte.',
  },
  home: {
    title: 'Bienvenue à Micropolia',
    subtitle: 'Cité-État, an 2150',
    cardTitle: 'Ton compte est prêt',
    cardBody:
      'La cité est encore en construction. Bientôt, tu pourras créer ton personnage et commencer sa vie.',
  },
  menu: { title: 'Menu', account: 'Compte' },
  notFound: { title: 'Cette page n’existe pas', link: 'Retour à l’accueil' },
  errors: {
    invalid_credentials: 'E-mail ou mot de passe incorrect.',
    email_not_confirmed: 'Confirme ton adresse e-mail avant de te connecter.',
    weak_password: 'Choisis un mot de passe plus difficile à deviner.',
    email_address_invalid: 'Cette adresse e-mail ne peut pas être utilisée.',
    email_address_not_authorized:
      'Pendant le développement, seuls les membres de l’équipe Supabase du projet peuvent recevoir l’e-mail.',
    rate_limited: 'Trop d’essais. Attends un peu avant de recommencer.',
    unknown: 'Un problème est survenu. Réessaie dans un instant.',
  },
} as const;
