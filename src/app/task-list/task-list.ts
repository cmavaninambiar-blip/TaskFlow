
import { Component, signal, inject, DestroyRef, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ApiService, ApiTask } from '../api';
import { AuthService } from '../auth';

@Component({
  selector: 'app-task-list',
  imports: [CommonModule, RouterLink],
  templateUrl: './task-list.html',
  styleUrl: './task-list.css',
})
export class TaskList {

  private apiService = inject(ApiService);
  private authService = inject(AuthService);
  private destroyRef = inject(DestroyRef);
  private router = inject(Router);

  apiTasks = signal<ApiTask[]>([]);

  searchText = signal('');
  statusFilter = signal('all');

  filteredTasks = computed(() => {
    const search = this.searchText().toLowerCase().trim();
    const status = this.statusFilter();

    return this.apiTasks().filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(search);

      const matchesStatus =
        status === 'all' ||
        (status === 'completed' && task.isCompleted) ||
        (status === 'pending' && !task.isCompleted);

      return matchesSearch && matchesStatus;
    });
  });

  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  isAdmin = this.authService.isAdmin();
  showDeleteDialog = signal(false);
  selectedTaskId: number | null = null;

  constructor() {
    this.loadApiTasks();
  }

  loadApiTasks() {
    console.log('Current role:', this.authService.role());
    console.log('Is Admin:', this.authService.isAdmin());

    this.isLoading.set(true);
    this.errorMessage.set('');

    const tasksRequest = this.authService.isAdmin()
      ? this.apiService.getAllTasksForAdmin()
      : this.apiService.getTasks();

    tasksRequest
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isLoading.set(false);
        })
      )
      .subscribe({
        next: (data) => {
          console.log('Loaded tasks:', data);
          this.apiTasks.set(data);
        },
        error: (error) => {
          console.error('API Error:', error);
          this.errorMessage.set(
            'Unable to load tasks. Please try again.'
          );
        }
      });
  }

  viewTask(id: number): void {
    this.router.navigate(['/tasks', id]);
  }

  editTask(id: number): void {
    this.router.navigate(['/edit-task', id]);
  }

  deleteApiTask(id: number) {
    this.selectedTaskId = id;
    this.showDeleteDialog.set(true);
  }

  confirmDelete() {
    if (this.selectedTaskId === null) {
      return;
    }

    const id = this.selectedTaskId;

    this.apiService.deleteTask(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage.set('Task deleted successfully!');
          this.errorMessage.set('');

          this.showDeleteDialog.set(false);
          this.selectedTaskId = null;

          this.loadApiTasks();
        },
        error: (error) => {
          console.error('Delete API Error:', error);

          this.errorMessage.set('Unable to delete task.');
          this.showDeleteDialog.set(false);
          this.selectedTaskId = null;
        }
      });
  }

  cancelDelete() {
    this.showDeleteDialog.set(false);
    this.selectedTaskId = null;
  }
}
