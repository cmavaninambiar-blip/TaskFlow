
import { Component, signal, inject, DestroyRef, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subject, debounceTime, distinctUntilChanged } from 'rxjs';

import { ApiService, ApiTask, TaskStatus } from '../api';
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
  private route = inject(ActivatedRoute);

  private searchSubject = new Subject<string>();

  apiTasks = signal<ApiTask[]>([]);
  searchText = signal('');
  statusFilter = signal('all');

  currentPage = signal(1);
  pageSize = signal(5);
  totalRecords = signal(0);
  totalPages = signal(0);

  totalCount = signal(0);
  pendingCount = signal(0);
  inProgressCount = signal(0);
  completedCount = signal(0);

  filteredTasks = computed(() => this.apiTasks());

  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  isAdmin = this.authService.isAdmin();

  showDeleteDialog = signal(false);
  selectedTaskId: number | null = null;

  constructor() {
    this.loadSummaryCounts();

    this.searchSubject
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.currentPage.set(1);
        this.loadApiTasks();
      });

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const status = params.get('status')?.toLowerCase() ?? 'all';

        const validStatuses = [
          'all',
          'pending',
          'in progress',
          'completed',
          'overdue'
        ];

        this.statusFilter.set(
          validStatuses.includes(status) ? status : 'all'
        );

        this.currentPage.set(1);
        this.loadApiTasks();
      });
  }

  loadSummaryCounts(): void {
    if (this.isAdmin) {
      this.apiService.getAdminDashboardSummary()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: summary => {
            this.totalCount.set(summary.totalTasks);
            this.pendingCount.set(summary.pendingTasks);
            this.inProgressCount.set(summary.inProgressTasks);
            this.completedCount.set(summary.completedTasks);
          },
          error: error => {
            console.error('Task summary error:', error);
          }
        });

      return;
    }

    this.apiService.getTasks()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: tasks => {
          this.totalCount.set(tasks.length);

          this.pendingCount.set(
            tasks.filter(task =>
              (task.status ?? (task.isCompleted ? 'Completed' : 'Pending')) === 'Pending'
            ).length
          );

          this.inProgressCount.set(
            tasks.filter(task => task.status === 'In Progress').length
          );

          this.completedCount.set(
            tasks.filter(task =>
              (task.status ?? (task.isCompleted ? 'Completed' : 'Pending')) === 'Completed'
            ).length
          );
        },
        error: error => {
          console.error('Task summary error:', error);
        }
      });
  }

  onSearchChange(value: string): void {
    this.searchText.set(value);
    this.searchSubject.next(value);
  }

  loadApiTasks(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    const selectedStatus = this.statusFilter();
    const search = this.searchText().trim();

    let backendStatus: string | undefined;

    if (selectedStatus === 'completed') {
      backendStatus = 'Completed';
    } else if (selectedStatus === 'pending') {
      backendStatus = 'Pending';
    } else if (selectedStatus === 'in progress') {
      backendStatus = 'In Progress';
    } else if (selectedStatus === 'overdue') {
      backendStatus = 'Overdue';
    }

    const tasksRequest = this.isAdmin
      ? this.apiService.getPaginatedTasksForAdmin(
          this.currentPage(),
          this.pageSize(),
          backendStatus,
          search
        )
      : this.apiService.getPaginatedTasksForUser(
          this.currentPage(),
          this.pageSize(),
          backendStatus,
          undefined,
          undefined,
          search
        );

    tasksRequest
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false))
      )
      .subscribe({
        next: response => {
          this.apiTasks.set(response.tasks);
          this.totalRecords.set(response.totalRecords);
          this.totalPages.set(response.totalPages);
          this.currentPage.set(response.pageNumber);
        },
        error: error => {
          console.error('API Error:', error);
          this.errorMessage.set('Unable to load tasks. Please try again.');
        }
      });
  }

  changeStatusFilter(status: string): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status: status === 'all' ? null : status },
      queryParamsHandling: 'merge'
    });
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;

    this.currentPage.set(page);
    this.loadApiTasks();
  }

  previousPage(): void {
    this.goToPage(this.currentPage() - 1);
  }

  nextPage(): void {
    this.goToPage(this.currentPage() + 1);
  }

  changePageSize(size: number): void {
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

  deleteApiTask(id: number): void {
    this.selectedTaskId = id;
    this.showDeleteDialog.set(true);
  }

  confirmDelete(): void {
    if (this.selectedTaskId === null) return;

    const id = this.selectedTaskId;

    this.apiService.deleteTask(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage.set('Task deleted successfully!');
          this.errorMessage.set('');
          this.showDeleteDialog.set(false);
          this.selectedTaskId = null;

          if (this.apiTasks().length === 1 && this.currentPage() > 1) {
            this.currentPage.update(page => page - 1);
          }

          this.loadApiTasks();
          this.loadSummaryCounts();

          setTimeout(() => this.successMessage.set(''), 3000);
        },
        error: error => {
          console.error('Delete API Error:', error);
          this.errorMessage.set('Unable to delete task.');
          this.showDeleteDialog.set(false);
          this.selectedTaskId = null;
        }
      });
  }

  cancelDelete(): void {
    this.showDeleteDialog.set(false);
    this.selectedTaskId = null;
  }
}
