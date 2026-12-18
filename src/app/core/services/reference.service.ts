import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import { I18nService } from './i18n.service';

/** Une valeur de liste (annexe C3 / C3 bis) : code, libelle francais, libelle haoussa. */
export interface Valeur { code: string; fr: string; ha?: string | null; }

export interface Listes {
  corpsDeMetier: Valeur[];
  typesProjet: Valeur[];
  specialitesEntreprise: Valeur[];
  categoriesFournisseur: Valeur[];
  produitsTypes: Valeur[];
  secteursOng: Valeur[];
  operateurs: Valeur[];
  langues: Valeur[];
}

/**
 * Listes de valeurs servies par l'API (AN-04, PJ-04) : aucune liste en dur dans l'ecran.
 * Ordre alphabetique, « Autre » en dernier (R-17). Chargees une fois par session.
 */
@Injectable({ providedIn: 'root' })
export class ReferenceService {
  private listes$?: Observable<Listes>;

  constructor(private http: HttpClient, private i18n: I18nService) {}

  listes(): Observable<Listes> {
    if (!this.listes$) {
      this.listes$ = this.http.get<Listes>(`${environment.apiBaseUrl}/public/listes`).pipe(shareReplay(1));
    }
    return this.listes$;
  }

  /** Libelle dans la langue de l'utilisateur (haoussa si disponible). */
  libelle(v: Valeur): string {
    return this.i18n.langue === 'ha' && v.ha ? v.ha : v.fr;
  }

  /** Libelle d'un code de type de projet ou de metier (les anciens projets ont un texte libre). */
  libelleDe(code: string | null | undefined): Observable<string> {
    return this.listes().pipe(map(l => {
      const v = [...l.typesProjet, ...l.corpsDeMetier].find(x => x.code === code);
      return v ? this.libelle(v) : (code ?? '');
    }));
  }
}
