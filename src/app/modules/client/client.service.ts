import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Jalon, Projet, ProjetVue, PropositionEtude } from '../../shared/models/projet.model';
import { EscrowTransaction } from '../../shared/models/escrow.model';
import { Utilisateur } from '../../shared/models/user.model';

/** Corps de POST /api/clients/projets et PUT /api/clients/projets/{id} (PJ-01, R-02 : sans etape). */
export interface NouveauProjet {
  titre: string;
  description: string;
  typeProjet: string;
  ville: string;
  quartier: string;
  delaiSouhaite: string;
  budgetEstimeFcfa: number | null;
  photos: string[];
}

/** Consomme /api/clients (voir ClientController backend). */
@Injectable({ providedIn: 'root' })
export class ClientService {
  private base = `${environment.apiBaseUrl}/clients`;

  constructor(private http: HttpClient) {}

  getProfil(id: string): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.base}/${id}`);
  }

  mettreAJourProfil(_id: string, profil: Partial<Utilisateur>): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.base}/complete-profile`, profil);
  }

  mesProjets(): Observable<ProjetVue[]> {
    return this.http.get<ProjetVue[]>(`${this.base}/projets`);
  }

  creerProjet(projet: NouveauProjet): Observable<Projet> {
    return this.http.post<Projet>(`${this.base}/projets`, projet);
  }

  /** PJ-03 : modifier tant qu'aucun devis n'est accepte (les prestataires sont prevenus). */
  modifierProjet(projetId: string, projet: Partial<NouveauProjet>): Observable<Projet> {
    return this.http.put<Projet>(`${this.base}/projets/${projetId}`, projet);
  }

  /** PJ-03 : retirer le projet (confirmation a l'ecran). */
  retirerProjet(projetId: string): Observable<Projet> {
    return this.http.post<Projet>(`${this.base}/projets/${projetId}/retirer`, {});
  }

  publierProjet(projetId: string): Observable<Projet> {
    return this.http.post<Projet>(`${this.base}/projets/${projetId}/publier`, {});
  }





  validerJalon(jalonId: string): Observable<Jalon> {
    return this.http.post<Jalon>(`${this.base}/jalons/${jalonId}/valider`, {});
  }

  rejeterJalon(jalonId: string, motif: string): Observable<Jalon> {
    return this.http.post<Jalon>(`${this.base}/jalons/${jalonId}/rejeter`, { motif });
  }

  propositions(): Observable<PropositionEtude[]> {
    return this.http.get<PropositionEtude[]>(`${this.base}/propositions`);
  }

  deciderProposition(id: string, decision: 'accepter' | 'refuser'): Observable<PropositionEtude> {
    return this.http.patch<PropositionEtude>(`${this.base}/propositions/${id}/${decision}`, {});
  }
}
