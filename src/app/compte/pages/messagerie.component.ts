import { AfterViewChecked, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { Utilisateur } from '../../shared/models/user.model';

interface GroupeJour {
  jour: string;
  messages: any[];
}

/**
 * Messagerie interne, style WhatsApp / Messenger : liste des conversations à gauche,
 * discussion à droite, bulles groupées par jour, envoi avec Entrée.
 * Les échanges restent sur la plateforme (preuve en cas de litige).
 */
@Component({
  selector: 'gj-messagerie',
  template: `
    <div class="page-entete">
      <div>
        <h2>{{ 'Messagerie' | t }}</h2>
        <p>{{ 'Vos échanges avec les clients et les prestataires, sur la plateforme.' | t }}</p>
      </div>
    </div>

    <div class="chat" [class.chat--discussion]="mobileVue === 'discussion'">
      <!-- Liste des conversations -->
      <aside class="chat__liste">
        <div class="chat__recherche">
          <input type="search" [(ngModel)]="recherche" [placeholder]="'Rechercher une conversation' | t" />
        </div>
        <ul class="chat__items">
          <li *ngFor="let c of conversationsFiltrees()" [class.actif]="c.id === conversationId">
            <button type="button" (click)="ouvrir(c.id)">
              <span class="avatar" [style.background]="couleur(autre(c)?.nom)">{{ initiales(autre(c)?.nom) }}</span>
              <span class="chat__item-corps">
                <strong>{{ autre(c) | nom }}</strong>
                <small>{{ c.projet?.titre || ('Conversation' | t) }}</small>
              </span>
            </button>
          </li>
        </ul>
        <p class="chat__vide" *ngIf="!conversations.length">{{ 'Aucune conversation pour le moment.' | t }}</p>
        <p class="chat__vide" *ngIf="conversations.length && !conversationsFiltrees().length">
          {{ 'Aucune conversation ne correspond.' | t }}
        </p>
      </aside>

      <!-- Discussion -->
      <section class="chat__zone" *ngIf="conversationId || nouveauDestinataire; else pasDeConversation">
        <header class="chat__entete">
          <button type="button" class="chat__retour" (click)="mobileVue = 'liste'" [attr.aria-label]="'Retour' | t">
            <gj-icone nom="arrow-left" [taille]="20"></gj-icone>
          </button>
          <span class="avatar" [style.background]="couleur(nomInterlocuteur())">{{ initiales(nomInterlocuteur()) }}</span>
          <div class="chat__entete-texte">
            <strong>{{ nomInterlocuteur() || ('Nouveau message' | t) }}</strong>
            <small *ngIf="projetTitre()">{{ projetTitre() }}</small>
          </div>
        </header>

        <div class="chat__fil" #fil>
          <p class="chat__debut" *ngIf="!messages.length">{{ 'Dites bonjour pour commencer la discussion.' | t }}</p>
          <ng-container *ngFor="let g of groupes">
            <div class="chat__jour"><span>{{ g.jour }}</span></div>
            <div *ngFor="let m of g.messages; let i = index" class="bulle-ligne" [class.moi]="estMoi(m)">
              <div class="bulle" [class.suite]="i > 0 && g.messages[i - 1].expediteur?.id === m.expediteur?.id">
                <p>{{ m.contenu }}</p>
                <small>{{ m.createdAt | date: 'HH:mm' }}</small>
              </div>
            </div>
          </ng-container>
        </div>

        <form class="chat__saisie" (ngSubmit)="envoyer()">
          <textarea name="texte" rows="1" [(ngModel)]="texte" [placeholder]="'Écrivez un message' | t"
                    (keydown.enter)="surEntree($event)"></textarea>
          <button type="submit" class="chat__envoyer" [disabled]="!texte.trim()" [attr.aria-label]="'Envoyer' | t">
            <gj-icone nom="send" [taille]="18"></gj-icone>
          </button>
        </form>
      </section>

      <ng-template #pasDeConversation>
        <section class="chat__zone chat__zone--vide">
          <div class="etat-vide__icone"><gj-icone nom="message" [taille]="26"></gj-icone></div>
          <h3>{{ 'Choisissez une conversation' | t }}</h3>
          <p>{{ 'Vos échanges restent sur Gida Jari : ils servent de preuve en cas de litige.' | t }}</p>
        </section>
      </ng-template>
    </div>
  `,
  styles: [`
    :host { display: block; }

    .chat {
      display: grid;
      grid-template-columns: 330px minmax(0, 1fr);
      height: calc(100vh - 210px);
      min-height: 540px;
      background: #fff;
      border: 1px solid var(--gj-border);
      border-radius: 18px;
      box-shadow: var(--gj-shadow);
      overflow: hidden;
    }

    /* Liste */
    .chat__liste { display: flex; flex-direction: column; min-height: 0; border-right: 1px solid var(--gj-border); }
    .chat__recherche { padding: 14px; border-bottom: 1px solid var(--gj-border); }
    .chat__recherche input {
      width: 100%; height: 40px; padding: 0 14px; border-radius: 999px;
      border: 1px solid var(--gj-border); background: #f4f6fa; font: inherit;
    }
    .chat__recherche input:focus { outline: none; border-color: var(--gj-blue); background: #fff; }
    .chat__items { list-style: none; margin: 0; padding: 6px; overflow-y: auto; flex: 1; }
    .chat__items li button {
      width: 100%; display: flex; align-items: center; gap: 12px; padding: 10px 12px;
      border: 0; background: transparent; border-radius: 12px; text-align: left; cursor: pointer; font: inherit;
    }
    .chat__items li button:hover { background: #f4f6fa; }
    .chat__items li.actif button { background: #e8eef9; }
    .chat__item-corps { display: flex; flex-direction: column; min-width: 0; }
    .chat__item-corps strong, .chat__item-corps small {
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .chat__item-corps strong { font-size: 14px; color: var(--gj-text); }
    .chat__item-corps small { font-size: 12px; color: var(--gj-text-muted); }
    .chat__vide { padding: 20px; text-align: center; color: var(--gj-text-muted); }

    .avatar {
      flex: none; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center;
      color: #fff; font-weight: 700; font-size: 14px; background: var(--gj-blue);
    }

    /* Discussion */
    .chat__zone { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: #eef3f9; }
    .chat__zone--vide {
      align-items: center; justify-content: center; text-align: center; background: #fff;
      padding: 32px; color: var(--gj-text-muted); gap: 6px;
    }
    .chat__zone--vide h3 { margin: 10px 0 0; color: var(--gj-text); }
    .chat__zone--vide p { margin: 0; max-width: 360px; }

    .chat__entete {
      display: flex; align-items: center; gap: 12px; padding: 12px 16px;
      background: #fff; border-bottom: 1px solid var(--gj-border);
    }
    .chat__entete-texte { display: flex; flex-direction: column; min-width: 0; }
    .chat__entete-texte strong { color: var(--gj-text); }
    .chat__entete-texte small { color: var(--gj-text-muted); }
    .chat__retour { display: none; border: 0; background: transparent; cursor: pointer; color: var(--gj-blue); padding: 6px; }

    .chat__fil {
      flex: 1; overflow-y: auto; padding: 16px 18px; display: flex; flex-direction: column;
      background-image: radial-gradient(rgba(26, 60, 110, 0.05) 1px, transparent 1px);
      background-size: 18px 18px;
    }
    .chat__debut { align-self: center; color: var(--gj-text-muted); font-size: 13px; margin: auto; }
    .chat__jour { align-self: center; font-size: 12px; color: var(--gj-text-muted); background: rgba(255, 255, 255, 0.9); padding: 4px 12px; border-radius: 999px; margin: 14px 0 8px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05); }

    .bulle-ligne { display: flex; justify-content: flex-start; margin-bottom: 3px; }
    .bulle-ligne.moi { justify-content: flex-end; }
    .bulle {
      max-width: 66%; background: #fff; color: var(--gj-text); padding: 8px 12px 6px;
      border-radius: 14px 14px 14px 4px; box-shadow: 0 1px 1px rgba(16, 24, 40, 0.08);
    }
    .bulle.suite { border-top-left-radius: 4px; }
    .bulle-ligne.moi .bulle { background: var(--gj-blue); color: #fff; border-radius: 14px 14px 4px 14px; }
    .bulle-ligne.moi .bulle.suite { border-top-right-radius: 4px; }
    .bulle p { margin: 0; white-space: pre-wrap; word-break: break-word; font-size: 14px; line-height: 1.45; }
    .bulle small { display: block; text-align: right; font-size: 11px; opacity: 0.7; margin-top: 2px; }

    .chat__saisie {
      display: flex; align-items: flex-end; gap: 10px; padding: 10px 14px;
      background: #fff; border-top: 1px solid var(--gj-border);
    }
    .chat__saisie textarea {
      flex: 1; resize: none; max-height: 120px; min-height: 42px; padding: 10px 14px;
      border: 1px solid var(--gj-border); border-radius: 22px; background: #f4f6fa; font: inherit;
    }
    .chat__saisie textarea:focus { outline: none; border-color: var(--gj-blue); background: #fff; }
    .chat__envoyer {
      flex: none; width: 44px; height: 44px; border-radius: 50%; border: 0;
      background: var(--gj-blue); color: #fff; display: grid; place-items: center; cursor: pointer;
    }
    .chat__envoyer:disabled { opacity: 0.4; cursor: not-allowed; }

    /* Tablette et mobile : une vue à la fois (liste ou discussion) */
    @media (max-width: 760px) {
      .chat { grid-template-columns: minmax(0, 1fr); height: calc(100vh - 170px); min-height: 480px; }
      .chat:not(.chat--discussion) .chat__zone { display: none; }
      .chat.chat--discussion .chat__liste { display: none; }
      .chat__retour { display: inline-grid; place-items: center; }
      .bulle { max-width: 84%; }
    }
  `]
})
export class MessagerieComponent implements OnInit, AfterViewChecked {
  @ViewChild('fil') filRef?: ElementRef<HTMLElement>;

  conversations: any[] = [];
  messages: any[] = [];
  groupes: GroupeJour[] = [];
  conversationId = '';
  nouveauDestinataire = '';
  projetId = '';
  texte = '';
  recherche = '';
  mobileVue: 'liste' | 'discussion' = 'liste';
  moi = this.auth.getUserId();

  private defilerApres = false;

  constructor(private api: ApiService, private auth: AuthService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.projetId = params.get('projet') ?? '';
    this.api.conversations().subscribe(res => {
      this.conversations = res;
      const destinataire = params.get('a');
      if (destinataire) {
        const existante = res.find(c => this.autre(c)?.id === destinataire);
        if (existante) {
          this.ouvrir(existante.id);
        } else {
          this.nouveauDestinataire = destinataire;
          this.mobileVue = 'discussion';
        }
      }
    });
  }

  ngAfterViewChecked(): void {
    if (this.defilerApres && this.filRef) {
      this.filRef.nativeElement.scrollTop = this.filRef.nativeElement.scrollHeight;
      this.defilerApres = false;
    }
  }

  autre(c: any): Utilisateur | undefined {
    return c.participantA?.id === this.moi ? c.participantB : c.participantA;
  }

  conversationCourante(): any | undefined {
    return this.conversations.find(c => c.id === this.conversationId);
  }

  nomInterlocuteur(): string {
    const c = this.conversationCourante();
    return c ? this.autre(c)?.nom ?? '' : '';
  }

  projetTitre(): string {
    return this.conversationCourante()?.projet?.titre ?? '';
  }

  conversationsFiltrees(): any[] {
    const q = this.recherche.trim().toLowerCase();
    if (!q) return this.conversations;
    return this.conversations.filter(c =>
      `${this.autre(c)?.nom ?? ''} ${c.projet?.titre ?? ''}`.toLowerCase().includes(q)
    );
  }

  estMoi(m: any): boolean {
    return m.expediteur?.id === this.moi;
  }

  initiales(nom?: string): string {
    const mots = (nom ?? '').trim().split(/\s+/).filter(Boolean);
    if (!mots.length) return '?';
    return mots.slice(0, 2).map(m => m[0].toUpperCase()).join('');
  }

  couleur(nom?: string): string {
    const palette = ['#1A3C6E', '#2E7D32', '#B45309', '#7C3AED', '#0E7490', '#BE185D'];
    let somme = 0;
    for (const ch of nom ?? '') somme += ch.charCodeAt(0);
    return palette[somme % palette.length];
  }

  ouvrir(id: string): void {
    this.conversationId = id;
    this.nouveauDestinataire = '';
    this.mobileVue = 'discussion';
    this.api.messages(id).subscribe(res => {
      this.messages = res;
      this.groupes = this.grouper(res);
      this.defilerApres = true;
    });
  }

  surEntree(e: Event): void {
    const ke = e as KeyboardEvent;
    if (!ke.shiftKey) {
      e.preventDefault();
      this.envoyer();
    }
  }

  envoyer(): void {
    const contenu = this.texte.trim();
    if (!contenu) return;
    const envoi = this.conversationId
      ? this.api.repondre(this.conversationId, contenu)
      : this.api.ecrire(this.nouveauDestinataire, contenu, this.projetId || undefined);
    envoi.subscribe(() => {
      this.texte = '';
      if (this.conversationId) {
        this.ouvrir(this.conversationId);
      } else {
        this.api.conversations().subscribe(res => {
          this.conversations = res;
          const c = res.find(x => this.autre(x)?.id === this.nouveauDestinataire);
          if (c) this.ouvrir(c.id);
        });
      }
    });
  }

  /** Regroupe les messages par journée (Aujourd'hui, Hier, date). */
  private grouper(liste: any[]): GroupeJour[] {
    const groupes: GroupeJour[] = [];
    for (const m of liste) {
      const jour = this.libelleJour(new Date(m.createdAt));
      const dernier = groupes[groupes.length - 1];
      if (dernier && dernier.jour === jour) {
        dernier.messages.push(m);
      } else {
        groupes.push({ jour, messages: [m] });
      }
    }
    return groupes;
  }

  private libelleJour(d: Date): string {
    const aujourdhui = new Date();
    const hier = new Date();
    hier.setDate(hier.getDate() - 1);
    if (this.memeJour(d, aujourdhui)) return 'Aujourd’hui';
    if (this.memeJour(d, hier)) return 'Hier';
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  private memeJour(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }
}