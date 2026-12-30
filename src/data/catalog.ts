export type CategoryId =
  | 'zircone-vitro'
  | 'ceramo-metallique'
  | 'conjointes'
  | 'amovibles'
  | 'flexites'
  | 'reparations'
  | 'orthodontie'
  | 'impression';

export interface PriceItem {
  id: string;
  categoryId: CategoryId;
  name: string;
  /** Price in millimes (1 DT = 1000 millimes) to guarantee exact integer totals */
  priceMillimes: number;
  note?: string;
  /** Optional photo stored under /public/assets/aistudio/ */
  imageUrl?: string;
}

export interface OnDemandWork {
  id: string;
  categoryId: CategoryId;
  name: string;
  imageUrl: string;
}

export interface CategoryInfo {
  id: CategoryId;
  index: string;
  title: string;
  shortTitle: string;
  summary: string;
  highlights: string[];
  featured?: boolean;
}

export interface EstimateEntry {
  item: PriceItem;
  quantity: number;
}

export const LAB_INFO = {
  name: 'Dekhil Dental Lab',
  subtitle: 'Laboratoire de Prothèse Dentaire',
  foundedYear: 1994,
  ownerName: 'Dekhil Hamadi',
  addressLine: '2 Rue Amman – Hammam-Sousse, 4011 Sousse',
  city: 'Hammam-Sousse, Sousse',
  country: 'Tunisie',
  email: 'labodekhil@gmail.com',
  phones: [
    { display: '52 045 055', href: 'tel:+21652045055' },
  ],
  whatsapp: {
    display: '52 045 055',
    href: 'https://wa.me/21652045055?text=Bonjour%20Dekhil%20Hamadi%2C%20je%20souhaite%20%C3%A9changer%20au%20sujet%20d%E2%80%99une%20collaboration%20avec%20Dekhil%20Dental%20Lab.',
  },
  logoUrl: '/assets/aistudio/logo_92eeb121.png',
  priceListPdfUrl: '/assets/aistudio/Dekhil_Dental_Lab_Liste_des_prix_26eff82f.pdf',
  proposalPdfUrl: '/assets/aistudio/Proposition_commerciale_Dekhil_Dental_Lab_e3c223b4.pdf',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=2+Rue+Amman+Hammam-Sousse+4011+Sousse+Tunisie',
} as const;

export const COLLABORATION_ADVANTAGES = [
  {
    index: '01.',
    title: 'Qualité constante',
    description:
      'Contrôle rigoureux à chaque étape de fabrication avant la livraison au cabinet.',
  },
  {
    index: '02.',
    title: 'Délais respectés',
    description:
      'Tenue des échéances convenues et prise en charge réactive des cas urgents.',
  },
  {
    index: '03.',
    title: 'Communication directe',
    description:
      'Un seul interlocuteur prothésiste, joignable directement par téléphone ou WhatsApp.',
  },
  {
    index: '04.',
    title: 'Reprise sans tracas',
    description:
      'En cas d’ajustement ou de remise en cause, nous corrigeons ou refaisons rapidement.',
  },
] as const;

export const COLLABORATION_SCOPE = [
  {
    title: 'Prothèse fixe',
    detail:
      'Couronnes et bridges en zircone renforcée métal, céramo-métallique et E.MAX, avec teinte adaptée à chaque patient.',
  },
  {
    title: 'Prothèse amovible & implantologie',
    detail: 'Résine imprimée, châssis métallique et prothèses sur implants.',
  },
  {
    title: 'Réparations & retouches rapides',
    detail: 'Interventions réactives pour limiter l’attente de vos patients.',
  },
  {
    title: 'Conseil technique',
    detail:
      'Échange préalable sur chaque cas complexe avant la réalisation pour sécuriser le résultat.',
  },
] as const;

export const LAB_VALUES = [
  {
    index: '01.',
    title: 'Professionnalisme',
    description:
      'Communication directe entre le cabinet et le laboratoire pour valider chaque étape clinique et technique sans approximation.',
  },
  {
    index: '02.',
    title: 'Précision',
    description:
      'Ajustage marginal rigoureux, respect des rapports d’occlusion et fidélité morphologique sur travaux fixes, amovibles et sur implant.',
  },
  {
    index: '03.',
    title: 'Qualité',
    description:
      'Sélection de matériaux fiables — zircone, vitro-céramique E-MAX CAD, alliages céramo-métalliques et PEEK — pour une tenue durable.',
  },
  {
    index: '04.',
    title: 'Engagement',
    description:
      'Respect des délais convenus, tarification claire et transparente, et accompagnement réactif sur vos réparations et ajustements.',
  },
] as const;

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'zircone-vitro',
    index: '01.',
    title: 'Zircone – Vitro-Céramique',
    shortTitle: 'Zircone & E-MAX',
    summary:
      'Restaurations esthétiques sans métal alliant translucidité naturelle et résistance mécanique : facettes stratifiées, couronnes E-MAX CAD, full zircone et armatures sur implant.',
    highlights: ['Couronne E-MAX CAD', 'Facette stratifiée', 'Full zircone sur implant'],
    featured: true,
  },
  {
    id: 'ceramo-metallique',
    index: '02.',
    title: 'Céramo-Métallique',
    shortTitle: 'Céramo-Métallique',
    summary:
      'Solutions éprouvées de la couronne unitaire aux réhabilitations complètes sur implant, incluant les barres All-on-4 et les bridges complets avec provisoire.',
    highlights: ['CCM sur implant', 'Barre pour All on 4', 'Bridge complet'],
    featured: true,
  },
  {
    id: 'conjointes',
    index: '03.',
    title: 'Prothèses Conjointes',
    shortTitle: 'Conjointes',
    summary:
      'Études esthétiques par wax-up, éléments de reconstruction corono-radiculaire, piliers calcinables et solutions provisoires.',
    highlights: ['Wax up', 'Inlaycore à clavette', 'Pilier calcinable'],
  },
  {
    id: 'amovibles',
    index: '04.',
    title: 'Prothèses Amovibles',
    shortTitle: 'Amovibles',
    summary:
      'Châssis métalliques de précision et plaques en PEEK biocompatible pour un confort de port optimal, avec montage de dents et attachements.',
    highlights: ['Châssis métallique', 'Châssis PEEK', 'Attachement'],
  },
  {
    id: 'flexites',
    index: '05.',
    title: 'Prothèses Flexites Imprimées',
    shortTitle: 'Flexites Imprimées',
    summary:
      'Prothèses partielles flexibles imprimées adaptées de 1 à plus de 13 dents, ainsi que prothèses totales supérieures ou inférieures.',
    highlights: ['PPA 1 à 13+ dents', 'Prothèse totale'],
  },
  {
    id: 'reparations',
    index: '06.',
    title: 'Les Réparations',
    shortTitle: 'Réparations',
    summary:
      'Interventions rapides sur prothèses existantes : adjonction de dent ou de crochet, renfort métallique, rebasage classique ou résine molle.',
    highlights: ['Adjonctions', 'Rebasage résine molle', 'Grille de renfort'],
  },
  {
    id: 'orthodontie',
    index: '07.',
    title: 'Orthodontie',
    shortTitle: 'Orthodontie',
    summary:
      'Gouttières thermoformées sur mesure pour blanchiment, relaxation occlusale et contention post-orthodontique.',
    highlights: ['Blanchiment', 'Relaxation', 'Contention'],
  },
  {
    id: 'impression',
    index: '08.',
    title: 'Impression',
    shortTitle: 'Impression 3D',
    summary:
      'Impression 3D précise des modèles supérieur et inférieur à partir de vos empreintes numériques.',
    highlights: ['Modèle sup + inf'],
  },
];

export const PRICE_ITEMS: PriceItem[] = [
  // Prothèses amovibles
  {
    id: 'amov-chassis-metal',
    categoryId: 'amovibles',
    name: 'Plaque pour châssis métallique',
    priceMillimes: 300000,
    imageUrl: '/assets/aistudio/PLAQUE_POUR_CHASSIS_METALLIQUE_fcc99ad5.jfif',
  },
  {
    id: 'amov-chassis-peek',
    categoryId: 'amovibles',
    name: 'Plaque pour châssis PEEK',
    priceMillimes: 650000,
    imageUrl: '/assets/aistudio/PLAQUUE_POUR_CHASSIS_PEEK_830881b1.jpg',
  },
  {
    id: 'amov-1dt-chassis',
    categoryId: 'amovibles',
    name: '1 DT pour châssis',
    priceMillimes: 5000,
    imageUrl: '/assets/aistudio/1_DENT_POUR_PPA_OU_CHASSIS_3a456147.jfif',
  },
  {
    id: 'amov-attachement',
    categoryId: 'amovibles',
    name: 'Attachement',
    priceMillimes: 80000,
    imageUrl: '/assets/aistudio/ATTACHEMENT_3e52dbd2.jfif',
  },

  // Prothèses flexites imprimées
  {
    id: 'flex-01-04',
    categoryId: 'flexites',
    name: 'PPA de 01 DT à 04 DTS',
    priceMillimes: 150000,
    imageUrl: '/assets/aistudio/PPA_FLEXITE_1_A_4_DENTS_01a5f969.jpg',
  },
  {
    id: 'flex-05-08',
    categoryId: 'flexites',
    name: 'PPA de 05 DTS à 08 DTS',
    priceMillimes: 200000,
    imageUrl: '/assets/aistudio/PPA_FLEXITE_5_A_8_DENTS_ec3548ad.jpg',
  },
  {
    id: 'flex-09-12',
    categoryId: 'flexites',
    name: 'PPA de 09 DTS à 12 DTS',
    priceMillimes: 250000,
    imageUrl: '/assets/aistudio/PPA_FLEXITE_9_12_DENTS_0cd4bd7f.jfif',
  },
  {
    id: 'flex-13-plus',
    categoryId: 'flexites',
    name: 'PPA de 13 DTS ou plus',
    priceMillimes: 350000,
    imageUrl: '/assets/aistudio/PLAQUE_POUR_PPA_c2f60494.jpg',
  },
  {
    id: 'flex-total',
    categoryId: 'flexites',
    name: 'P total (sup ou inf)',
    priceMillimes: 400000,
    imageUrl: '/assets/aistudio/PROTHESE_TOTAL_FLEXITE_5cc29626.jpg',
  },

  // Les réparations
  {
    id: 'rep-adj-dt',
    categoryId: 'reparations',
    name: 'Adjonction 1 DT',
    priceMillimes: 25000,
    imageUrl: '/assets/aistudio/ADJONCTION_UNE_DENT_7011b6aa.png',
  },
  {
    id: 'rep-adj-crochet',
    categoryId: 'reparations',
    name: 'Adjonction 1 crochet',
    priceMillimes: 25000,
    imageUrl: '/assets/aistudio/ADJONCTION_1_CROCHET_22841055.webp',
  },
  {
    id: 'rep-simple',
    categoryId: 'reparations',
    name: 'Réparation',
    priceMillimes: 25000,
    imageUrl: '/assets/aistudio/REPARATION_d91d018d.png',
  },
  {
    id: 'rep-renfort',
    categoryId: 'reparations',
    name: 'Réparation avec renfort',
    priceMillimes: 30000,
    imageUrl: '/assets/aistudio/REPARATION_AVEC_grille-de-renfort-resine-acier-dentaurum_487c39c0.jpg',
  },
  {
    id: 'rep-grille',
    categoryId: 'reparations',
    name: 'Grille de renfort',
    priceMillimes: 50000,
    imageUrl: '/assets/aistudio/GRILLE_DE_RENFORT_8ec1f019.jfif',
  },
  {
    id: 'rep-rebasage',
    categoryId: 'reparations',
    name: 'Rebasage',
    priceMillimes: 50000,
    imageUrl: '/assets/aistudio/REBSAGE_2c86382f.jpg',
  },
  {
    id: 'rep-rebasage-molle',
    categoryId: 'reparations',
    name: 'Rebasage avec la résine molle',
    priceMillimes: 100000,
    imageUrl: '/assets/aistudio/REBASAGE_AVEC_RESINE_MOLLE_f9576162.jpg',
  },
  {
    id: 'rep-integrale',
    categoryId: 'reparations',
    name: 'Intégrale',
    priceMillimes: 80000,
    imageUrl: '/assets/aistudio/INTEGRALE_4da1bfa8.jpg',
  },

  // Orthodontie
  {
    id: 'ortho-blanch-fournie',
    categoryId: 'orthodontie',
    name: 'Gouttière de blanchiment (plaque fournie)',
    priceMillimes: 40000,
    imageUrl: '/assets/aistudio/GOUTTIERE_DE_BLANCHIMENT_OLAQUE_FOURNIE_455a9263.jfif',
  },
  {
    id: 'ortho-blanch',
    categoryId: 'orthodontie',
    name: 'Gouttière de blanchiment',
    priceMillimes: 60000,
    imageUrl: '/assets/aistudio/GOUTTIERE_DE_BLANCHIMENT_2eca02e2.jpg',
  },
  {
    id: 'ortho-relaxation',
    categoryId: 'orthodontie',
    name: 'Gouttière de relaxation',
    priceMillimes: 60000,
    imageUrl: '/assets/aistudio/GIUTIERE_DE_RELAXATION_e11fe88f.jfif',
  },
  {
    id: 'ortho-contention',
    categoryId: 'orthodontie',
    name: 'Gouttière de contention',
    priceMillimes: 80000,
    imageUrl: '/assets/aistudio/GOUTTIERE_DE_CONTENTION_8be8c690.jpg',
  },

  // Impression
  {
    id: 'imp-model',
    categoryId: 'impression',
    name: 'Model imprimé (sup + inf)',
    priceMillimes: 40000,
    imageUrl: '/assets/aistudio/MODELE_IMPRIME_76b9b83c.jpg',
  },

  // Prothèses conjointes
  {
    id: 'conj-waxup',
    categoryId: 'conjointes',
    name: 'Wax up',
    priceMillimes: 5000,
    imageUrl: '/assets/aistudio/wax_up_72d9cdd2.jpg',
  },
  {
    id: 'conj-fausse-gencive',
    categoryId: 'conjointes',
    name: 'Fausse gencive',
    priceMillimes: 15000,
    imageUrl: '/assets/aistudio/FAUSSE_GENCIVE_4d99b717.jfif',
  },
  {
    id: 'conj-rep-ccm',
    categoryId: 'conjointes',
    name: 'Réparation CCM',
    priceMillimes: 50000,
    imageUrl: '/assets/aistudio/REPARATION_CCM_faa4111b.webp',
  },
  {
    id: 'conj-jacket-resine',
    categoryId: 'conjointes',
    name: 'Jacket résine',
    priceMillimes: 25000,
    imageUrl: '/assets/aistudio/COURONNE_PMMA_9edd5d7b.webp',
  },
  {
    id: 'conj-inlaycore',
    categoryId: 'conjointes',
    name: 'Inlaycore',
    priceMillimes: 25000,
    imageUrl: '/assets/aistudio/INLAY_CORE_4e4adf88.jpg',
  },
  {
    id: 'conj-inlaycore-clavette',
    categoryId: 'conjointes',
    name: 'Inlaycore à clavette',
    priceMillimes: 50000,
    imageUrl: '/assets/aistudio/INLAY_CORE_A_CLAVETTE_bb4847a7.jpg',
  },
  {
    id: 'conj-pilier-calcinable',
    categoryId: 'conjointes',
    name: 'Pilier calcinable',
    priceMillimes: 40000,
    imageUrl: '/assets/aistudio/PILIER_CALCINABLE_d6ded4fc.jpg',
  },
  {
    id: 'conj-c-coulee',
    categoryId: 'conjointes',
    name: 'C. coulée',
    priceMillimes: 50000,
    imageUrl: '/assets/aistudio/COURONNE_COULEE_ed5f87df.jfif',
  },

  // Céramo-métallique
  {
    id: 'ccm-civ',
    categoryId: 'ceramo-metallique',
    name: 'CIV céramique',
    priceMillimes: 80000,
    imageUrl: '/assets/aistudio/CIV_CERAMIQUE_7140696b.jpg',
  },
  {
    id: 'ccm-civ-retour',
    categoryId: 'ceramo-metallique',
    name: 'CIV céramique avec retour',
    priceMillimes: 90000,
    imageUrl: '/assets/aistudio/CIV_CERAMIQUE_AVEC_RETOUR_LINGUAL_018c2b75.jfif',
  },
  {
    id: 'ccm-couronne',
    categoryId: 'ceramo-metallique',
    name: 'Couronne céramo-métallique',
    priceMillimes: 100000,
    imageUrl: '/assets/aistudio/COURONNE_CERAMO_METALLIQUE_1011a310.jpg',
  },
  {
    id: 'ccm-implant',
    categoryId: 'ceramo-metallique',
    name: 'CCM sur implant',
    priceMillimes: 140000,
    imageUrl: '/assets/aistudio/CCM_SUR_IMPLANT_bf93a312.jpg',
  },
  {
    id: 'ccm-barre-allon4',
    categoryId: 'ceramo-metallique',
    name: 'Barre pour All on 4',
    priceMillimes: 450000,
    imageUrl: '/assets/aistudio/BARRE_ALL_ON_4_6e5997f5.jpg',
  },
  {
    id: 'ccm-bridge-complet',
    categoryId: 'ceramo-metallique',
    name: 'Bridge complet sur implant',
    priceMillimes: 2300000,
    imageUrl: '/assets/aistudio/BRIDGE_COMPLET_SUR_IMPLANT_6446c571.jpg',
  },
  {
    id: 'ccm-bridge-complet-prov',
    categoryId: 'ceramo-metallique',
    name: 'Bridge complet + bridge provisoire',
    priceMillimes: 2500000,
    imageUrl: '/assets/aistudio/BRIDGE_COMPLET_HYBRIDE_918181ee.jpg',
  },

  // Zircone – Vitro-céramique
  {
    id: 'zir-chape',
    categoryId: 'zircone-vitro',
    name: 'Chape en zircone',
    priceMillimes: 60000,
    imageUrl: '/assets/aistudio/CHAPPE_EN_ZIRCONE_a5d2d07f.jpg',
  },
  {
    id: 'zir-ailette',
    categoryId: 'zircone-vitro',
    name: 'Ailette zircone',
    priceMillimes: 60000,
    imageUrl: '/assets/aistudio/AILETTE_EN_ZIRCONE_3b464a85.jpg',
  },
  {
    id: 'zir-armature-implant',
    categoryId: 'zircone-vitro',
    name: 'Armature zircone sur implant',
    priceMillimes: 100000,
    imageUrl: '/assets/aistudio/ARMATURE_ZIRCONE_SUR_IMPLANT_e110a9a3.jpg',
  },
  {
    id: 'zir-facette-vitro',
    categoryId: 'zircone-vitro',
    name: 'Facette en vitro-céramique',
    priceMillimes: 150000,
    imageUrl: '/assets/aistudio/FACETTE_EN_VITRO_CERAMIQUE_0164ce29.png',
  },
  {
    id: 'zir-facette-vitro-strat',
    categoryId: 'zircone-vitro',
    name: 'Facette en vitro-céramique stratifiée',
    priceMillimes: 250000,
    imageUrl: '/assets/aistudio/FACETTE_EN_VITRO_CERAMIQUE_STRATIFIEE_2c63bf45.jpg',
  },
  {
    id: 'zir-inlay-onlay',
    categoryId: 'zircone-vitro',
    name: 'Inlay onlay en vitro-céramique',
    priceMillimes: 150000,
    imageUrl: '/assets/aistudio/INLAYONLAY_EN_VITRO_CERAMIQUE_dd9f4eb8.webp',
  },
  {
    id: 'zir-couronne-vitro',
    categoryId: 'zircone-vitro',
    name: 'Couronne en vitro-céramique',
    priceMillimes: 150000,
    imageUrl: '/assets/aistudio/COURONNE_VITRO_CERAMIQUE_bcf3aebb.jfif',
  },
  {
    id: 'zir-emax-cad',
    categoryId: 'zircone-vitro',
    name: 'Couronne E-MAX CAD',
    priceMillimes: 160000,
    imageUrl: '/assets/aistudio/COURONNE_EMAX_CAD_45873629.jpg',
  },
  {
    id: 'zir-civ',
    categoryId: 'zircone-vitro',
    name: 'CIV zircone',
    priceMillimes: 90000,
    imageUrl: '/assets/aistudio/CIV_ZIRCONE_4132f8d0.jfif',
  },
  {
    id: 'zir-full',
    categoryId: 'zircone-vitro',
    name: 'Couronne full zircone',
    priceMillimes: 120000,
    imageUrl: '/assets/aistudio/Couronne-full-Zircone_b3c6ac57.jpg',
  },
  {
    id: 'zir-chappe-montage',
    categoryId: 'zircone-vitro',
    name: 'Chappe en zircone + montage céramique',
    priceMillimes: 160000,
    imageUrl: '/assets/aistudio/COURONNE_EN_ZIRCONE_STRATIFIEE_c53b5fdd.jpg',
  },
  {
    id: 'zir-full-implant',
    categoryId: 'zircone-vitro',
    name: 'Full zircone sur implant',
    priceMillimes: 160000,
    imageUrl: '/assets/aistudio/FULL_ZIRCONE_SUR_IMPLANT_1b619b35.jfif',
  },
  {
    id: 'zir-strat-implant',
    categoryId: 'zircone-vitro',
    name: 'Couronne en zircone stratifiée sur implant',
    priceMillimes: 220000,
    imageUrl: '/assets/aistudio/COURONNE_EN_ZIRCONE_STRATIFIEE_SUR_IMPLANT_adfd673c.webp',
  },
];

/**
 * Additional laboratory works provided with real photographs, quoted on request
 * (no fixed tariff invented outside the official PDF price list).
 */
export const EXTRA_ON_DEMAND_ITEMS: OnDemandWork[] = [
  {
    id: 'devis-guide-chirurgical',
    categoryId: 'impression',
    name: 'Guide chirurgical 3D',
    imageUrl: '/assets/aistudio/guide-chirurgical_70a89679.jpg',
  },
  {
    id: 'devis-barre-chrome-cobalt',
    categoryId: 'ceramo-metallique',
    name: 'Barre en chrome-cobalt',
    imageUrl: '/assets/aistudio/BARRE_EN_CHROME_COBALT_4ff3518d.jfif',
  },
  {
    id: 'devis-barre-titane',
    categoryId: 'ceramo-metallique',
    name: 'Barre en titane transvissée',
    imageUrl: '/assets/aistudio/BARRE_EN_TITANE_TRANSVISSE_45f2dd14.jfif',
  },
  {
    id: 'devis-bridge-zircone-barre',
    categoryId: 'zircone-vitro',
    name: 'Bridge complet en zircone + barre',
    imageUrl: '/assets/aistudio/BRIDGE_COMPLET_EN_ZIRCONE___BARRE_e76eb419.webp',
  },
  {
    id: 'devis-bridge-hybride-barre-fg',
    categoryId: 'zircone-vitro',
    name: 'Bridge complet hybride (barre + fausse gencive)',
    imageUrl: '/assets/aistudio/BRIDGE_COMPLET_HYBRIDE_BARRE__FAUSSE_GENCIVE_d1af85de.webp',
  },
  {
    id: 'devis-bridge-pmma-implant',
    categoryId: 'conjointes',
    name: 'Bridge complet PMMA sur implant',
    imageUrl: '/assets/aistudio/BRIDGE_COMPLET_PMMA_SUR_IMPLANT_880c246e.jfif',
  },
  {
    id: 'devis-bridge-complet-zircone',
    categoryId: 'zircone-vitro',
    name: 'Bridge complet en zircone',
    imageUrl: '/assets/aistudio/BRIDGE_COMPLET_EN_ZIRCONE_0c0e174a.jpg',
  },
  {
    id: 'devis-couronne-hybride-unitaire',
    categoryId: 'zircone-vitro',
    name: 'Couronne hybride unitaire',
    imageUrl: '/assets/aistudio/COURONNE_HYBRIDE_UNITAIRE_26bb65be.jpg',
  },
  {
    id: 'devis-couronne-pmma-implant',
    categoryId: 'conjointes',
    name: 'Couronne PMMA sur implant',
    imageUrl: '/assets/aistudio/COURONNE_PMMA_SUR_IMPLANT_8ca525ba.jpg',
  },
  {
    id: 'devis-crochet-visiclear',
    categoryId: 'amovibles',
    name: 'Crochet VisiClear',
    imageUrl: '/assets/aistudio/CROCHET_VISIO_CLEAR_300b2db8.jpg',
  },
  {
    id: 'devis-i-bar',
    categoryId: 'amovibles',
    name: 'I-Bar',
    imageUrl: '/assets/aistudio/I_BAR_e8025270.jpg',
  },
  {
    id: 'devis-prothese-totale-uni',
    categoryId: 'amovibles',
    name: 'Prothèse totale (sup ou inf)',
    imageUrl: '/assets/aistudio/PROTHESE_TOTALE_SUP_OU_INF_06aa06a1.jfif',
  },
  {
    id: 'devis-complet-sup-inf',
    categoryId: 'amovibles',
    name: 'Complet (sup + inf)',
    imageUrl: '/assets/aistudio/COMPLET_SUP___INF_95201dcd.jpg',
  },
  {
    id: 'devis-gouttiere-protege-dent',
    categoryId: 'orthodontie',
    name: 'Gouttière protège-dents',
    imageUrl: '/assets/aistudio/GOUTTIERE_DE_PROTEGE_DENT_5068977a.jfif',
  },
];

export const WORKFLOW_STEPS = [
  {
    index: '01.',
    title: 'Réception & validation',
    description:
      'Collecte de vos empreintes physiques ou réception de vos fichiers numériques (STL) accompagnés de la fiche de laboratoire et de la teinte.',
  },
  {
    index: '02.',
    title: 'Conception & réalisation',
    description:
      'Modélisation et fabrication soignée selon la technique retenue : zircone, vitro-céramique E-MAX CAD, céramo-métallique, PEEK ou impression.',
  },
  {
    index: '03.',
    title: 'Contrôle qualité',
    description:
      'Vérification de l’adaptation marginale, des points de contact, de l’occlusion et de l’harmonie esthétique avant expédition.',
  },
  {
    index: '04.',
    title: 'Livraison & suivi',
    description:
      'Mise à disposition rapide pour votre cabinet à Sousse et ses environs, avec suivi attentif de chaque essai et retouche éventuelle.',
  },
] as const;

/**
 * Formats an integer millime value matching the lab's PDF format (e.g. 300.000 or 2.500.000).
 */
export function formatMillimes(millimes: number): string {
  const whole = Math.floor(millimes / 1000);
  const fraction = String(Math.abs(millimes % 1000)).padStart(3, '0');
  const wholeFormatted = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${wholeFormatted}.${fraction}`;
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function getCategoryById(id: CategoryId): CategoryInfo | undefined {
  return CATEGORIES.find((c) => c.id === id);
}
