import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AdminService } from '../../core/services/admin.service';
import { ToastService } from '../../core/services/toast.service';
import { ConversationResume, MessageLigne, NIVEAUX_KYC, UtilisateurFiche } from '../../shared/models/admin.model';

type Action = 'suspendre' | 'reactiver' | 'profil' | 'niveau' | 'mdp' | 'message' | 'lire' | 'avis' | 'produit' | null;

/** Fiche complete d'un utilisateur : qui il est, ce qu'il fait, et les actions de l'equipe. */
@Component({
  selector: 'gj-admin-utilisateur',
  template: `
    <a routerLink="/admin/utilisateurs" class="lien-retour"><gj-icone nom="arrow-left" [taille]="16"></gj-icone>{{ 'Utilisateurs' | t }}</a>

    <div class="squelette" *ngIf="!f"></div>
    <ng-container *ngIf="f as f">
      <div class="fiche-entete">
        <span class="fiche-entete__avatar">{{ initiales(f.resume.nom) }}</span>
        <div class="fiche-entete__infos">
          <h2>{{ f.resume.nom }}</h2>
          <p>
            <span>{{ f.resume.profileType | libelle }}</span>
            <span><gj-icone nom="phone" [taille]="13"></gj-icone> {{ f.resume.phone }}</span>
            <span *ngIf="f.resume.email"><gj-icone nom="mail" [taille]="13"></gj-icone> {{ f.resume.email }}</span>
            <span>{{ 'Inscrit le' | t }} {{ f.resume.inscritLe | date: 'dd/MM/yyyy' }}</span>
          </p>
          <div class="actions" style="margin-top: 6px">
            <span class="badge badge-danger" *ngIf="!f.resume.actif">{{ 'Suspendu' | t }}</span>
            <span class="badge badge-success" *ngIf="f.resume.actif">{{ 'Actif' | t }}</span>
            <span *ngFor="let b of f.resume.badges" [class]="b | badge">{{ b | libelle }}</span>
            <span class="badge badge-gold" *ngIf="f.resume.adminRole">{{ 'Équipe' | t }} : {{ f.resume.adminRole | libelle }}</span>
            <span class="badge" *ngIf="f.resume.compteTest">{{ 'Compte de test' | t }}</span>
          </div>
        </div>
      </div>

      <div class="alerte" *ngIf="!f.resume.actif">
        {{ 'Compte suspendu le' | t }} {{ f.suspenduLe | date: 'dd/MM/yyyy HH:mm' }} : {{ f.motifSuspension }}
      </div>

      <section class="carte">
        <h3><gj-icone nom="shield"></gj-icone>{{ 'Actions de l\\'équipe' | t }}</h3>
        <div class="actions">
          <ng-container *ngIf="admin.peut('COMPTES_GERER')">
            <button *ngIf="f.resume.actif" type="button" class="btn-danger" (click)="action = 'suspendre'"><gj-icone nom="ban" [taille]="16"></gj-icone>{{ 'Suspendre' | t }}</button>
            <button *ngIf="!f.resume.actif" type="button" class="btn-success" (click)="action = 'reactiver'"><gj-icone nom="check" [taille]="16"></gj-icone>{{ 'Réactiver' | t }}</button>
            <button type="button" class="btn-secondaire" (click)="ouvrirProfil()"><gj-icone nom="edit" [taille]="16"></gj-icone>{{ 'Corriger le profil' | t }}</button>
            <button type="button" class="btn-secondaire" (click)="action = 'mdp'"><gj-icone nom="key" [taille]="16"></gj-icone>{{ 'Mot de passe temporaire' | t }}</button>
            <button type="button" class="btn-secondaire" (click)="basculerTest()">
              <gj-icone nom="code" [taille]="16"></gj-icone>{{ (f.resume.compteTest ? 'Retirer des comptes de test' : 'Marquer compte de test') | t }}
            </button>
          </ng-container>
          <button *ngIf="admin.peut('VERIFICATION_MODIFIER')" type="button" class="btn-secondaire" (click)="niveau = f.resume.kycLevel; action = 'niveau'">
            <gj-icone nom="user-check" [taille]="16"></gj-icone>{{ 'Changer la vérification' | t }}
          </button>
          <button type="button" class="btn-secondaire" (click)="action = 'message'"><gj-icone nom="send" [taille]="16"></gj-icone>{{ 'Envoyer un message' | t }}</button>
        </div>
      </section>

      <div class="fiche-grille">
        <section class="carte">
          <h3><gj-icone nom="user"></gj-icone>{{ 'Profil' | t }}</h3>
          <dl class="definitions">
            <ng-container *ngFor="let c of champs(f.profil)">
              <dt>{{ libelleChamp(c.cle) | t }}</dt><dd>{{ c.valeur | libelle }}</dd>
            </ng-container>
            <dt>{{ 'Vérification' | t }}</dt><dd>{{ f.resume.kycLevel | libelle }}</dd>
          </dl>
        </section>
        <section class="carte">
          <h3><gj-icone nom="wallet"></gj-icone>{{ 'Argent' | t }}</h3>
          <div class="chiffres">
            <div class="chiffre"><strong>{{ f.argent.soldeFcfa | fcfa }}</strong><span>{{ 'Solde' | t }}</span></div>
            <div class="chiffre"><strong>{{ f.argent.payeFcfa | fcfa }}</strong><span>{{ 'Déposé (client)' | t }}</span></div>
            <div class="chiffre"><strong>{{ f.argent.recuFcfa | fcfa }}</strong><span>{{ 'Reçu (net)' | t }}</span></div>
            <div class="chiffre"><strong>{{ f.argent.retireFcfa | fcfa }}</strong><span>{{ 'Retiré' | t }}</span></div>
          </div>
          <div class="chiffres" style="margin-top: 10px">
            <div class="chiffre"><strong>{{ f.resume.projets }}</strong><span>{{ 'Projets' | t }}</span></div>
            <div class="chiffre"><strong>{{ f.resume.devis }}</strong><span>{{ 'Devis' | t }}</span></div>
            <div class="chiffre"><strong>{{ f.resume.chantiers }}</strong><span>{{ 'Chantiers' | t }}</span></div>
            <div class="chiffre"><strong>{{ f.resume.nombreAvis ? (f.resume.noteMoyenne + ' / 5') : '-' }}</strong><span>{{ 'Note' | t }}</span></div>
          </div>
        </section>
      </div>

      <div class="fiche-grille">
        <section class="carte" *ngIf="f.projets.length">
          <h3><gj-icone nom="briefcase"></gj-icone>{{ 'Projets' | t }} ({{ f.projets.length }})</h3>
          <ul class="liste-simple">
            <li *ngFor="let p of f.projets">
              <span><a [routerLink]="['/admin/projets', p.id]">{{ p.titre }}</a><br /><small class="sous-texte">{{ p.localisation }} · {{ p.devisRecus }} {{ 'devis' | t }}</small></span>
              <span [class]="p.statut | badge">{{ p.statut | libelle }}</span>
            </li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.devis.length">
          <h3><gj-icone nom="clipboard"></gj-icone>{{ 'Devis' | t }} ({{ f.devis.length }})</h3>
          <ul class="liste-simple">
            <li *ngFor="let d of f.devis">
              <span>{{ d.projetTitre }}<br /><small class="sous-texte">{{ d.prestataire.nom }} → {{ d.client.nom }} · {{ d.montantTotalFcfa | fcfa }}</small></span>
              <span [class]="d.statut | badge">{{ d.statut | libelle }}</span>
            </li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.propositions.length">
          <h3><gj-icone nom="file"></gj-icone>{{ 'Propositions d\\'études' | t }} ({{ f.propositions.length }})</h3>
          <ul class="liste-simple">
            <li *ngFor="let p of f.propositions">
              <span>{{ p.titre }}<br /><small class="sous-texte">{{ p.projetTitre }} · {{ p.montantTotalFcfa | fcfa }}</small></span>
              <span [class]="p.statut | badge">{{ p.statut | libelle }}</span>
            </li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.chantiers.length">
          <h3><gj-icone nom="hard-hat"></gj-icone>{{ 'Chantiers' | t }} ({{ f.chantiers.length }})</h3>
          <ul class="liste-simple">
            <li *ngFor="let c of f.chantiers">
              <span>{{ c.projetTitre }} <small class="sous-texte">({{ c.role | libelle }})</small><br />
                <small class="sous-texte">{{ c.client.nom }} / {{ c.prestataire.nom }} · {{ c.montantDeposeFcfa | fcfa }} {{ 'déposés' | t }} · {{ c.montantVerseFcfa | fcfa }} {{ 'versés' | t }}</small></span>
              <span [class]="c.statut | badge">{{ c.statut | libelle }}</span>
            </li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.reclamations.length">
          <h3><gj-icone nom="scale"></gj-icone>{{ 'Réclamations' | t }} ({{ f.reclamations.length }})</h3>
          <ul class="liste-simple">
            <li *ngFor="let r of f.reclamations">
              <span>{{ r.projetTitre }} · {{ 'étape' | t }} {{ r.etape }}<br /><small class="sous-texte">{{ r.auteur.nom }} : {{ r.motif }}</small>
                <small class="sous-texte" *ngIf="r.decisionTexte"><br />{{ 'Décision' | t }} : {{ r.decisionTexte }}</small></span>
              <span [class]="r.statut | badge">{{ r.statut | libelle }}</span>
            </li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.documents.length">
          <h3><gj-icone nom="user-check"></gj-icone>{{ 'Vérifications' | t }}</h3>
          <ul class="liste-simple">
            <li *ngFor="let d of f.documents">
              <span>{{ d.typeDocument }} · {{ d.niveauVise | libelle }}<br />
                <small class="sous-texte">{{ 'envoyé le' | t }} {{ d.soumisLe | date: 'dd/MM/yyyy HH:mm' }}</small>
                <small class="sous-texte" *ngIf="d.traitePar"><br /><strong>{{ (d.statut === 'REJETE' ? 'Refusé par' : 'Validé par') | t }} {{ d.traitePar.nom }}</strong>
                  ({{ d.traiteParRole | libelle }}) {{ 'le' | t }} {{ d.traiteLe | date: 'dd/MM/yyyy HH:mm' }}</small>
                <small class="sous-texte" *ngIf="d.commentaire"><br />{{ d.commentaire }}</small>
                <a *ngIf="d.documentUrl" [href]="d.documentUrl | fichier" target="_blank" rel="noopener"><br />{{ 'Voir le document' | t }}</a></span>
              <span [class]="d.statut | badge">{{ d.statut | libelle }}</span>
            </li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.avisRecus.length || f.avisDonnes.length">
          <h3><gj-icone nom="star"></gj-icone>{{ 'Avis' | t }}</h3>
          <ul class="liste-simple">
            <li *ngFor="let a of tousLesAvis(f)">
              <span>{{ a.note }} / 5 · {{ a.auteur.nom }} → {{ a.destinataire.nom }}<br /><small class="sous-texte">{{ a.commentaire || '-' }}</small>
                <small class="sous-texte" *ngIf="a.masque"><br />{{ 'Masqué' | t }} : {{ a.motifMasquage }}</small></span>
              <button *ngIf="admin.peut('CONTENU_MODERER')" type="button" class="bouton-action bouton-action--discret" (click)="clicAvis(a)">
                {{ (a.masque ? 'Réafficher' : 'Masquer') | t }}
              </button>
            </li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.produits.length">
          <h3><gj-icone nom="package"></gj-icone>{{ 'Produits' | t }} ({{ f.produits.length }})</h3>
          <ul class="liste-simple">
            <li *ngFor="let p of f.produits">
              <span>{{ p.nom }}<br /><small class="sous-texte">{{ p.prixUnitaireFcfa | fcfa }} / {{ p.unite || '-' }} · {{ 'stock' | t }} {{ p.stock ?? '-' }}</small></span>
              <button *ngIf="admin.peut('CONTENU_MODERER')" type="button" class="bouton-action bouton-action--discret" (click)="clicProduit(p)">
                {{ (p.visible ? 'Masquer' : 'Réafficher') | t }}
              </button>
            </li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.appelsOffres.length">
          <h3><gj-icone nom="file"></gj-icone>{{ 'Appels d\\'offres' | t }}</h3>
          <ul class="liste-simple">
            <li *ngFor="let a of f.appelsOffres"><span>{{ a.titre }}<br /><small class="sous-texte">{{ a.candidatures }} {{ 'offre(s)' | t }}</small></span>
              <span [class]="a.statut | badge">{{ a.statut | libelle }}</span></li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.retraits.length">
          <h3><gj-icone nom="banknote"></gj-icone>{{ 'Retraits' | t }}</h3>
          <ul class="liste-simple">
            <li *ngFor="let r of f.retraits"><span>{{ r.operateur | libelle }} · {{ r.numero }}<br /><small class="sous-texte">{{ r.createdAt | date: 'dd/MM/yyyy' }}</small></span>
              <strong>{{ r.montantFcfa | fcfa }}</strong></li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.conversations.length">
          <h3><gj-icone nom="message"></gj-icone>{{ 'Conversations' | t }} ({{ f.conversations.length }})</h3>
          <ul class="liste-simple">
            <li *ngFor="let c of f.conversations">
              <span>{{ 'Avec' | t }} {{ c.avec.nom }}<br /><small class="sous-texte">{{ c.projetTitre || ('Hors projet' | t) }} · {{ c.messages }} {{ 'message(s)' | t }}</small></span>
              <button *ngIf="admin.peut('CONVERSATIONS_LIRE') && c.messages" type="button" class="bouton-action bouton-action--discret" (click)="conversation = c; action = 'lire'">{{ 'Lire' | t }}</button>
            </li>
          </ul>
        </section>
        <section class="carte" *ngIf="f.vitrine.length">
          <h3><gj-icone nom="image"></gj-icone>{{ 'Vitrine' | t }}</h3>
          <div class="galerie">
            <figure *ngFor="let v of f.vitrine"><img [src]="v.photoUrl | fichier" [alt]="v.titre" /><figcaption>{{ v.titre }}</figcaption></figure>
          </div>
        </section>
        <section class="carte">
          <h3><gj-icone nom="list"></gj-icone>{{ 'Historique de l\\'équipe sur ce compte' | t }}</h3>
          <p class="vide" *ngIf="!f.historiqueAdmin.length">{{ 'Aucune action pour le moment.' | t }}</p>
          <ul class="liste-simple">
            <li *ngFor="let h of f.historiqueAdmin"><span>{{ libelleAction(h.action) | t }}<br /><small class="sous-texte">{{ h.detail }}</small></span>
              <small class="sous-texte">{{ h.admin }}<br />{{ h.date | date: 'dd/MM/yyyy HH:mm' }}</small></li>
          </ul>
        </section>
      </div>

      <!-- Fenetres d'action -->
      <gj-dialogue *ngIf="action === 'suspendre'" [titre]="'Suspendre ce compte' | t" [danger]="true" [bouton]="'Suspendre' | t" [occupe]="occupe"
        [explication]="'La personne est déconnectée tout de suite et ne peut plus se connecter.' | t" (annuler)="action = null" (valider)="statut(false, $event)"></gj-dialogue>
      <gj-dialogue *ngIf="action === 'reactiver'" [titre]="'Réactiver ce compte' | t" [bouton]="'Réactiver' | t" [motifObligatoire]="false" [occupe]="occupe"
        (annuler)="action = null" (valider)="statut(true, $event)"></gj-dialogue>
      <gj-dialogue *ngIf="action === 'mdp'" [titre]="'Mot de passe temporaire' | t" [avecMotif]="false" [bouton]="'Créer' | t" [occupe]="occupe"
        [explication]="'Un nouveau mot de passe est créé et toutes ses sessions sont fermées. Vous le transmettez à la personne.' | t"
        (annuler)="action = null; secret = null" (valider)="motDePasse()">
        <p class="secret" *ngIf="secret">{{ secret }}</p>
      </gj-dialogue>
      <gj-dialogue *ngIf="action === 'message'" [titre]="'Envoyer un message' | t" [bouton]="'Envoyer' | t" [libelleMotif]="'Message'" [occupe]="occupe"
        (annuler)="action = null" (valider)="message($event)">
        <label for="titre-msg">{{ 'Titre' | t }}</label>
        <input id="titre-msg" name="titreMsg" [(ngModel)]="titreMessage" maxlength="120" />
      </gj-dialogue>
      <gj-dialogue *ngIf="action === 'niveau'" [titre]="'Changer la vérification' | t" [bouton]="'Enregistrer' | t" [occupe]="occupe"
        (annuler)="action = null" (valider)="changerNiveau($event)">
        <label for="niv">{{ 'Niveau' | t }}</label>
        <select id="niv" name="niv" [(ngModel)]="niveau"><option *ngFor="let n of niveaux" [value]="n">{{ n | libelle }}</option></select>
      </gj-dialogue>
      <gj-dialogue *ngIf="action === 'profil'" [titre]="'Corriger le profil' | t" [avecMotif]="false" [bouton]="'Enregistrer' | t" [occupe]="occupe"
        (annuler)="action = null" (valider)="enregistrerProfil()">
        <ng-container *ngFor="let c of champsEditables">
          <label [for]="'ch-' + c">{{ libelleChamp(c) | t }}</label>
          <input [id]="'ch-' + c" [name]="c" [(ngModel)]="edition[c]" />
        </ng-container>
      </gj-dialogue>
      <gj-dialogue *ngIf="action === 'avis'" [titre]="'Masquer cet avis' | t" [danger]="true" [bouton]="'Masquer' | t" [occupe]="occupe"
        [explication]="'L\\'avis n\\'apparaît plus et ne compte plus dans la note.' | t" (annuler)="action = null" (valider)="masquerAvis($event)"></gj-dialogue>
      <gj-dialogue *ngIf="action === 'produit'" [titre]="'Masquer ce produit' | t" [danger]="true" [bouton]="'Masquer' | t" [occupe]="occupe"
        [explication]="'Les acheteurs ne le voient plus. Le fournisseur est prévenu.' | t" (annuler)="action = null" (valider)="masquerProduit($event)"></gj-dialogue>
      <gj-dialogue *ngIf="action === 'lire' && !messages" [titre]="'Lire la conversation' | t" [bouton]="'Lire' | t" [libelleMotif]="'Pourquoi ? (inscrit au journal)'" [occupe]="occupe"
        [explication]="'Les échanges sont privés : chaque lecture est inscrite au journal.' | t" (annuler)="action = null" (valider)="lire($event)"></gj-dialogue>
      <div class="dialogue-voile" *ngIf="action === 'lire' && messages" (click)="fermerLecture()">
        <div class="dialogue" (click)="$event.stopPropagation()" style="width: min(640px, 100%)">
          <h3>{{ 'Conversation avec' | t }} {{ conversation?.avec?.nom }}</h3>
          <div class="fil">
            <div *ngFor="let m of messages" class="bulle" [class.moi]="m.expediteur.id === f.resume.id">
              <small>{{ m.expediteur.nom }} · {{ m.createdAt | date: 'dd/MM HH:mm' }}</small>{{ m.contenu }}
            </div>
          </div>
          <div class="actions actions--fin" style="margin-top: 12px"><button type="button" (click)="fermerLecture()">{{ 'Fermer' | t }}</button></div>
        </div>
      </div>
    </ng-container>
  `
})
export class UtilisateurDetailAdminComponent implements OnInit {
  f: UtilisateurFiche | null = null;
  action: Action = null;
  occupe = false;
  secret: string | null = null;
  niveaux = NIVEAUX_KYC;
  niveau = '';
  titreMessage = 'Message de l\'équipe Gida Jari';
  edition: Record<string, string> = {};
  champsEditables: string[] = [];
  cible: any = null;
  conversation: ConversationResume | null = null;
  messages: MessageLigne[] | null = null;
  private id = '';

  constructor(public admin: AdminService, private route: ActivatedRoute, private toast: ToastService) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(p => {
      this.id = p.get('id') ?? '';
      this.charger();
    });
  }

  charger(): void {
    this.admin.utilisateur(this.id).subscribe(f => (this.f = f));
  }

  initiales(nom: string): string {
    const m = nom.replace(/[()]/g, '').split(/\s+/).filter(Boolean);
    return ((m[0]?.[0] ?? '?') + (m[1]?.[0] ?? '')).toUpperCase();
  }

  champs(profil: Record<string, any>): { cle: string; valeur: string }[] {
    return Object.entries(profil)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([cle, v]) => ({ cle, valeur: typeof v === 'boolean' ? (v ? 'Oui' : 'Non') : String(v) }));
  }

  libelleChamp(c: string): string {
    return LIBELLES_CHAMPS[c] ?? c;
  }

  libelleAction(a: string): string {
    return ACTIONS[a] ?? a;
  }

  tousLesAvis(f: UtilisateurFiche) {
    return [...f.avisRecus, ...f.avisDonnes.filter(a => !f.avisRecus.some(r => r.id === a.id))];
  }

  ouvrirProfil(): void {
    const exclus = ['phone', 'phoneVerifie', 'disponibilite'];
    this.champsEditables = Object.keys(this.f!.profil).filter(k => !exclus.includes(k));
    this.edition = {};
    this.champsEditables.forEach(k => (this.edition[k] = this.f!.profil[k] == null ? '' : String(this.f!.profil[k])));
    this.action = 'profil';
  }

  statut(actif: boolean, motif: string): void {
    this.executer(this.admin.changerStatut(this.id, actif, motif), actif ? 'Compte réactivé' : 'Compte suspendu');
  }

  motDePasse(): void {
    if (this.secret) {
      this.action = null;
      this.secret = null;
      return;
    }
    this.occupe = true;
    this.admin.motDePasseTemporaire(this.id).subscribe({
      next: r => { this.secret = r.motDePasseTemporaire; this.occupe = false; },
      error: () => (this.occupe = false)
    });
  }

  message(texte: string): void {
    this.executer(this.admin.envoyerMessage(this.id, this.titreMessage, texte), 'Message envoyé');
  }

  changerNiveau(motif: string): void {
    this.executer(this.admin.changerNiveau(this.id, this.niveau, motif), 'Vérification mise à jour');
  }

  enregistrerProfil(): void {
    const changes: Record<string, string> = {};
    for (const k of this.champsEditables) {
      const avant = this.f!.profil[k] == null ? '' : String(this.f!.profil[k]);
      if ((this.edition[k] ?? '') !== avant) {
        changes[k] = this.edition[k];
      }
    }
    if (!Object.keys(changes).length) {
      this.action = null;
      return;
    }
    this.executer(this.admin.modifierProfil(this.id, changes), 'Profil corrigé');
  }

  basculerTest(): void {
    this.executer(this.admin.compteTest(this.id, !this.f!.resume.compteTest), 'Compte mis à jour');
  }

  clicAvis(a: any): void {
    this.cible = a;
    if (a.masque) {
      this.reafficherAvis(a.id);
    } else {
      this.action = 'avis';
    }
  }

  clicProduit(p: any): void {
    this.cible = p;
    if (p.visible) {
      this.action = 'produit';
    } else {
      this.reafficherProduit(p.id);
    }
  }

  masquerAvis(motif: string): void {
    this.executer(this.admin.visibiliteAvis(this.cible.id, false, motif), 'Avis masqué');
  }

  reafficherAvis(id: string): void {
    this.executer(this.admin.visibiliteAvis(id, true), 'Avis réaffiché');
  }

  masquerProduit(motif: string): void {
    this.executer(this.admin.visibiliteProduit(this.cible.id, false, motif), 'Produit masqué');
  }

  reafficherProduit(id: string): void {
    this.executer(this.admin.visibiliteProduit(id, true), 'Produit réaffiché');
  }

  lire(motif: string): void {
    this.occupe = true;
    this.admin.messagesConversation(this.conversation!.id, motif).subscribe({
      next: m => { this.messages = m; this.occupe = false; },
      error: () => (this.occupe = false)
    });
  }

  fermerLecture(): void {
    this.action = null;
    this.messages = null;
    this.charger();
  }

  private executer(obs: import('rxjs').Observable<unknown>, succes: string): void {
    this.occupe = true;
    obs.subscribe({
      next: () => {
        this.occupe = false;
        this.action = null;
        this.toast.succes(succes);
        this.charger();
      },
      error: () => (this.occupe = false)
    });
  }
}

const LIBELLES_CHAMPS: Record<string, string> = {
  phone: 'Téléphone', email: 'Email', phoneVerifie: 'Téléphone vérifié', languePreferee: 'Langue',
  prenom: 'Prénom', nom: 'Nom', adresse: 'Adresse', typeClient: 'Type de client',
  corpsDeMetier: 'Métier', zoneIntervention: 'Zone d\'intervention', tarifJournalierFcfa: 'Tarif journalier (FCFA)',
  disponibilite: 'Disponibilité', nomCommercial: 'Nom commercial', nif: 'NIF', rccm: 'RCCM',
  domaineActivite: 'Domaine d\'activité', effectif: 'Effectif', specialite: 'Spécialité', numeroOrdre: 'N° d\'ordre',
  agrementMinisteriel: 'Agrément', nomBoutique: 'Nom de la boutique', categories: 'Catégories',
  zonesLivraison: 'Zones de livraison', fraisLivraisonFcfa: 'Frais de livraison (FCFA)', raisonSociale: 'Raison sociale',
  nifOuRccm: 'NIF ou RCCM', typeOrganisation: 'Type d\'organisation', statutLegal: 'Statut légal', oddCible: 'ODD ciblés'
};

const ACTIONS: Record<string, string> = {
  COMPTE_SUSPENDU: 'Compte suspendu', COMPTE_REACTIVE: 'Compte réactivé', PROFIL_CORRIGE: 'Profil corrigé',
  VERIFICATION_MODIFIEE: 'Vérification modifiée', MOT_DE_PASSE_REINITIALISE: 'Mot de passe temporaire créé',
  MESSAGE_EQUIPE: 'Message de l\'équipe', COMPTE_TEST: 'Compte de test modifié', KYC_APPROUVE: 'Document approuvé',
  KYC_REJETE: 'Document refusé'
};
