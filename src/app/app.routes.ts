import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { AuthPage } from './pages/auth/auth';
import { BookingsPage } from './pages/bookings/bookings';
import { HomePage } from './pages/home/home';
import { ProfilePage } from './pages/profile/profile';
import { TrainDetailsPage } from './pages/train-details/train-details';
import { TrainsPage } from './pages/trains/trains';
import { BookPage } from './pages/book/book';

export const routes: Routes = [
  {
    path: '',
    component: HomePage,
  },
  {
    path: 'trains',
    component: TrainsPage,
  },
  {
    path: 'trains/:id',
    component: TrainDetailsPage,
  },
  {
    path: 'auth/:mode',
    component: AuthPage,
  },
  {
    path: 'profile',
    component: ProfilePage,
    canActivate: [authGuard],
  },
  {
    path: 'bookings',
    component: BookingsPage,
    canActivate: [authGuard],
  },
  {
    path: 'book',
    component: BookPage,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
