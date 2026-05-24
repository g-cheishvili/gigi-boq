import { Route } from '@angular/router';
import { BoqCreateComponent } from './boq-create';
import { BoqEditorComponent } from './boq-editor';
import { BoqPrintComponent } from './boq-print';

/** Mounted at `projects/:projectId/boqs` (see app routes). */
export const BOQ_ROUTES: Route[] = [
  { path: 'new', component: BoqCreateComponent },
  { path: ':boqId', component: BoqEditorComponent },
  { path: ':boqId/print', component: BoqPrintComponent },
];
