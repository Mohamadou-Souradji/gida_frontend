import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/** Contrats (DC-01), avenants (DC-03), proces-verbaux (DC-04), conditions generales (DC-07). */
@Injectable({ providedIn: 'root' })
export class DocumentsService {
  private api = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  conditions(version?: string): Observable<any> {
    return this.http.get(`${this.api}/public/conditions-generales${version ? '/' + version : ''}`);
  }
  accepterConditions(version: string): Observable<any> {
    return this.http.post(`${this.api}/compte/conditions-generales/accepter`, { version });
  }

  documentsChantier(chantierId: string): Observable<any> {
    return this.http.get(`${this.api}/chantiers/${chantierId}/documents`);
  }
  contrat(id: string): Observable<any> {
    return this.http.get(`${this.api}/contrats/${id}`);
  }
  accepterContrat(id: string): Observable<any> {
    return this.http.post(`${this.api}/contrats/${id}/accepter`, {});
  }

  proposerAvenant(contratId: string, corps: Record<string, unknown>): Observable<any> {
    return this.http.post(`${this.api}/contrats/${contratId}/avenants`, corps);
  }
  accepterAvenant(id: string): Observable<any> {
    return this.http.post(`${this.api}/avenants/${id}/accepter`, {});
  }
  refuserAvenant(id: string, motif: string): Observable<any> {
    return this.http.post(`${this.api}/avenants/${id}/refuser`, { motif });
  }
  retirerAvenant(id: string): Observable<any> {
    return this.http.post(`${this.api}/avenants/${id}/retirer`, {});
  }

  receptionner(chantierId: string, reserves: string[], delaiLeveeJours: number | null): Observable<any> {
    return this.http.post(`${this.api}/chantiers/${chantierId}/reception`, { reserves, delaiLeveeJours });
  }
  procesVerbal(id: string): Observable<any> {
    return this.http.get(`${this.api}/proces-verbaux/${id}`);
  }
  leverReserves(id: string): Observable<any> {
    return this.http.post(`${this.api}/proces-verbaux/${id}/lever-reserves`, {});
  }
}
