import { HistoriqueDevisComponent } from '../../shared/components/historique-devis.component';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { AnnuaireComponent } from '../../shared/components/annuaire.component';
import { DevisPrestataireComponent } from '../../shared/components/devis-prestataire.component';
import { ChantiersListeComponent } from '../../shared/components/chantiers-liste.component';
import { ChantierDetailComponent } from '../../shared/components/chantier-detail.component';

import { ProjetsOuvertsComponent } from '../../shared/components/projets-ouverts.component';
import { ArtisanDashboardComponent } from './pages/dashboard.component';
import { ArtisanProfilComponent } from './pages/profil.component';

/** ArtisanModule - Profil 2 (Artisan), lazy-loaded. */
@NgModule({
  declarations: [ArtisanDashboardComponent, ArtisanProfilComponent],
  imports: [
    SharedModule,
    RouterModule.forChild([
      { path: '', component: ArtisanDashboardComponent },
      { path: 'profil', component: ArtisanProfilComponent },
      { path: 'projets', component: ProjetsOuvertsComponent },
      { path: 'devis', component: DevisPrestataireComponent },
      { path: 'devis-historique', component: HistoriqueDevisComponent },
      { path: 'devis/nouveau/:projetId', component: DevisPrestataireComponent },
      { path: 'chantiers', component: ChantiersListeComponent },
      { path: 'chantiers/:id', component: ChantierDetailComponent },
      { path: 'annuaire', component: AnnuaireComponent }
    ])
  ]
})
export class ArtisanModule {}
