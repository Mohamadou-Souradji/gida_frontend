import { Pipe, PipeTransform } from '@angular/core';
import { I18nService } from '../../core/services/i18n.service';
import { environment } from '../../../environments/environment';
import { nomAffiche, Utilisateur } from '../models/user.model';

/** Traduction francais -> haoussa : {{ 'Enregistrer' | t }}. Impur pour suivre le changement de langue. */
@Pipe({ name: 't', pure: false })
export class TraductionPipe implements PipeTransform {
  constructor(private i18n: I18nService) {}

  transform(texte: string): string {
    return this.i18n.t(texte);
  }
}

/** Montant en FCFA avec separateurs : 1 500 000 FCFA. */
@Pipe({ name: 'fcfa' })
export class FcfaPipe implements PipeTransform {
  transform(montant: number | null | undefined): string {
    if (montant === null || montant === undefined) {
      return '-';
    }
    return `${Math.round(montant).toLocaleString('fr-FR').replace(/ | /g, ' ')} FCFA`;
  }
}

/** URL absolue d'un fichier uploade (/files/x.jpg -> http://api/files/x.jpg). */
@Pipe({ name: 'fichier' })
export class FichierPipe implements PipeTransform {
  transform(url: string | null | undefined): string {
    if (!url) {
      return '';
    }
    return url.startsWith('http') ? url : environment.fichiersBaseUrl + url;
  }
}

/** Nom affichable d'un utilisateur quel que soit son profil. */
@Pipe({ name: 'nom' })
export class NomPipe implements PipeTransform {
  transform(u: Utilisateur | null | undefined): string {
    return nomAffiche(u);
  }
}

const LIBELLES: Record<string, string> = {
  // Profils
  CLIENT_PARTICULIER: 'Client / Maître d\'ouvrage',
  ARTISAN: 'Artisan',
  ENTREPRISE_BTP: 'Entreprise BTP',
  INGENIEUR_ARCHITECTE: 'Ingénieur / Architecte',
  FOURNISSEUR_MATERIAUX: 'Fournisseur de matériaux',
  ONG_INSTITUTION: 'ONG / Institution',
  ADMINISTRATION: 'Équipe Gida Jari',
  // KYC
  NIVEAU_0_NON_VERIFIE: 'Non vérifié',
  NIVEAU_1_TELEPHONE_VERIFIE: 'Téléphone vérifié',
  NIVEAU_2_IDENTITE_DECLAREE: 'Téléphone vérifié',
  NIVEAU_3_PIECE_IDENTITE: 'Identité vérifiée',
  NIVEAU_4_JUSTIFICATIF_DOMICILE: 'Identité vérifiée',
  NIVEAU_5_DOCUMENTS_PROFESSIONNELS: 'Professionnel vérifié',
  NIVEAU_6_VERIFICATION_TERRAIN: 'Professionnel vérifié',
  EN_ATTENTE: 'En attente',
  APPROUVE: 'Approuvé',
  REJETE: 'Refusé',
  // Escrow
  DRAFT: 'En attente du dépôt',
  PENDING_PAYMENT: 'Paiement en cours',
  FUNDED: 'Argent déposé',
  PARTIAL_RELEASE: 'Paiement partiel',
  COMPLETED: 'Terminé',
  DISPUTED: 'Réclamation',
  RESOLVED_CLIENT: 'Réclamation : client',
  RESOLVED_PROVIDER: 'Réclamation : prestataire',
  REFUNDED: 'Remboursé',
  // Jalons
  A_FAIRE: 'À faire',
  SOUMIS: 'À valider',
  VALIDE: 'Validé',
  LITIGE: 'Suspendue (réclamation)',
  // AO / candidatures / propositions
  BROUILLON: 'Brouillon',
  PUBLIE: 'Publié',
  EN_DEPOUILLEMENT: 'En dépouillement',
  ATTRIBUE: 'Attribué',
  CLOTURE: 'Clôturé',
  ANNULE: 'Annulé',
  SOUMISE: 'Soumise',
  EN_EVALUATION: 'En évaluation',
  RETENUE: 'Retenue',
  REJETEE: 'Non retenue',
  ENVOYEE: 'Envoyée',
  ACCEPTEE: 'Acceptée',
  REFUSEE: 'Refusée',
  // Mobile Money
  AMANA: 'Amana',
  NITA: 'Nita',
  AIRTEL_MONEY: 'Airtel Money',
  ZAMANI_CASH: 'Zamani Cash',
  MOOV_MONEY: 'Moov Money',
  AVAILABLE_NOW: 'Disponible',
  UNAVAILABLE: 'Indisponible',
  // Back-office : etat des projets
  ATTENTE_PAIEMENT: 'Attente de paiement',
  EN_COURS: 'En cours',
  TERMINE: 'Terminé',
  // Back-office : roles de l'equipe
  SUPER_ADMIN: 'Super-admin',
  OPERATEUR_KYC: 'Opérateur KYC',
  GESTIONNAIRE_FINANCES: 'Gestionnaire finances',
  LECTEUR: 'Consultation seule',
  SANS_PROFIL: 'Sans profil',
  STANDARD: 'Standard (2 %)',
  PREMIUM: 'Premium (1,5 %)',
  PRO: 'Pro (1 %)',
  EN_ATTENTE_DU_DEPOT: 'En attente du dépôt',
  EN_RECLAMATION: 'En réclamation',
  A_VENIR: 'À venir',
  ARGENT_SECURISE: 'Argent déposé',
  PREUVE_ENVOYEE: 'Preuve envoyée',
  CORRECTION_DEMANDEE: 'Correction demandée',
  VALIDEE: 'Validée',
  VERSEE: 'Versée',
  ANNULEE: 'Annulée',
  // Devis, propositions, reclamations, projets (dossier P1)
  ENVOYE: 'Envoyé',
  VU: 'Vu',
  ACCEPTE_EN_ATTENTE: 'Accepté, en attente',
  CONFIRME: 'Confirmé',
  NON_RETENU: 'Non retenu',
  RETIRE: 'Retiré',
  EXPIRE: 'Expiré',
  REMPLACE: 'Remplacé',
  REMPLACEE: 'Remplacée',
  RETIREE: 'Retirée',
  PRESTATAIRE_CHOISI: 'Prestataire choisi',
  OUVERTE: 'Ouverte',
  EN_MEDIATION: 'En médiation',
  RESOLUE: 'Résolue',
  VERSER: 'Verser au prestataire',
  REMBOURSER: 'Rembourser le client',
  PARTAGER: 'Partager',
  REPRENDRE: 'Reprendre l\'étape',
  CLIENT: 'Client',
  PRESTATAIRE: 'Prestataire',
  INGENIEUR_SUIVI: 'Ingénieur de suivi',
  TELEPHONE_VERIFIE: 'Téléphone vérifié',
  IDENTITE_VERIFIEE: 'Identité vérifiée',
  DECISION_EQUIPE: 'Décision de l\'équipe',
  ANCIEN_MEMBRE: 'Ancien membre',
  PROFESSIONNEL_VERIFIE: 'Professionnel vérifié',
  // Contrats, avenants, proces-verbaux (DC-01 a DC-04)
  A_SIGNER: 'À signer',
  SIGNE: 'Signé',
  PROPOSE: 'Proposé',
  ACCEPTE: 'Accepté',
  AJOUT_ETAPE: 'Étape ajoutée',
  MODIF_ETAPE: 'Étape modifiée',
  DELAI: 'Délai modifié',
  CONSTAT_ETAPE: 'Constat d\'étape',
  RECEPTION: 'Réception',
  SANS_RESERVES: 'Sans réserves',
  AVEC_RESERVES: 'Avec réserves',
};

const CLASSES: Record<string, string> = {
  FUNDED: 'badge-info', PARTIAL_RELEASE: 'badge-info', COMPLETED: 'badge-success', DISPUTED: 'badge-danger',
  RESOLVED_CLIENT: 'badge-gold', RESOLVED_PROVIDER: 'badge-gold', REFUNDED: 'badge-gold', DRAFT: 'badge-warning',
  PENDING_PAYMENT: 'badge-warning', A_FAIRE: '', SOUMIS: 'badge-warning', VALIDE: 'badge-success', REJETE: 'badge-danger',
  LITIGE: 'badge-danger', PUBLIE: 'badge-info', ATTRIBUE: 'badge-success', CLOTURE: '', RETENUE: 'badge-success',
  REJETEE: 'badge-danger', SOUMISE: 'badge-info', EN_EVALUATION: 'badge-warning', ENVOYEE: 'badge-info',
  ACCEPTEE: 'badge-success', REFUSEE: 'badge-danger', APPROUVE: 'badge-success', EN_ATTENTE: 'badge-warning',
  AVAILABLE_NOW: 'badge-success', UNAVAILABLE: '',
  ATTENTE_PAIEMENT: 'badge-warning', EN_COURS: 'badge-info', TERMINE: 'badge-success', BROUILLON: '',
  SUPER_ADMIN: 'badge-gold', OPERATEUR_KYC: 'badge-info', GESTIONNAIRE_FINANCES: 'badge-success', LECTEUR: '',
  ENVOYE: 'badge-info', VU: 'badge-info', ACCEPTE_EN_ATTENTE: 'badge-warning', CONFIRME: 'badge-success',
  NON_RETENU: '', RETIRE: 'badge-danger', EXPIRE: '', REMPLACE: '', REMPLACEE: '', RETIREE: 'badge-danger',
  PRESTATAIRE_CHOISI: 'badge-success', OUVERTE: 'badge-danger', EN_MEDIATION: 'badge-warning', RESOLUE: 'badge-success',
  EN_ATTENTE_DU_DEPOT: 'badge-warning', EN_RECLAMATION: 'badge-danger', ANNULE: 'badge-danger',
  DECISION_EQUIPE: 'badge-info', IDENTITE_VERIFIEE: 'badge-success', PROFESSIONNEL_VERIFIE: 'badge-gold', TELEPHONE_VERIFIE: 'badge-info'
};

/** Libelle francais d'un code (statut, profil, niveau KYC, operateur), traduit en haoussa si besoin. */
@Pipe({ name: 'libelle', pure: false })
export class LibellePipe implements PipeTransform {
  constructor(private i18n: I18nService) {}

  transform(code: string | null | undefined): string {
    if (!code) {
      return '-';
    }
    return this.i18n.t(LIBELLES[code] ?? code);
  }
}

/** Classe CSS de badge associee a un statut. */
@Pipe({ name: 'badge' })
export class BadgePipe implements PipeTransform {
  transform(code: string | null | undefined): string {
    return 'badge ' + (CLASSES[code ?? ''] ?? '');
  }
}
