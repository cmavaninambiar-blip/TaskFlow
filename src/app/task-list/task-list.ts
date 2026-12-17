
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

  currentPage = signal(1);
  pageSize = signal(5);
  totalRecords = signal(0);
  totalPages = signal(0);

  filteredTasks = computed(() => {
    const search = this.searchText().toLowerCase().trim();

    return this.apiTasks().filter(task =>
      task.title.toLowerCase().includes(search)
    );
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

    const selectedStatus = this.statusFilter();

    let backendStatus: string | undefined;

    if (selectedStatus === 'completed') {
      backendStatus = 'Completed';
    } else if (selectedStatus === 'pending') {
      backendStatus = 'Pending';
    }

    const tasksRequest = this.authService.isAdmin()
      ? this.apiService.getPaginatedTasksForAdmin(
          this.currentPage(),
          this.pageSize(),
          backendStatus
        )
      : this.apiService.getPaginatedTasksForUser(
          this.currentPage(),
          this.pageSize(),
          backendStatus
        );

    tasksRequest
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false))
      )
      .subscribe({
        next: (response) => {
          console.log('Loaded tasks:', response);

          this.apiTasks.set(response.tasks);
          this.totalRecords.set(response.totalRecords);
          this.totalPages.set(response.totalPages);
          this.currentPage.set(response.pageNumber);
        },
        error: (error) => {
          console.error('API Error:', error);

          this.errorMessage.set(
            'Unable to load tasks. Please try again.'
          );
        }
      });
  }

  changeStatusFilter(status: string) {
    this.statusFilter.set(status);
    this.currentPage.set(1);
    this.loadApiTasks();
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages()) {
      return;
    }

    this.currentPage.set(page);
    this.loadApiTasks();
  }

  previousPage() {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage() {
    this.goToPage(this.currentPage() + 1);
  }

  changePageSize(size: number) {
    this.pageSize.set(size);
    this.currentPage.set(1);
    this.loadApiTasks();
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

          if (
            this.apiTasks().length === 1 &&
            this.currentPage() > 1
          ) {
            this.currentPage.update(page => page - 1);
          }

          this.loadApiTasks();
          setTimeout(() => {
    this.successMessage.set('');
  }, 3000);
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
