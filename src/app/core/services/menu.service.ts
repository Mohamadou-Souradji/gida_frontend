import { Injectable } from '@angular/core';
import { AuthService } from './auth.service';
import { ProfileType } from '../../shared/models/user.model';

export interface LienMenu {
  libelle: string;
  icone: string;
  lien: string;
  /** Parametres de requete (ex. onglet de l'annuaire). */
  query?: Record<string, string>;
  /** Actif seulement sur le chemin exact (tableau de bord). */
  exact?: boolean;
  /** Pastille : 'notifications' | 'messages'. */
  pastille?: 'notifications' | 'messages';
  /** Options de routerLinkActive, calculees une fois (objet stable pour la detection de changements). */
  options?: any;
}

export interface SectionMenu {
  titre: string;
  liens: LienMenu[];
}

/**
 * Menu lateral : tous les liens importants de chaque profil, plus la communication, le compte
 * et, pour l'equipe, toute l'administration. Une seule source pour l'ordinateur et le mobile.
 */
@Injectable({ providedIn: 'root' })
export class MenuService {
  constructor(private auth: AuthService) {}

  sections(): SectionMenu[] {
    const profil = this.auth.getProfileType();
    const sections: SectionMenu[] = [];
    // Demande 9 : le compte d'equipe n'a que l'administration (aucun espace metier, aucune verification).
    if (profil === 'ADMINISTRATION') {
      sections.push({ titre: 'Administration', liens: ADMIN });
      sections.push({ titre: 'Compte', liens: [
        { libelle: 'Notifications', icone: 'bell', lien: '/compte/notifications', pastille: 'notifications' },
        { libelle: 'Mon compte', icone: 'wallet', lien: '/compte', exact: true }
      ] });
      return this.finir(sections);
    }
    if (profil) {
      sections.push({ titre: ESPACE_NOM[profil], liens: ESPACE[profil] });
    }
    sections.push({
      titre: 'Échanges',
      liens: [
        { libelle: 'Messagerie', icone: 'message', lien: '/compte/messagerie', pastille: 'messages' },
        { libelle: 'Notifications', icone: 'bell', lien: '/compte/notifications', pastille: 'notifications' }
      ]
    });
    const compte: LienMenu[] = [
      { libelle: 'Mon compte', icone: 'wallet', lien: '/compte', exact: true },
      { libelle: 'Vérification', icone: 'user-check', lien: '/compte/kyc' }
    ];
    if (profil && PROS.includes(profil)) {
      compte.push({ libelle: 'Mes réalisations', icone: 'image', lien: '/compte/portfolio' });
    }
    sections.push({ titre: 'Compte', liens: compte });
    if (this.auth.estAdmin()) {
      sections.push({ titre: 'Administration', liens: ADMIN });
    }
    return this.finir(sections);
  }

  private finir(sections: SectionMenu[]): SectionMenu[] {
    sections.forEach(s => s.liens.forEach(l => {
      if (!l.options) {
        l.options = l.query
          ? { paths: 'exact', queryParams: 'subset', matrixParams: 'ignored', fragment: 'ignored' }
          : { exact: !!l.exact };
      }
    }));
    return sections;
  }
}

const PROS: ProfileType[] = ['ARTISAN', 'ENTREPRISE_BTP', 'INGENIEUR_ARCHITECTE', 'FOURNISSEUR_MATERIAUX'];

/** AP-07 : chaque espace porte son nom en tete. */
const ESPACE_NOM: Record<Exclude<ProfileType, 'ADMINISTRATION'>, string> = {
  CLIENT_PARTICULIER: 'Espace Client', ARTISAN: 'Espace Artisan', ENTREPRISE_BTP: 'Espace Entreprise',
  INGENIEUR_ARCHITECTE: 'Espace Ingénieur', FOURNISSEUR_MATERIAUX: 'Espace Fournisseur', ONG_INSTITUTION: 'Espace ONG'
};

const ESPACE: Record<Exclude<ProfileType, 'ADMINISTRATION'>, LienMenu[]> = {
  CLIENT_PARTICULIER: [
    { libelle: 'Tableau de bord', icone: 'layout', lien: '/client', exact: true },
    { libelle: 'Nouveau projet', icone: 'plus', lien: '/client/projets/nouveau' },
    { libelle: 'Mes chantiers', icone: 'hard-hat', lien: '/client/chantiers' },
    { libelle: 'Historique des devis', icone: 'clipboard', lien: '/client/devis-historique' },
    { libelle: 'Offres des ingénieurs', icone: 'file', lien: '/client/propositions' },
    { libelle: 'Suivi par un ingénieur', icone: 'user-check', lien: '/client/suivis' },
    { libelle: 'Trouver un prestataire', icone: 'search', lien: '/client/annuaire', query: { onglet: 'pros' } },
    { libelle: 'Matériaux', icone: 'package', lien: '/client/annuaire', query: { onglet: 'materiaux' } },
    { libelle: 'Mon profil', icone: 'user', lien: '/client/profil' }
  ],
  ARTISAN: [
    { libelle: 'Tableau de bord', icone: 'layout', lien: '/artisan', exact: true },
    { libelle: 'Projets près de chez moi', icone: 'briefcase', lien: '/artisan/projets' },
    { libelle: 'Mes devis', icone: 'clipboard', lien: '/artisan/devis' },
    { libelle: 'Historique des devis', icone: 'list', lien: '/artisan/devis-historique' },
    { libelle: 'Mes chantiers', icone: 'hard-hat', lien: '/artisan/chantiers' },
    { libelle: 'Matériaux', icone: 'package', lien: '/artisan/annuaire', query: { onglet: 'materiaux' } },
    { libelle: 'Mon profil', icone: 'user', lien: '/artisan/profil' }
  ],
  ENTREPRISE_BTP: [
    { libelle: 'Appels d\'offres', icone: 'layout', lien: '/entreprise-btp', exact: true },
    { libelle: 'Projets près de chez moi', icone: 'briefcase', lien: '/entreprise-btp/projets' },
    { libelle: 'Mes offres', icone: 'clipboard', lien: '/entreprise-btp/devis' },
    { libelle: 'Historique des devis', icone: 'list', lien: '/entreprise-btp/devis-historique' },
    { libelle: 'Mes chantiers', icone: 'hard-hat', lien: '/entreprise-btp/chantiers' },
    { libelle: 'Matériaux', icone: 'package', lien: '/entreprise-btp/annuaire', query: { onglet: 'materiaux' } },
    { libelle: 'Mon profil', icone: 'building', lien: '/entreprise-btp/profil' }
  ],
  INGENIEUR_ARCHITECTE: [
    { libelle: 'Mes propositions', icone: 'file', lien: '/expert', exact: true },
    { libelle: 'Projets à étudier', icone: 'briefcase', lien: '/expert/projets' },
    { libelle: 'Demandes de suivi', icone: 'user-check', lien: '/expert/suivis' },
    { libelle: 'Chantiers suivis', icone: 'hard-hat', lien: '/expert/chantiers' },
    { libelle: 'Matériaux', icone: 'package', lien: '/expert/annuaire', query: { onglet: 'materiaux' } },
    { libelle: 'Mon profil', icone: 'user', lien: '/expert/profil' }
  ],
  FOURNISSEUR_MATERIAUX: [
    { libelle: 'Mon catalogue', icone: 'store', lien: '/fournisseur', exact: true },
    { libelle: 'Demandes de prix', icone: 'message', lien: '/compte/messagerie' },
    { libelle: 'Mon profil', icone: 'user', lien: '/fournisseur/profil' }
  ],
  ONG_INSTITUTION: [
    { libelle: 'Appels d\'offres', icone: 'layout', lien: '/ong', exact: true },
    { libelle: 'Trouver un prestataire', icone: 'search', lien: '/ong/annuaire', query: { onglet: 'pros' } },
    { libelle: 'Suivi par un ingénieur', icone: 'user-check', lien: '/ong/suivis' },
    { libelle: 'Mon profil', icone: 'building', lien: '/ong/profil' }
  ]
};

const ADMIN: LienMenu[] = [
  { libelle: 'Tableau de bord', icone: 'activity', lien: '/admin', exact: true },
  { libelle: 'Utilisateurs', icone: 'users', lien: '/admin/utilisateurs' },
  { libelle: 'Projets', icone: 'briefcase', lien: '/admin/projets' },
  { libelle: 'Devis et propositions', icone: 'clipboard', lien: '/admin/devis' },
  { libelle: 'Chantiers', icone: 'hard-hat', lien: '/admin/chantiers' },
  { libelle: 'Réclamations', icone: 'scale', lien: '/admin/reclamations' },
  { libelle: 'Vérifications', icone: 'user-check', lien: '/admin/kyc' },
  { libelle: 'Avis', icone: 'star', lien: '/admin/avis' },
  { libelle: 'Matériaux', icone: 'package', lien: '/admin/produits' },
  { libelle: 'Appels d\'offres', icone: 'file', lien: '/admin/appels-offres' },
  { libelle: 'Argent', icone: 'wallet', lien: '/admin/transactions' },
  { libelle: 'Anciens litiges', icone: 'alert', lien: '/admin/litiges' },
  { libelle: 'Équipe', icone: 'shield', lien: '/admin/equipe' },
  { libelle: 'Journal', icone: 'list', lien: '/admin/journal' }
];
