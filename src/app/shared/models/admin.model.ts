/** Types du back-office, alignes sur com.gidajari.dto.AdminVues. */

export type RoleAdmin = 'SUPER_ADMIN' | 'OPERATEUR_KYC' | 'GESTIONNAIRE_FINANCES' | 'LECTEUR';
export type PermissionAdmin = 'KYC_DECIDER' | 'LITIGES_TRANCHER' | 'FINANCES_EXPORTER' | 'EQUIPE_GERER'
  | 'RECLAMATIONS_DECIDER' | 'COMPTES_GERER' | 'CONTENU_MODERER' | 'VERIFICATION_MODIFIER' | 'CHANTIERS_ANNULER'
  | 'CONVERSATIONS_LIRE';
export type EtatProjet = 'BROUILLON' | 'PUBLIE' | 'ATTENTE_PAIEMENT' | 'EN_COURS' | 'LITIGE' | 'TERMINE' | 'RETIRE';

export const ROLES_ADMIN: RoleAdmin[] = ['SUPER_ADMIN', 'OPERATEUR_KYC', 'GESTIONNAIRE_FINANCES', 'LECTEUR'];
export const ETATS_PROJET: EtatProjet[] = ['BROUILLON', 'PUBLIE', 'ATTENTE_PAIEMENT', 'EN_COURS', 'LITIGE', 'TERMINE', 'RETIRE'];
export const STATUTS_SEQUESTRE = ['DRAFT', 'PENDING_PAYMENT', 'FUNDED', 'PARTIAL_RELEASE', 'COMPLETED',
  'DISPUTED', 'RESOLVED_CLIENT', 'RESOLVED_PROVIDER', 'REFUNDED'];

export interface MoiAdmin {
  role: RoleAdmin | null;
  permissions: PermissionAdmin[];
}

export interface Personne {
  id: string;
  nom: string;
  phone: string;
  profileType: string;
  kycLevel: string;
  actif: boolean;
}

export interface PointMensuel {
  mois: string;
  inscriptions: number;
  volumeFcfa: number;
  commissionsFcfa: number;
  retraitsFcfa: number;
}

export interface Alerte {
  niveau: 'danger' | 'warning' | 'info';
  message: string;
  lien: string;
}

export interface TableauDeBord {
  utilisateurs: number;
  nouveaux30j: number;
  comptesSuspendus: number;
  utilisateursParProfil: Record<string, number>;
  utilisateursParKyc: Record<string, number>;
  projets: number;
  projetsPublies: number;
  projetsAvecPrestataire: number;
  appelsOffres: number;
  produitsCatalogue: number;
  volumeSecuriseFcfa: number;
  enSequestreFcfa: number;
  libereFcfa: number;
  commissionsFcfa: number;
  retraitsFcfa: number;
  litigesOuverts: number;
  kycEnAttente: number;
  jalonsEnAttente: number;
  sequestreParStatut: { statut: string; nombre: number; montantFcfa: number }[];
  serieMensuelle: PointMensuel[];
  alertes: Alerte[];
  genereLe: string;
}

export interface ProjetLigne {
  id: string;
  titre: string;
  localisation: string;
  typeProjet: string;
  budgetEstimeFcfa: number | null;
  createdAt: string;
  etat: EtatProjet;
  client: Personne;
  prestataire: Personne | null;
  jalons: number;
  jalonsValides: number;
  montantSequestreFcfa: number | null;
  montantLibereFcfa: number | null;
  transactionId: string | null;
  statutSequestre: string | null;
}

export interface TransactionLigne {
  id: string;
  projetId: string;
  projetTitre: string;
  payeur: Personne;
  beneficiaire: Personne;
  montantTotalFcfa: number;
  montantLibereFcfa: number;
  commissionsFcfa: number;
  niveauCommission: string;
  statut: string;
  operateurMobileMoney: string | null;
  numeroPayeur: string | null;
  referencePaiement: string | null;
  motifLitige: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface TrancheLigne {
  id: string;
  jalonId: string | null;
  jalonLibelle: string | null;
  montantFcfa: number;
  commissionFcfa: number | null;
  montantNetFcfa: number | null;
  libere: boolean;
  libereLe: string | null;
}

export interface TransactionDetail {
  transaction: TransactionLigne;
  tranches: TrancheLigne[];
}

export interface ProjetDetail {
  resume: ProjetLigne;
  description: string | null;
  jalons: { id: string; libelle: string; ordre: number; statut: string; montantFcfa: number;
    preuvePhotoUrls: string | null; soumisLe: string | null; valideLe: string | null; commentaireClient: string | null }[];
  transactions: TransactionDetail[];
}

export interface RetraitLigne {
  id: string;
  utilisateur: Personne;
  operateur: string;
  numero: string;
  montantFcfa: number;
  reference: string | null;
  createdAt: string;
}

export interface PageAdmin<T> {
  elements: T[];
  total: number;
  page: number;
  taille: number;
}

export interface MembreEquipe {
  id: string | null;
  phone: string;
  nom: string | null;
  role: RoleAdmin;
  actif: boolean;
  amorcage: boolean;
  aUnCompte: boolean;
  createdAt: string | null;
}

// ---------------------------------------------------------------- back-office "la main sur tout"

export const PROFILS = ['CLIENT_PARTICULIER', 'ARTISAN', 'ENTREPRISE_BTP', 'INGENIEUR_ARCHITECTE',
  'FOURNISSEUR_MATERIAUX', 'ONG_INSTITUTION'];
export const NIVEAUX_KYC = ['NIVEAU_0_NON_VERIFIE', 'NIVEAU_1_TELEPHONE_VERIFIE', 'NIVEAU_2_IDENTITE_DECLAREE',
  'NIVEAU_3_PIECE_IDENTITE', 'NIVEAU_4_JUSTIFICATIF_DOMICILE', 'NIVEAU_5_DOCUMENTS_PROFESSIONNELS',
  'NIVEAU_6_VERIFICATION_TERRAIN'];
export const STATUTS_DEVIS = ['ENVOYE', 'VU', 'ACCEPTE_EN_ATTENTE', 'CONFIRME', 'NON_RETENU', 'RETIRE', 'EXPIRE', 'REMPLACE'];

export interface UtilisateurLigne {
  id: string; nom: string; phone: string; email: string | null; profileType: string; kycLevel: string;
  badges: string[]; actif: boolean; compteTest: boolean; adminRole: string | null; metier: string | null;
  zone: string | null; inscritLe: string; projets: number; devis: number; chantiers: number; soldeFcfa: number;
  noteMoyenne: number | null; nombreAvis: number;
}
export interface ProjetResume { id: string; titre: string; statut: string; localisation: string; budgetFcfa: number | null; devisRecus: number; createdAt: string; }
export interface DevisResume {
  id: string; projetId: string; projetTitre: string; client: Personne; prestataire: Personne; statut: string;
  version: number; montantTotalFcfa: number; delai: string; etapes: number; createdAt: string; valideJusquAu: string;
}
export interface PropositionResume {
  id: string; projetId: string; projetTitre: string; client: Personne; expert: Personne; titre: string;
  statut: string; montantTotalFcfa: number; createdAt: string;
}
export interface ChantierResume {
  id: string; projetId: string; projetTitre: string; role: string; client: Personne; prestataire: Personne;
  statut: string; montantTotalFcfa: number; montantDeposeFcfa: number; montantVerseFcfa: number; createdAt: string;
}
export interface ReclamationResume {
  id: string; chantierId: string; projetTitre: string; etape: number; auteur: Personne; motif: string;
  statut: string; decision: string | null; decisionTexte: string | null; createdAt: string;
}
export interface AvisLigne {
  id: string; projetTitre: string; auteur: Personne; destinataire: Personne; note: number; commentaire: string | null;
  masque: boolean; motifMasquage: string | null; createdAt: string;
}
export interface ProduitLigne {
  id: string; nom: string; categorie: string | null; unite: string | null; prixUnitaireFcfa: number; stock: number | null;
  visible: boolean; fournisseur: Personne; createdAt: string;
}
export interface AppelOffreLigne { id: string; titre: string; institution: Personne; statut: string; candidatures: number; dateLimite: string; createdAt: string; }
export interface ConversationResume { id: string; projetTitre: string | null; avec: Personne; messages: number; dernierMessage: string | null; }
export interface MessageLigne { id: string; expediteur: Personne; contenu: string; lu: boolean; createdAt: string; }
export interface JournalLigne { action: string; detail: string | null; admin: string; date: string; }

export interface UtilisateurFiche {
  resume: UtilisateurLigne;
  profil: Record<string, any>;
  motifSuspension: string | null;
  suspenduLe: string | null;
  argent: { soldeFcfa: number; retireFcfa: number; recuFcfa: number; payeFcfa: number };
  projets: ProjetResume[];
  devis: DevisResume[];
  propositions: PropositionResume[];
  chantiers: ChantierResume[];
  reclamations: ReclamationResume[];
  documents: any[];
  avisRecus: AvisLigne[];
  avisDonnes: AvisLigne[];
  produits: ProduitLigne[];
  appelsOffres: AppelOffreLigne[];
  retraits: RetraitLigne[];
  vitrine: any[];
  conversations: ConversationResume[];
  historiqueAdmin: JournalLigne[];
}

export interface ReclamationVueAdmin {
  reclamation: any; chantierTitre: string; auteurNom: string; jeSuisLAuteur: boolean; peutRetirer: boolean;
  encadre: Record<string, string>;
}

/** Historique des verifications (GET /api/admin/kyc/historique). */
export interface KycLigne {
  id: string; utilisateur: Personne; profileType: string; niveauVise: string; typeDocument: string;
  documentUrl: string | null; statut: 'EN_ATTENTE' | 'APPROUVE' | 'REJETE' | 'DECISION_EQUIPE'; commentaire: string | null;
  soumisLe: string; traiteLe: string | null; traitePar: Personne | null; traiteParRole: string | null;
}
export interface DecisionsMembre { membre: Personne; role: string; approuves: number; refuses: number; decisionsDirectes: number; }
export interface KycHistorique { page: PageAdmin<KycLigne>; parStatut: Record<string, number>; parMembre: DecisionsMembre[]; }
