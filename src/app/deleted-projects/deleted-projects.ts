
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Project } from '../api';

@Component({
  selector: 'app-deleted-projects',
  imports: [CommonModule, FormsModule],
  templateUrl: './deleted-projects.html',
  styleUrl: './deleted-projects.css'
})
export class DeletedProjects implements OnInit {
  private apiService = inject(ApiService);

  deletedProjects = signal<Project[]>([]);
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
    this.loadDeletedProjects();
  }

  loadDeletedProjects(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.apiService.getDeletedProjects(
      this.currentPage(),
      this.pageSize,
      this.searchText()
    ).subscribe({
      next: response => {
        this.deletedProjects.set(response.projects);
        this.totalRecords.set(response.totalRecords);
        this.totalPages.set(response.totalPages);
        this.isLoading.set(false);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to load deleted projects.');
        this.isLoading.set(false);
      }
    });
  }

  searchProjects(): void {
    this.currentPage.set(1);
    this.loadDeletedProjects();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) {
      return;
    }

    this.currentPage.set(page);
    this.loadDeletedProjects();
  }

  restoreProject(id: number): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    this.apiService.restoreProject(id).subscribe({
      next: () => {
        this.successMessage.set('Project restored successfully!');
        this.loadDeletedProjects();

        setTimeout(() => {
          this.successMessage.set('');
        }, 3000);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to restore project.');
      }
    });
  }
}
