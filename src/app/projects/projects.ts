
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';
import { ApiService, Project, CreateProject } from '../api';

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

  projects = signal<Project[]>([]);
  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  isEditing = signal(false);
  selectedProjectId: number | null = null;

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
    this.isEditing.set(true);
    this.selectedProjectId = project.pro_Id;

    this.projectForm.patchValue({
      pro_Name: project.pro_Name,
      startDate: project.startDate?.split('T')[0] ?? '',
      endDate: project.endDate?.split('T')[0] ?? ''
    });
  }

  updateProject(): void {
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
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to update project.');
      }
    });
  }

  deleteProject(id: number): void {
    this.apiService.deleteProject(id).subscribe({
      next: () => {
        this.successMessage.set('Project deleted successfully!');
        this.loadProjects();
        setTimeout(() => {
    this.successMessage.set('');
  }, 3000);
      },
      error: error => {
        console.error(error);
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
