import type { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/authentication/pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'tabs',
    canActivate: [authGuard],
    loadComponent: () => import('./layouts/tabs/tabs.layout').then((m) => m.TabsPage),
    children: [
      {
        path: 'patients',
        loadComponent: () => import('./features/clinical/pages/patients/patients.page').then((m) => m.PatientsPage),
      },
      {
        path: 'patients/register',
        loadComponent: () => import('./features/clinical/pages/register/register.page').then((m) => m.RegisterPage),
      },
      {
        path: 'patients/:mrNo/summary',
        loadComponent: () =>
          import('./features/clinical/pages/summary/case-summary.page').then((m) => m.CaseSummaryPage),
      },
      {
        path: 'appointments',
        loadComponent: () =>
          import('./features/clinical/pages/appointments/appointments.page').then((m) => m.AppointmentsPage),
      },
      {
        path: 'appointments/book',
        data: { book: true },
        loadComponent: () =>
          import('./features/clinical/pages/appointments/appointments.page').then((m) => m.AppointmentsPage),
      },
      {
        path: 'patients/:mrNo/assessment',
        loadComponent: () =>
          import('./features/clinical/pages/assessment/assessment.page').then((m) => m.AssessmentPage),
      },
      {
        path: 'patients/:mrNo/rx/new',
        loadComponent: () => import('./features/clinical/pages/write-rx/write-rx.page').then((m) => m.WriteRxPage),
      },
      {
        path: 'patients/:mrNo/rx/:rxId',
        loadComponent: () =>
          import('./features/clinical/pages/prescriptions/prescriptions.page').then((m) => m.ViewRxPage),
      },
      {
        path: 'patients/:mrNo/rx',
        loadComponent: () =>
          import('./features/clinical/pages/prescriptions/prescriptions.page').then((m) => m.PrescriptionListPage),
      },
      {
        path: 'ward',
        loadComponent: () => import('./features/clinical/pages/ward/ward.page').then((m) => m.WardPage),
      },
      {
        path: 'ward/:mrNo',
        loadComponent: () => import('./features/clinical/pages/inpatient/inpatient.page').then((m) => m.InpatientPage),
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/pages/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'dashboard/patients/:patientId',
        loadComponent: () =>
          import('./features/dashboard/pages/patient-detail/patient-detail.page').then((m) => m.PatientDetailPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/profile/pages/profile/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: 'settings',
        loadComponent: () => import('./features/settings/pages/settings/settings.page').then((m) => m.SettingsPage),
      },
      {
        path: '',
        redirectTo: 'appointments',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'tabs/appointments',
  },
  {
    path: '**',
    redirectTo: 'tabs/appointments',
  },
];
