import { Injectable } from '@angular/core';
import { I18nService } from './i18n.service';

export interface Toast {
  id: number;
  texte: string;
  type: 'succes' | 'erreur' | 'info';
}

/** Messages flash affiches dans la coquille de l'application (succes, erreurs API...). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  toasts: Toast[] = [];
  private compteur = 0;

  constructor(private i18n: I18nService) {}

  succes(texte: string): void {
    this.ajouter(texte, 'succes');
  }

  erreur(texte: string): void {
    this.ajouter(texte, 'erreur', 7000);
  }

  info(texte: string): void {
    this.ajouter(texte, 'info');
  }

  fermer(id: number): void {
    this.toasts = this.toasts.filter(t => t.id !== id);
  }

  private ajouter(texte: string, type: Toast['type'], duree = 4000): void {
    // LG-01 : les messages courts sont traduits comme le reste de l'interface.
    texte = this.i18n.t(texte);
    const id = ++this.compteur;
    this.toasts = [...this.toasts, { id, texte, type }];
    setTimeout(() => this.fermer(id), duree);
  }
}
