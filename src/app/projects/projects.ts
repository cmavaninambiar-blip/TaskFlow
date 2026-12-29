
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';

import { ApiService, Project, CreateProject } from '../api';
import { AuthService } from '../auth';

function dateRangeValidator(control: AbstractControl): ValidationErrors | null {
  const startDate = control.get('startDate')?.value;
  const endDate = control.get('endDate')?.value;

  if (startDate && endDate && endDate < startDate) {
    return { endDateBeforeStartDate: true };
  }

  return null;
}

@Component({
  selector: 'app-projects',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './projects.html',
  styleUrl: './projects.css'
})
export class Projects implements OnInit {

  private fb = inject(FormBuilder);
  private apiService = inject(ApiService);
  private authService = inject(AuthService);

  isAdmin = computed(() => this.authService.isAdmin());

  projects = signal<Project[]>([]);
  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  projectToDelete = signal<Project | null>(null);
  isEditing = signal(false);
  selectedProjectId: number | null = null;

  currentPage = signal(1);
  pageSize = signal(5);

  totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.projects().length / this.pageSize())
    );
  }

  totalRecords(): number {
    return this.projects().length;
  }

  paginatedProjects(): Project[] {
    const startIndex = (this.currentPage() - 1) * this.pageSize();

    return this.projects().slice(
      startIndex,
      startIndex + this.pageSize()
    );
  }

  previousPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update(page => page - 1);
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update(page => page + 1);
    }
  }

  changePageSize(value: number): void {
    this.pageSize.set(value);
    this.currentPage.set(1);
  }

  projectForm = this.fb.group({
    pro_Name: ['', [
      Validators.required,
      Validators.maxLength(100)
    ]],
    startDate: [''],
    endDate: ['']
  }, {
    validators: dateRangeValidator
  });

  ngOnInit(): void {
    this.loadProjects();
  }

  loadProjects(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.apiService.getProjects().subscribe({
      next: data => {
        this.projects.set(data);

        if (this.currentPage() > this.totalPages()) {
          this.currentPage.set(this.totalPages());
        }

        this.isLoading.set(false);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to load projects.');
        this.isLoading.set(false);
      }
    });
  }

  addProject(): void {
    if (!this.isAdmin()) return;

    if (this.projectForm.invalid) {
      this.projectForm.markAllAsTouched();
      return;
    }

    const project: CreateProject = {
      pro_Name: this.projectForm.value.pro_Name!.trim(),
      startDate: this.projectForm.value.startDate || null,
      endDate: this.projectForm.value.endDate || null
    };

    this.apiService.addProject(project).subscribe({
      next: () => {
        this.successMessage.set('Project added successfully!');
        this.projectForm.reset();
        this.currentPage.set(1);
        this.loadProjects();

        setTimeout(() => {
          this.successMessage.set('');
        }, 3000);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to add project.');
      }
    });
  }

  editProject(project: Project): void {
    if (!this.isAdmin()) return;

    this.isEditing.set(true);
    this.selectedProjectId = project.pro_Id;

    this.projectForm.patchValue({
      pro_Name: project.pro_Name,
      startDate: project.startDate?.split('T')[0] ?? '',
      endDate: project.endDate?.split('T')[0] ?? ''
    });
  }

  updateProject(): void {
    if (!this.isAdmin()) return;

    if (this.projectForm.invalid || this.selectedProjectId === null) {
      this.projectForm.markAllAsTouched();
      return;
    }

    const project: CreateProject = {
      pro_Name: this.projectForm.value.pro_Name!.trim(),
      startDate: this.projectForm.value.startDate || null,
      endDate: this.projectForm.value.endDate || null
    };

    this.apiService.updateProject(this.selectedProjectId, project).subscribe({
      next: () => {
        this.successMessage.set('Project updated successfully!');
        this.cancelEdit();
        this.loadProjects();

        setTimeout(() => {
          this.successMessage.set('');
        }, 3000);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to update project.');
      }
    });
  }

  requestDelete(project: Project): void {
  if (!this.isAdmin()) return;

  this.projectToDelete.set(project);
  this.errorMessage.set('');
  this.successMessage.set('');
}

cancelDelete(): void {
  this.projectToDelete.set(null);
}

confirmDelete(): void {
  const project = this.projectToDelete();

  if (!project || !this.isAdmin()) return;

  this.apiService.deleteProject(project.pro_Id).subscribe({
    next: () => {
      this.successMessage.set('Project deleted successfully!');

      setTimeout(() => {
        this.successMessage.set('');
      }, 3000);

      this.projectToDelete.set(null);
      this.loadProjects();
    },
    error: error => {
      console.error(error);
      this.projectToDelete.set(null);

      this.errorMessage.set(
        error.status === 409
          ? 'This project has assigned tasks. Remove or reassign those tasks first.'
          : 'Unable to delete project.'
      );
    }
  });
}
  cancelEdit(): void {
    this.isEditing.set(false);
    this.selectedProjectId = null;
    this.projectForm.reset();
  }
}
