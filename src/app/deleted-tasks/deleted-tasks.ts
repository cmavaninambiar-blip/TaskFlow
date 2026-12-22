
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, DatabaseTaskResponse } from '../api';

@Component({
  selector: 'app-deleted-tasks',
  imports: [CommonModule, FormsModule],
  templateUrl: './deleted-tasks.html',
  styleUrl: './deleted-tasks.css'
})
export class DeletedTasks implements OnInit {

  private apiService = inject(ApiService);

  deletedTasks = signal<DatabaseTaskResponse[]>([]);
  searchText = signal('');

  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  currentPage = signal(1);
  pageSize = 5;
  totalRecords = signal(0);
  totalPages = signal(0);

  pages = computed(() =>
    Array.from({ length: this.totalPages() }, (_, i) => i + 1)
  );

  ngOnInit(): void {
    this.loadDeletedTasks();
  }

  loadDeletedTasks(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.apiService.getDeletedTasks(
      this.currentPage(),
      this.pageSize,
      this.searchText()
    ).subscribe({
      next: response => {
        this.deletedTasks.set(response.tasks);
        this.totalRecords.set(response.totalRecords);
        this.totalPages.set(response.totalPages);
        this.isLoading.set(false);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to load deleted tasks.');
        this.isLoading.set(false);
      }
    });
  }

  searchTasks(): void {
    this.currentPage.set(1);
    this.loadDeletedTasks();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }

    this.currentPage.set(page);
    this.loadDeletedTasks();
  }

  restoreTask(id: number): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    this.apiService.restoreTask(id).subscribe({
      next: () => {
        this.successMessage.set('Task restored successfully!');
        this.loadDeletedTasks();
        setTimeout(() => {
        this.successMessage.set('');
      }, 3000);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to restore task.');
      }
    });
  }
}
