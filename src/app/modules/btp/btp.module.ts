import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { AnnuaireComponent } from '../../shared/components/annuaire.component';
import { DevisPrestataireComponent } from '../../shared/components/devis-prestataire.component';
import { ChantiersListeComponent } from '../../shared/components/chantiers-liste.component';
import { ChantierDetailComponent } from '../../shared/components/chantier-detail.component';

import { MissionsComponent } from '../../shared/components/missions.component';
import { ProjetsOuvertsComponent } from '../../shared/components/projets-ouverts.component';
import { AppelsOffresComponent } from './pages/appels-offres.component';
import { BtpProfilComponent } from './pages/profil.component';

/** BtpModule - Profil Entreprise BTP, lazy-loaded. */
@NgModule({
  declarations: [AppelsOffresComponent, BtpProfilComponent],
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: AppelsOffresComponent },
      { path: 'missions', component: MissionsComponent },
      { path: 'projets', component: ProjetsOuvertsComponent },
      { path: 'devis', component: DevisPrestataireComponent },
      { path: 'devis/nouveau/:projetId', component: DevisPrestataireComponent },
      { path: 'chantiers', component: ChantiersListeComponent },
      { path: 'chantiers/:id', component: ChantierDetailComponent },
      { path: 'annuaire', component: AnnuaireComponent },
      { path: 'profil', component: BtpProfilComponent }
    ])
  ]
})
export class BtpModule {}
