import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EscrowTransaction } from '../../shared/models/escrow.model';
import {
  AppelOffreLigne, AvisLigne, KycHistorique, ChantierResume, DevisResume, MessageLigne, ProduitLigne, PropositionResume,
  ReclamationVueAdmin, UtilisateurFiche, UtilisateurLigne,
  MembreEquipe, MoiAdmin, PageAdmin, PermissionAdmin, ProjetDetail, ProjetLigne, RetraitLigne,
  RoleAdmin, TableauDeBord, TransactionDetail, TransactionLigne
} from '../../shared/models/admin.model';

/**
 * Back-office (role ADMIN) : tableau de bord, projets, transactions, KYC, litiges,
 * equipe et journal. Les permissions de la session (/admin/moi) pilotent les menus ;
 * le serveur reste seul juge (403 sinon).
 */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private base = `${environment.apiBaseUrl}/admin`;

  /** Session admin courante, chargee par le shell du back-office. */
  moi: MoiAdmin | null = null;

  constructor(private http: HttpClient) {}

  chargerMoi(): Observable<MoiAdmin> {
    return this.http.get<MoiAdmin>(`${this.base}/moi`).pipe(tap(m => (this.moi = m)));
  }

  peut(permission: PermissionAdmin): boolean {
    return !!this.moi?.permissions.includes(permission);
  }

  // ---- pilotage
  tableauDeBord(): Observable<TableauDeBord> {
    return this.http.get<TableauDeBord>(`${this.base}/tableau-de-bord`);
  }

  projets(filtres: { q?: string; etat?: string; page?: number; taille?: number }): Observable<PageAdmin<ProjetLigne>> {
    return this.http.get<PageAdmin<ProjetLigne>>(`${this.base}/projets`, { params: params(filtres) });
  }

  projet(id: string): Observable<ProjetDetail> {
    return this.http.get<ProjetDetail>(`${this.base}/projets/${id}`);
  }

  transactions(filtres: { q?: string; statut?: string; page?: number; taille?: number }): Observable<PageAdmin<TransactionLigne>> {
    return this.http.get<PageAdmin<TransactionLigne>>(`${this.base}/transactions`, { params: params(filtres) });
  }

  transaction(id: string): Observable<TransactionDetail> {
    return this.http.get<TransactionDetail>(`${this.base}/transactions/${id}`);
  }

  exporterTransactions(filtres: { q?: string; statut?: string }): Observable<Blob> {
    return this.http.get(`${this.base}/transactions/export`, { params: params(filtres), responseType: 'blob' });
  }

  retraits(filtres: { q?: string; page?: number; taille?: number }): Observable<PageAdmin<RetraitLigne>> {
    return this.http.get<PageAdmin<RetraitLigne>>(`${this.base}/retraits`, { params: params(filtres) });
  }

  // ---- KYC
  kycEnAttente(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/kyc/en-attente`);
  }

  historiqueKyc(f: { statut?: string; profil?: string; traitePar?: string; q?: string; page?: number; taille?: number }): Observable<KycHistorique> {
    return this.http.get<KycHistorique>(`${this.base}/kyc/historique`, { params: params(f) });
  }

  approuverKyc(id: string): Observable<unknown> {
    return this.http.patch(`${this.base}/kyc/${id}/approuver`, {});
  }

  rejeterKyc(id: string, commentaire: string): Observable<unknown> {
    return this.http.patch(`${this.base}/kyc/${id}/rejeter`, { commentaire });
  }

  // ---- litiges
  litiges(): Observable<EscrowTransaction[]> {
    return this.http.get<EscrowTransaction[]>(`${this.base}/litiges`);
  }

  resoudre(id: string, resolution: string, commentaire: string): Observable<unknown> {
    return this.http.patch(`${this.base}/litiges/${id}/resoudre`, { resolution, commentaire });
  }

  // ---- equipe
  equipe(): Observable<MembreEquipe[]> {
    return this.http.get<MembreEquipe[]>(`${this.base}/equipe`);
  }

  ajouterMembre(phone: string, nom: string, role: RoleAdmin): Observable<MembreEquipe[]> {
    return this.http.post<MembreEquipe[]>(`${this.base}/equipe`, { phone, nom, role });
  }

  modifierMembre(id: string, changement: { role?: RoleAdmin; actif?: boolean; nom?: string }): Observable<MembreEquipe[]> {
    return this.http.patch<MembreEquipe[]>(`${this.base}/equipe/${id}`, changement);
  }

  retirerMembre(id: string): Observable<unknown> {
    return this.http.delete(`${this.base}/equipe/${id}`);
  }

  // ---- utilisateurs (qui ils sont, ce qu'ils font)
  utilisateurs(f: { q?: string; profil?: string; niveau?: string; actif?: string; page?: number; taille?: number }): Observable<PageAdmin<UtilisateurLigne>> {
    return this.http.get<PageAdmin<UtilisateurLigne>>(`${this.base}/utilisateurs`, { params: params(f) });
  }
  utilisateur(id: string): Observable<UtilisateurFiche> {
    return this.http.get<UtilisateurFiche>(`${this.base}/utilisateurs/${id}`);
  }
  changerStatut(id: string, actif: boolean, motif?: string): Observable<UtilisateurLigne> {
    return this.http.patch<UtilisateurLigne>(`${this.base}/utilisateurs/${id}/statut`, { actif, motif });
  }
  modifierProfil(id: string, champs: Record<string, string>): Observable<UtilisateurFiche> {
    return this.http.patch<UtilisateurFiche>(`${this.base}/utilisateurs/${id}/profil`, { champs });
  }
  changerNiveau(id: string, niveau: string, motif: string): Observable<UtilisateurLigne> {
    return this.http.patch<UtilisateurLigne>(`${this.base}/utilisateurs/${id}/verification`, { niveau, motif });
  }
  motDePasseTemporaire(id: string): Observable<{ motDePasseTemporaire: string; consigne: string }> {
    return this.http.post<{ motDePasseTemporaire: string; consigne: string }>(`${this.base}/utilisateurs/${id}/mot-de-passe-temporaire`, {});
  }
  envoyerMessage(id: string, titre: string, message: string): Observable<unknown> {
    return this.http.post(`${this.base}/utilisateurs/${id}/message`, { titre, message });
  }
  compteTest(id: string, actif: boolean): Observable<unknown> {
    return this.http.patch(`${this.base}/utilisateurs/${id}/compte-test`, {}, { params: params({ actif: String(actif) }) });
  }

  // ---- contenu
  retirerProjet(id: string, motif: string): Observable<unknown> {
    return this.http.post(`${this.base}/projets/${id}/retirer`, { motif });
  }
  remettreProjetEnLigne(id: string): Observable<unknown> {
    return this.http.post(`${this.base}/projets/${id}/remettre-en-ligne`, {});
  }
  devis(f: { q?: string; statut?: string; page?: number; taille?: number }): Observable<PageAdmin<DevisResume>> {
    return this.http.get<PageAdmin<DevisResume>>(`${this.base}/devis`, { params: params(f) });
  }
  devisDetail(id: string): Observable<any> {
    return this.http.get(`${this.base}/devis/${id}`);
  }
  retirerDevis(id: string, motif: string): Observable<unknown> {
    return this.http.post(`${this.base}/devis/${id}/retirer`, { motif });
  }
  propositions(f: { q?: string; statut?: string; page?: number; taille?: number }): Observable<PageAdmin<PropositionResume>> {
    return this.http.get<PageAdmin<PropositionResume>>(`${this.base}/propositions`, { params: params(f) });
  }
  retirerProposition(id: string, motif: string): Observable<unknown> {
    return this.http.post(`${this.base}/propositions/${id}/retirer`, { motif });
  }
  chantiers(f: { q?: string; page?: number; taille?: number }): Observable<PageAdmin<ChantierResume>> {
    return this.http.get<PageAdmin<ChantierResume>>(`${this.base}/chantiers`, { params: params(f) });
  }
  annulerChantier(id: string, motif: string): Observable<unknown> {
    return this.http.post(`${this.base}/chantiers/${id}/annuler`, { motif });
  }
  reclamations(): Observable<ReclamationVueAdmin[]> {
    return this.http.get<ReclamationVueAdmin[]>(`${this.base}/reclamations`);
  }
  prendreEnCharge(id: string): Observable<unknown> {
    return this.http.post(`${this.base}/reclamations/${id}/prendre-en-charge`, {});
  }
  deciderReclamation(id: string, decision: string, texte: string, montantPrestataireFcfa?: number | null): Observable<unknown> {
    return this.http.post(`${this.base}/reclamations/${id}/decider`, { decision, texte, montantPrestataireFcfa });
  }
  avis(f: { masques?: string; page?: number; taille?: number }): Observable<PageAdmin<AvisLigne>> {
    return this.http.get<PageAdmin<AvisLigne>>(`${this.base}/avis`, { params: params(f) });
  }
  visibiliteAvis(id: string, visible: boolean, motif?: string): Observable<unknown> {
    return this.http.patch(`${this.base}/avis/${id}/visibilite`, { visible, motif });
  }
  produits(f: { q?: string; visible?: string; page?: number; taille?: number }): Observable<PageAdmin<ProduitLigne>> {
    return this.http.get<PageAdmin<ProduitLigne>>(`${this.base}/produits`, { params: params(f) });
  }
  visibiliteProduit(id: string, visible: boolean, motif?: string): Observable<unknown> {
    return this.http.patch(`${this.base}/produits/${id}/visibilite`, { visible, motif });
  }
  appelsOffres(f: { page?: number; taille?: number }): Observable<PageAdmin<AppelOffreLigne>> {
    return this.http.get<PageAdmin<AppelOffreLigne>>(`${this.base}/appels-offres`, { params: params(f) });
  }
  cloturerAppelOffre(id: string, motif: string): Observable<unknown> {
    return this.http.post(`${this.base}/appels-offres/${id}/cloturer`, { motif });
  }
  messagesConversation(id: string, motif: string): Observable<MessageLigne[]> {
    return this.http.get<MessageLigne[]>(`${this.base}/conversations/${id}/messages`, { params: params({ motif }) });
  }

  // ---- journal
  journal(): Observable<any[]> {
    return this.http.get<any[]>(`${this.base}/journal`);
  }
}

/** Parametres de requete sans les valeurs vides. */
function params(filtres: Record<string, string | number | undefined | null>): HttpParams {
  let p = new HttpParams();
  Object.entries(filtres).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      p = p.set(k, String(v));
    }
  });
  return p;
}
