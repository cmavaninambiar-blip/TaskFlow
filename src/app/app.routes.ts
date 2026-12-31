
import { Routes } from '@angular/router';

import { adminGuard } from './guards/admin-guard';
import { authGuard } from './auth-guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/welcome/welcome').then(m => m.Welcome)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./login/login').then(m => m.Login)
  },
  {
    path: 'signup',
    loadComponent: () =>
      import('./signup/signup').then(m => m.Signup)
  },
  {
  path: 'forgot-password',
  loadComponent: () =>
    import('./forgot-password/forgot-password').then(m => m.ForgotPassword)
},
{
  path: 'reset-password',
  loadComponent: () =>
    import('./reset-password/reset-password').then(m => m.ResetPassword)
},
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./dashboard/dashboard').then(m => m.Dashboard),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'tasks',
    loadComponent: () =>
      import('./task-list/task-list').then(m => m.TaskList),
    canActivate: [authGuard]
  },
  {
    path: 'tasks/:id',
    loadComponent: () =>
      import('./task-detail/task-detail').then(m => m.TaskDetail),
    canActivate: [authGuard]
  },
  {
    path: 'create-task',
    loadComponent: () =>
      import('./create-task/create-task').then(m => m.CreateTask),
    canActivate: [authGuard]
  },
  {
    path: 'edit-task/:id',
    loadComponent: () =>
      import('./edit-task/edit-task').then(m => m.EditTask),
    canActivate: [authGuard]
  },
  {
    path: 'employees',
    loadComponent: () =>
      import('./employees/employees').then(m => m.Employees),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'deleted-employees',
    loadComponent: () =>
      import('./deleted-employees/deleted-employees').then(m => m.DeletedEmployees),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'deleted-tasks',
    loadComponent: () =>
      import('./deleted-tasks/deleted-tasks').then(m => m.DeletedTasks),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'projects',
    loadComponent: () =>
      import('./projects/projects').then(m => m.Projects),
    canActivate: [authGuard, adminGuard]
  },
  {
    path: 'deleted-projects',
    loadComponent: () =>
      import('./deleted-projects/deleted-projects').then(m => m.DeletedProjects),
    canActivate: [authGuard, adminGuard]
  }
];
