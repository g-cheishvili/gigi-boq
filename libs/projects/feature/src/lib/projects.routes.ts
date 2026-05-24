import { Route } from '@angular/router';
import { ProjectsListComponent } from './projects-list';
import { ProjectDetailComponent } from './project-detail';

export const PROJECTS_ROUTES: Route[] = [
  { path: '', component: ProjectsListComponent },
  { path: ':projectId', component: ProjectDetailComponent },
];
