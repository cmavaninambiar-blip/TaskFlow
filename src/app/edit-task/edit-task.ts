
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService, ApiTask, AppUser } from '../api';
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
  isLoading = signal(true);
  isSaving = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  taskForm = new FormGroup({
    title: new FormControl('', [
      Validators.required,
      Validators.minLength(3)
    ]),
    isCompleted: new FormControl(false, {
      nonNullable: true
    }),
    dueDate: new FormControl(''),
    priority: new FormControl<'Low' | 'Medium' | 'High'>(
      'Medium',
      Validators.required
    ),
    assignedToUserId: new FormControl<number | null>(null)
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
    }

    this.loadTask();
  }

  loadUsers(): void {
    this.apiService.getUsers().subscribe({
      next: users => {
        this.users.set(users);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to load users.');
      }
    });
  }

  loadTask(): void {
    this.apiService.getTaskById(this.taskId).subscribe({
      next: task => {
        if (!task) {
          this.errorMessage.set('Task not found.');
          this.isLoading.set(false);
          return;
        }

        this.taskForm.patchValue({
          title: task.title,
          isCompleted: task.isCompleted,
          dueDate: task.dueDate?.split('T')[0] ?? '',
          priority: task.priority ?? 'Medium',
          assignedToUserId: task.assignedToUserId ?? null
        });

        this.isLoading.set(false);
      },
      error: error => {
        console.error(error);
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

    const updatedTask: ApiTask = {
      id: this.taskId,
      title: this.taskForm.value.title!.trim(),
      isCompleted: this.taskForm.value.isCompleted!,
      dueDate: this.taskForm.value.dueDate || null,
      priority: this.taskForm.value.priority ?? 'Medium',
      assignedToUserId: this.isAdmin
        ? this.taskForm.value.assignedToUserId ?? null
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
        console.error(error);
        this.isSaving.set(false);
        this.errorMessage.set(
          error.status === 403
            ? 'You are not allowed to update this task.'
            : 'Unable to update task.'
        );
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/tasks']);
  }
}
