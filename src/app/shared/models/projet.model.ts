import { Utilisateur } from './user.model';
import { EscrowTransaction } from './escrow.model';

export type JalonStatus = 'A_FAIRE' | 'SOUMIS' | 'VALIDE' | 'REJETE' | 'LITIGE';

export interface Jalon {
  id: string;
  projetId?: string;
  libelle: string;
  ordre: number;
  statut: JalonStatus;
  montantFcfa: number;
  preuvePhotoUrls?: string;
  latitude?: number;
  longitude?: number;
  commentaireClient?: string;
  soumisLe?: string;
  valideLe?: string;
}

export type ProjetStatut = 'BROUILLON' | 'PUBLIE' | 'PRESTATAIRE_CHOISI' | 'TERMINE' | 'RETIRE';

export interface Projet {
  id: string;
  titre: string;
  description?: string;
  typeProjet?: string;
  localisation?: string;
  ville?: string;
  quartier?: string;
  delaiSouhaite?: string;
  photos?: string[];
  budgetEstimeFcfa?: number;
  publie: boolean;
  statut?: ProjetStatut;
  clientResume?: string;
  modifieLe?: string;
  client?: Utilisateur;
  jalons: Jalon[];
  createdAt?: string;
}

/** Projet + sequestre (null si aucun prestataire engage). */
export interface ProjetVue {
  projet: Projet;
  escrow: EscrowTransaction | null;
}

export interface PhaseEtude {
  id?: string;
  ordre?: number;
  libelle: string;
  description?: string;
  montantFcfa: number;
  dureeJours?: number;
}

export interface PropositionEtude {
  id: string;
  titre: string;
  description?: string;
  montantTotalFcfa: number;
  statut: 'BROUILLON' | 'ENVOYEE' | 'ACCEPTEE' | 'REFUSEE' | 'REMPLACEE' | 'RETIREE';
  delai?: string;
  phases: PhaseEtude[];
  projet: Projet;
  expert: Utilisateur;
  envoyeeLe?: string;
}

export interface AppelOffre {
  id: string;
  titre: string;
  cahierDesChargesTexte: string;
  dateLimiteDepot: string;
  statut: 'BROUILLON' | 'PUBLIE' | 'EN_DEPOUILLEMENT' | 'ATTRIBUE' | 'CLOTURE' | 'ANNULE';
  institution?: Utilisateur;
}

export interface CandidatureAO {
  id: string;
  propositionTechnique: string;
  montantPropositionFcfa: number;
  statut: 'SOUMISE' | 'EN_EVALUATION' | 'RETENUE' | 'REJETEE';
  candidat: Utilisateur;
  appelOffre?: AppelOffre;
  createdAt?: string;
}

export interface Produit {
  id: string;
  nom: string;
  categorie?: string;
  unite?: string;
  prixUnitaireFcfa: number;
  stockDisponible: number;
  actif: boolean;
  fournisseur?: Utilisateur;
  /** Demande 6 du 31/12 : jusqu'a 4 photos ; photoUrl = la premiere. */
  photos?: string[];
  photoUrl?: string;
}
