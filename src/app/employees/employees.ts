
import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService, Employee, CreateEmployee } from '../api';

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
  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');
  isEditing = signal(false);
  selectedEmployeeId: number | null = null;

  employeeForm = this.fb.group({
    emp_Name: ['', [Validators.required, Validators.maxLength(50)]],
    age: [null as number | null],
    designation: ['']
  });

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.apiService.getEmployees().subscribe({
      next: data => {
        this.employees.set(data);
        this.isLoading.set(false);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to load employees.');
        this.isLoading.set(false);
      }
    });
  }

  addEmployee(): void {
    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      return;
    }

    const employee: CreateEmployee = {
      emp_Name: this.employeeForm.value.emp_Name!.trim(),
      age: this.employeeForm.value.age ?? null,
      designation: this.employeeForm.value.designation || null
    };

    this.apiService.addEmployee(employee).subscribe({
      next: () => {
        this.successMessage.set('Employee added successfully!');
        this.employeeForm.reset();
        this.loadEmployees();
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to add employee.');
      }
    });
  }

  editEmployee(employee: Employee): void {
    this.isEditing.set(true);
    this.selectedEmployeeId = employee.emp_Id;

    this.employeeForm.patchValue({
      emp_Name: employee.emp_Name,
      age: employee.age,
      designation: employee.designation
    });
  }

  updateEmployee(): void {
    if (this.employeeForm.invalid || this.selectedEmployeeId === null) {
      this.employeeForm.markAllAsTouched();
      return;
    }

    const employee: CreateEmployee = {
      emp_Name: this.employeeForm.value.emp_Name!.trim(),
      age: this.employeeForm.value.age ?? null,
      designation: this.employeeForm.value.designation || null
    };

    this.apiService.updateEmployee(this.selectedEmployeeId, employee).subscribe({
      next: () => {
        this.successMessage.set('Employee updated successfully!');
        this.cancelEdit();
        this.loadEmployees();
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to update employee.');
      }
    });
  }

 deleteEmployee(id: number): void {
  this.errorMessage.set('');
  this.successMessage.set('');

  this.apiService.deleteEmployee(id).subscribe({
    next: () => {
      this.successMessage.set('Employee deleted successfully!');
      this.loadEmployees();
    },
    error: error => {
      console.error(error);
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
