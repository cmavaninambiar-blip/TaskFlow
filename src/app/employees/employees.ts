
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService, Employee, CreateEmployee, AppUser } from '../api';

@Component({
  selector: 'app-employees',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './employees.html',
  styleUrl: './employees.css'
})
export class Employees implements OnInit {

  private fb = inject(FormBuilder);
  private apiService = inject(ApiService);

  employees = signal<Employee[]>([]);
  users = signal<AppUser[]>([]);

  isLoading = signal(false);
  isSaving = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  isEditing = signal(false);
  selectedEmployeeId: number | null = null;

  employeeToDelete = signal<Employee | null>(null);

  currentPage = signal(1);
  pageSize = signal(5);

  totalPages(): number {
    return Math.max(1, Math.ceil(this.employees().length / this.pageSize()));
  }

  totalRecords(): number {
    return this.employees().length;
  }

  paginatedEmployees(): Employee[] {
    const startIndex = (this.currentPage() - 1) * this.pageSize();
    return this.employees().slice(startIndex, startIndex + this.pageSize());
  }

  availableUsers(): AppUser[] {
    const linkedUserIds = this.employees()
      .filter(employee => employee.emp_Id !== this.selectedEmployeeId)
      .map(employee => employee.userId)
      .filter((id): id is number => id !== null);

    return this.users().filter(user =>
      !linkedUserIds.includes(user.userId) ||
      user.userId === this.employeeForm.value.userId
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

  employeeForm = this.fb.group({
    emp_Name: ['', [
      Validators.required,
      Validators.maxLength(50)
    ]],
    age: [null as number | null, [
      Validators.required,
      Validators.min(18),
      Validators.max(100)
    ]],
    designation: ['', [
      Validators.required,
      Validators.maxLength(50)
    ]],
    userId: [null as number | null]
  });

  ngOnInit(): void {
    this.loadUsers();
    this.loadEmployees();
  }

  loadUsers(): void {
    this.apiService.getUsers().subscribe({
      next: users => this.users.set(users),
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to load login users.');
      }
    });
  }

  loadEmployees(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.apiService.getEmployees().subscribe({
      next: data => {
        this.employees.set(data);

        if (this.currentPage() > this.totalPages()) {
          this.currentPage.set(this.totalPages());
        }

        this.isLoading.set(false);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to load employees.');
        this.isLoading.set(false);
      }
    });
  }

  private getEmployeePayload(): CreateEmployee {
    return {
      emp_Name: this.employeeForm.value.emp_Name!.trim(),
      age: this.employeeForm.value.age ?? null,
      designation: this.employeeForm.value.designation || null,
      userId: this.employeeForm.value.userId ?? null
    };
  }

  addEmployee(): void {
    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    this.apiService.addEmployee(this.getEmployeePayload()).subscribe({
      next: () => {
        this.successMessage.set('Employee added successfully!');
        this.employeeForm.reset();
        this.currentPage.set(1);
        this.isSaving.set(false);
        this.loadEmployees();

        setTimeout(() => this.successMessage.set(''), 3000);
      },
      error: error => {
        console.error(error);
        this.isSaving.set(false);
        this.errorMessage.set(
          error.status === 409
            ? 'This login user is already linked to another employee.'
            : 'Unable to add employee.'
        );
      }
    });
  }

  editEmployee(employee: Employee): void {
    this.isEditing.set(true);
    this.selectedEmployeeId = employee.emp_Id;

    this.employeeForm.patchValue({
      emp_Name: employee.emp_Name,
      age: employee.age,
      designation: employee.designation,
      userId: employee.userId
    });
  }

  updateEmployee(): void {
    if (this.employeeForm.invalid || this.selectedEmployeeId === null) {
      this.employeeForm.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');

    this.apiService.updateEmployee(
      this.selectedEmployeeId,
      this.getEmployeePayload()
    ).subscribe({
      next: () => {
        this.successMessage.set('Employee updated successfully!');
        this.isSaving.set(false);
        this.cancelEdit();
        this.loadEmployees();

        setTimeout(() => this.successMessage.set(''), 3000);
      },
      error: error => {
        console.error(error);
        this.isSaving.set(false);
        this.errorMessage.set(
          error.status === 409
            ? 'This login user is already linked to another employee.'
            : 'Unable to update employee.'
        );
      }
    });
  }

  requestDelete(employee: Employee): void {
    this.employeeToDelete.set(employee);
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  cancelDelete(): void {
    this.employeeToDelete.set(null);
  }

  confirmDelete(): void {
    const employee = this.employeeToDelete();

    if (!employee) return;

    this.apiService.deleteEmployee(employee.emp_Id).subscribe({
      next: () => {
        this.successMessage.set(
          'Employee moved to deleted employees successfully!'
        );

        setTimeout(() => this.successMessage.set(''), 3000);

        this.employeeToDelete.set(null);
        this.loadEmployees();
      },
      error: error => {
        console.error(error);
        this.employeeToDelete.set(null);

        this.errorMessage.set(
          error.status === 409
            ? 'This employee has assigned tasks. Reassign or remove those tasks first.'
            : 'Unable to delete employee.'
        );
      }
    });
  }

  cancelEdit(): void {
    this.isEditing.set(false);
    this.selectedEmployeeId = null;
    this.employeeForm.reset();
  }
}
