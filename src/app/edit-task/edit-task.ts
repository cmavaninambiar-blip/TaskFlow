
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  ApiService,
  ApiTask,
  AppUser,
  Project,
  TaskStatus
} from '../api';
import { AuthService } from '../auth';

@Component({
  selector: 'app-edit-task',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './edit-task.html',
  styleUrl: './edit-task.css',
})
export class EditTask implements OnInit {
  private apiService = inject(ApiService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  isAdmin = this.authService.isAdmin();

  taskId = 0;

  users = signal<AppUser[]>([]);
  projects = signal<Project[]>([]);

  isLoading = signal(true);
  isSaving = signal(false);
  isLoadingUsers = signal(false);
  isLoadingProjects = signal(false);

  errorMessage = signal('');
  successMessage = signal('');
  usersErrorMessage = signal('');
  projectsErrorMessage = signal('');

  taskForm = new FormGroup({
    title: new FormControl('', [
      Validators.required,
      Validators.minLength(3)
    ]),
    status: new FormControl<TaskStatus>('Pending', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    dueDate: new FormControl(''),
    priority: new FormControl<'Low' | 'Medium' | 'High'>(
      'Medium',
      Validators.required
    ),
    assignedToUserId: new FormControl<number | null>(null),
    pro_Id: new FormControl<number | null>(null)
  });

  ngOnInit(): void {
    this.taskId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(this.taskId) || this.taskId <= 0) {
      this.errorMessage.set('Invalid task ID.');
      this.isLoading.set(false);
      return;
    }

    if (this.isAdmin) {
      this.loadUsers();
      this.loadProjects();
    }

    this.loadTask();
  }

  loadUsers(): void {
    this.isLoadingUsers.set(true);
    this.usersErrorMessage.set('');

    this.apiService.getEmployees().subscribe({
      next: employees => {
        const linkedUsers: AppUser[] = employees
          .filter(employee =>
            employee.userId !== null &&
            employee.userId !== undefined
          )
          .map(employee => ({
            userId: employee.userId!,
            fullName: employee.userName || employee.emp_Name,
            email: employee.email || ''
          }));

        this.users.set(linkedUsers);
        this.isLoadingUsers.set(false);
      },
      error: error => {
        console.error('Employee Accounts API Error:', error);
        this.usersErrorMessage.set(
          'Unable to load employee accounts. Please try again.'
        );
        this.isLoadingUsers.set(false);
      }
    });
  }

  loadProjects(): void {
    this.isLoadingProjects.set(true);
    this.projectsErrorMessage.set('');

    this.apiService.getProjects().subscribe({
      next: projects => {
        this.projects.set(projects);
        this.isLoadingProjects.set(false);
      },
      error: error => {
        console.error('Projects API Error:', error);
        this.projectsErrorMessage.set('Unable to load projects. Please try again.');
        this.isLoadingProjects.set(false);
      }
    });
  }

 loadTask(): void {
  const taskRequest = this.isAdmin
    ? this.apiService.getAdminTaskById(this.taskId)
    : this.apiService.getTaskById(this.taskId);

  taskRequest.subscribe({
    next: task => {
      if (!task) {
        this.errorMessage.set('Task not found.');
        this.isLoading.set(false);
        return;
      }

      const currentStatus: TaskStatus =
        task.status ??
        (task.isCompleted ? 'Completed' : 'Pending');

      this.taskForm.patchValue({
        title: task.title,
        status: currentStatus,
        dueDate: task.dueDate?.split('T')[0] ?? '',
        priority: task.priority ?? 'Medium',
        assignedToUserId: task.assignedToUserId ?? null,
        pro_Id: task.pro_Id ?? null
      });

      this.isLoading.set(false);
    },
    error: error => {
      console.error('Load Task Error:', error);
      this.errorMessage.set('Unable to load task.');
      this.isLoading.set(false);
    }
  });
}

  onSubmit(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    if (this.isSaving()) {
      return;
    }

    const status = this.taskForm.value.status ?? 'Pending';

    const updatedTask: ApiTask = {
      id: this.taskId,
      title: this.taskForm.value.title!.trim(),
      status,
      isCompleted: status === 'Completed',
      dueDate: this.taskForm.value.dueDate || null,
      priority: this.taskForm.value.priority ?? 'Medium',
      assignedToUserId: this.isAdmin
        ? this.taskForm.value.assignedToUserId ?? null
        : null,
      pro_Id: this.isAdmin
        ? this.taskForm.value.pro_Id ?? null
        : null
    };

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.apiService.updateTask(this.taskId, updatedTask).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.successMessage.set('Task updated successfully!');

        setTimeout(() => this.router.navigate(['/tasks']), 1000);
      },
      error: error => {
        console.error('Update Task Error:', error);
        this.isSaving.set(false);

        this.errorMessage.set(
          error.status === 403
            ? 'You are not allowed to update this task.'
            : error.status === 409
              ? 'A task with this name already exists.'
              : 'Unable to update task.'
        );
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/tasks']);
  }
}
