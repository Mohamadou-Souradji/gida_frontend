import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/** Configuration publique (GET /api/public/configuration), lue au demarrage. */
export interface ConfigurationPublique {
  modeDemonstration: boolean;
  bandeau: string;
  paiementActif: boolean;
  validiteDevisJours: number;
  delaiConfirmationHeures: number;
  delaiMediationHeures: number;
  photosProjetMax: number;
}

/** Corps de POST /api/devis (DevisRequest). Les etapes suivent DevisEtapeRequest. */
export interface DevisRequest {
  projetId: string;
  etapes: Record<string, unknown>[];
  delai: string;
  compris?: string;
  nonCompris?: string;
  message?: string;
  validiteJours?: number;
  cleEnvoi?: string;
}

/** Corps de POST /api/chantiers/{id}/reclamations (ReclamationRequest). */
export interface ReclamationRequest {
  etapeId: string;
  motif: string;
  photos?: string[];
}

/** Corps de POST /api/materiaux/produits/{id}/demande-prix (DemandePrixRequest). */
export interface DemandePrixRequest {
  quantite: number;
  lieu: string;
  dateSouhaitee?: string;
  message?: string;
}

/**
 * Endpoints du nouveau backend (devis, chantiers, reclamations, annuaire, configuration).
 * Chaque methode correspond a un mapping reel du controleur indique en commentaire.
 */
@Injectable({ providedIn: 'root' })
export class ParcoursService {
  private api = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  // --- Configuration (ConfigurationController) ---
  configuration(): Observable<ConfigurationPublique> {
    return this.http.get<ConfigurationPublique>(`${this.api}/public/configuration`);
  }

  // --- Devis (DevisController, /api/devis) ---
  devisEnvoyer(corps: DevisRequest): Observable<unknown> {
    return this.http.post(`${this.api}/devis`, corps);
  }
  devisMesDevis(): Observable<unknown[]> {
    return this.http.get<unknown[]>(`${this.api}/devis/mes-devis`);
  }
  devisDuProjet(projetId: string): Observable<unknown[]> {
    return this.http.get<unknown[]>(`${this.api}/devis/projet/${projetId}`);
  }
  devisDetail(id: string): Observable<unknown> {
    return this.http.get(`${this.api}/devis/${id}`);
  }
  devisAccepter(id: string): Observable<unknown> {
    return this.http.post(`${this.api}/devis/${id}/accepter`, {});
  }
  devisAnnulerAcceptation(id: string): Observable<unknown> {
    return this.http.post(`${this.api}/devis/${id}/annuler-acceptation`, {});
  }
  devisRefuser(id: string): Observable<unknown> {
    return this.http.post(`${this.api}/devis/${id}/refuser`, {});
  }
  devisRetirer(id: string): Observable<unknown> {
    return this.http.post(`${this.api}/devis/${id}/retirer`, {});
  }
  devisConfirmer(id: string): Observable<unknown> {
    return this.http.post(`${this.api}/devis/${id}/confirmer`, {});
  }
  devisRefuserAcceptation(id: string): Observable<unknown> {
    return this.http.post(`${this.api}/devis/${id}/refuser-acceptation`, {});
  }

  // --- Chantiers (ChantierController) ---
  chantiers(): Observable<unknown[]> {
    return this.http.get<unknown[]>(`${this.api}/chantiers`);
  }
  chantier(id: string): Observable<unknown> {
    return this.http.get(`${this.api}/chantiers/${id}`);
  }
  chantierContacts(id: string): Observable<unknown> {
    return this.http.get(`${this.api}/chantiers/${id}/contacts`);
  }
  chantierSimulerDepot(id: string, toutesLesEtapes = false): Observable<unknown> {
    return this.http.post(`${this.api}/chantiers/${id}/simuler-depot`, { toutesLesEtapes });
  }
  chantierReclamations(id: string): Observable<unknown[]> {
    return this.http.get<unknown[]>(`${this.api}/chantiers/${id}/reclamations`);
  }
  chantierOuvrirReclamation(id: string, corps: ReclamationRequest): Observable<unknown> {
    return this.http.post(`${this.api}/chantiers/${id}/reclamations`, corps);
  }

  // --- Reclamations (ChantierController, /api/reclamations) ---
  reclamation(id: string): Observable<unknown> {
    return this.http.get(`${this.api}/reclamations/${id}`);
  }
  reclamationRetirer(id: string): Observable<unknown> {
    return this.http.post(`${this.api}/reclamations/${id}/retirer`, {});
  }

  // --- Annuaire (AnnuaireController) ---
  prestataires(type?: string): Observable<unknown> {
    const q = type ? `?type=${encodeURIComponent(type)}` : '';
    return this.http.get(`${this.api}/prestataires${q}`);
  }
  prestataire(id: string): Observable<unknown> {
    return this.http.get(`${this.api}/prestataires/${id}`);
  }
  materiaux(q?: string): Observable<unknown> {
    const suffixe = q ? `?q=${encodeURIComponent(q)}` : '';
    return this.http.get(`${this.api}/materiaux${suffixe}`);
  }
  fournisseurMateriaux(id: string): Observable<unknown> {
    return this.http.get(`${this.api}/materiaux/fournisseurs/${id}`);
  }
  demanderPrix(produitId: string, corps: DemandePrixRequest): Observable<unknown> {
    return this.http.post(`${this.api}/materiaux/produits/${produitId}/demande-prix`, corps);
  }

  // --- Etapes de chantier (MissionController, ClientController, FileController) ---
  /** Photo d'une etape : renvoie l'URL a joindre a la preuve. */
  televerserPhoto(fichier: File): Observable<{ url: string }> {
    const data = new FormData();
    data.append('fichier', fichier);
    return this.http.post<{ url: string }>(`${this.api}/files`, data);
  }
  /** Preuve d'une etape (jalonId = identifiant de l'etape). Position facultative (RG-25). */
  preuveEtape(jalonId: string, photoUrl: string, latitude?: number, longitude?: number): Observable<unknown> {
    return this.http.post(`${this.api}/missions/jalons/preuve`, { jalonId, photoUrl, latitude, longitude });
  }
  /** Le client valide l'etape : l'argent est verse au prestataire. */
  validerEtape(jalonId: string): Observable<unknown> {
    return this.http.post(`${this.api}/clients/jalons/${jalonId}/valider`, {});
  }
  /** Le client demande une correction : motif obligatoire. */
  rejeterEtape(jalonId: string, motif: string): Observable<unknown> {
    return this.http.post(`${this.api}/clients/jalons/${jalonId}/rejeter`, { motif });
  }
}
