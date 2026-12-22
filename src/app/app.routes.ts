
import { Routes } from '@angular/router';

import { adminGuard } from './guards/admin-guard';
import { authGuard } from './auth-guard';
import { DeletedProjects } from './deleted-projects/deleted-projects';
import { Welcome } from './pages/welcome/welcome';
import { TaskList } from './task-list/task-list';
import { TaskDetail } from './task-detail/task-detail';
import { CreateTask } from './create-task/create-task';
import { EditTask } from './edit-task/edit-task';
import { Login } from './login/login';
import { Signup } from './signup/signup';
import { Dashboard } from './dashboard/dashboard';
import { Employees } from './employees/employees';
import { Projects } from './projects/projects';
import { DeletedEmployees } from './deleted-employees/deleted-employees';
import { DeletedTasks } from './deleted-tasks/deleted-tasks';

export const routes: Routes = [
  { path: '', component: Welcome },

  { path: 'login', component: Login },

  { path: 'signup', component: Signup },

  {
    path: 'dashboard',
    component: Dashboard,
    canActivate: [authGuard, adminGuard]
  },

  { path: 'tasks', component: TaskList, canActivate: [authGuard] },

  { path: 'tasks/:id', component: TaskDetail, canActivate: [authGuard] },

  { path: 'create-task', component: CreateTask, canActivate: [authGuard] },

  { path: 'edit-task/:id', component: EditTask, canActivate: [authGuard] },

  {
    path: 'employees',
    component: Employees,
    canActivate: [authGuard, adminGuard]
  },

  {
    path: 'deleted-employees',
    component: DeletedEmployees,
    canActivate: [authGuard, adminGuard]
  },

  {
    path: 'deleted-tasks',
    component: DeletedTasks,
    canActivate: [authGuard, adminGuard]
  },

  {
    path: 'projects',
    component: Projects,
    canActivate: [authGuard, adminGuard]
  },
  {
  path: 'deleted-projects',
  component: DeletedProjects,
  canActivate: [authGuard, adminGuard]
}
];
