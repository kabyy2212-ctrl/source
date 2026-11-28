module.exports = {
  prefix: '+',

  // Salon où arrivent les candidatures (ID)
  salonCandidatures: 'ID_DU_SALON',

  // Rôle donné quand la candidature est acceptée (ID)
  roleWhitelist: 'ID_DU_ROLE_WHITELIST',

  // Rôles staff qui peuvent accepter/refuser (IDs). Vide = permission "Gérer les rôles" requise
  rolesStaff: [],

  // Qui peut utiliser +whitelist ? true = seulement les admins, false = tout le monde
  commandeAdminSeulement: true,

  // Textes du message envoyé par +whitelist
  panneau: {
    titre: '📋 Whitelist',
    description: 'Clique sur le bouton ci-dessous pour remplir ta candidature.',
    boutonTexte: 'Postuler',
    couleur: 0x5865f2,
  },

  // QUESTIONS PERSONNALISÉES (maximum 5 : limite de Discord)
  // label : 45 caractères max | long : true = grand champ de texte
  questions: [
    { id: 'age',     label: 'Quel âge as-tu ?',                 placeholder: 'Ex : 18',                 long: false, required: true, max: 3 },
    { id: 'exp',     label: 'Ton expérience en RP ?',           placeholder: 'Raconte ton parcours...', long: true,  required: true, max: 1000 },
    { id: 'perso',   label: "Présente ton personnage",          placeholder: 'Nom, histoire, caractère...', long: true, required: true, max: 1000 },
    { id: 'regles',  label: 'As-tu lu le règlement ? (oui/non)', placeholder: 'oui',                    long: false, required: true, max: 10 },
    { id: 'motiv',   label: 'Pourquoi nous rejoindre ?',        placeholder: 'Tes motivations...',      long: true,  required: false, max: 1000 },
  ],
};
