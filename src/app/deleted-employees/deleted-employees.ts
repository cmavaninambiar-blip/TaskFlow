
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Employee } from '../api';

@Component({
  selector: 'app-deleted-employees',
  imports: [CommonModule, FormsModule],
  templateUrl: './deleted-employees.html',
  styleUrl: './deleted-employees.css'
})
export class DeletedEmployees implements OnInit {

  private apiService = inject(ApiService);

  deletedEmployees = signal<Employee[]>([]);
  searchText = signal('');

  isLoading = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  filteredEmployees = computed(() => {
    const search = this.searchText().trim().toLowerCase();

    return this.deletedEmployees().filter(employee =>
      employee.emp_Id.toString().includes(search) ||
      employee.emp_Name.toLowerCase().includes(search) ||
      (employee.designation || '').toLowerCase().includes(search)
    );
  });

  ngOnInit(): void {
    this.loadDeletedEmployees();
  }

  loadDeletedEmployees(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.apiService.getDeletedEmployees().subscribe({
      next: data => {
        this.deletedEmployees.set(data);
        this.isLoading.set(false);
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to load deleted employees.');
        this.isLoading.set(false);
      }
    });
  }

  restoreEmployee(id: number): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    this.apiService.restoreEmployee(id).subscribe({
      next: () => {
        this.successMessage.set('Employee restored successfully!');
        setTimeout(() => {
  this.successMessage.set('');
}, 3000);
        this.loadDeletedEmployees();
      },
      error: error => {
        console.error(error);
        this.errorMessage.set('Unable to restore employee.');
      }
    });
  }
}
