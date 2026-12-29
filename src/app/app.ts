
import {
  Component,
  inject,
  ElementRef,
  ViewChild,
  ChangeDetectorRef,
  HostListener
} from '@angular/core';

import {
  RouterOutlet,
  RouterLink,
  RouterLinkActive,
  Router
} from '@angular/router';

import { forkJoin, Observable } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';

import { AuthService } from './auth';

import {
  ApiService,
  ApiTask,
  ImportResult,
  PaginatedTasksResponse
} from './api';

type ExportFormat = 'csv' | 'excel' | 'pdf';
type ImportType = 'tasks' | 'projects' | 'employees';

interface ExportColumn {
  header: string;
  key: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})

export class App {
  private elementRef = inject(ElementRef<HTMLElement>);
  authService = inject(AuthService);
  router = inject(Router);

  private apiService = inject(ApiService);
  private changeDetector = inject(ChangeDetectorRef);

  private importMessageTimer?: ReturnType<typeof setTimeout>;

  @ViewChild('importFileInput')
  importFileInput!: ElementRef<HTMLInputElement>;

  importType: ImportType | null = null;
  isImporting = false;

  importResult: ImportResult | null = null;
  importMessage = '';
  importErrors: string[] = [];


  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const clickedDetails = target.closest('details');

    const openDropdowns: NodeListOf<HTMLDetailsElement> =
  this.elementRef.nativeElement.querySelectorAll('details[open]');

    openDropdowns.forEach((dropdown :HTMLDetailsElement)=> {
      if (!clickedDetails || !dropdown.contains(target)) {
        dropdown.removeAttribute('open');
      }
    });


    if (
      target.closest('.dropdown-menu a') ||
      target.closest('.nested-menu a') ||
      target.closest('.profile-dropdown button')
    ) {
      this.closeDropdowns();
    }
  }


  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.closeDropdowns();
  }

  closeDropdowns(): void {
    const openDropdowns: NodeListOf<HTMLDetailsElement> =
  this.elementRef.nativeElement.querySelectorAll('details[open]');

    openDropdowns.forEach((dropdown:HTMLDetailsElement) => {
      dropdown.removeAttribute('open');
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  startImport(type: ImportType): void {
    this.closeDropdowns();
    if (this.importMessageTimer) {
      clearTimeout(this.importMessageTimer);
    }

    this.importType = type;
    this.importResult = null;
    this.importErrors = [];
    this.importMessage = '';

    if (this.importFileInput) {
      this.importFileInput.nativeElement.value = '';
      this.importFileInput.nativeElement.click();
    }
  }

  async onImportFileSelected(event: Event): Promise<void> {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file || !this.importType) {
      return;
    }

    const extension = file.name.split('.').pop()?.toLowerCase();

    if (extension !== 'csv' && extension !== 'xlsx') {
      this.importMessage = 'Please select a CSV or Excel (.xlsx) file.';
      return;
    }

    this.isImporting = true;
    this.importMessage = 'Reading file and importing records...';
    this.importResult = null;
    this.importErrors = [];

    this.changeDetector.detectChanges();

    try {

      const XLSX = await import('xlsx');

      const buffer = await file.arrayBuffer();

      const workbook = XLSX.read(buffer, {
        type: 'array',
        cellDates: true
      });

      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];

      if (!firstSheet) {
        throw new Error('The selected file does not contain a worksheet.');
      }

      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        firstSheet,
        {
          defval: '',
          raw: false
        }
      );

      if (rows.length === 0) {
        throw new Error('The selected file is empty.');
      }

      let result: ImportResult;

      if (this.importType === 'employees') {
        result = await this.importEmployeeRows(rows);
      } else if (this.importType === 'projects') {
        result = await this.importProjectRows(rows);
      } else {
        result = await this.importTaskRows(rows);
      }

      this.importResult = result;
      this.importErrors = result.errors ?? [];
      this.importMessage = 'Import completed successfully.';

    } catch (error: any) {

      console.error('Import failed:', error);

      this.importMessage =
        error?.error?.title ||
        error?.error?.message ||
        error?.message ||
        'Import failed. Please check the file and try again.';

    } finally {

      this.isImporting = false;
      input.value = '';

      this.changeDetector.detectChanges();

      if (this.importMessageTimer) {
        clearTimeout(this.importMessageTimer);
      }

      this.importMessageTimer = setTimeout(() => {

        this.importMessage = '';
        this.importResult = null;
        this.importErrors = [];

        this.changeDetector.detectChanges();

      }, 3000);

    }
  }

 
private async importEmployeeRows(
  rows: Record<string, unknown>[]
): Promise<ImportResult> {

  const employees = rows.map(row => ({
    emp_Name: this.getCell(
      row,
      'Employee Name',
      'Emp Name',
      'Emp_Name'
    ),
    age: this.getOptionalNumber(row, 'Age'),
    designation: this.getOptionalText(row, 'Designation'),
    userId: this.getOptionalNumber(
      row,
      'User ID',
      'UserId'
    )
  }));

  return this.apiService.importEmployees(employees).toPromise() as Promise<ImportResult>;
}


  private async importProjectRows(
    rows: Record<string, unknown>[]
  ): Promise<ImportResult> {

    const projects = rows.map(row => ({
      pro_Name: this.getCell(
        row,
        'Project Name',
        'Pro Name',
        'Pro_Name'
      ),
      startDate: this.getOptionalDate(row, 'Start Date', 'StartDate'),
      endDate: this.getOptionalDate(row, 'End Date', 'EndDate')
    }));

    return this.apiService.importProjects(projects).toPromise() as Promise<ImportResult>;
  }

  private async importTaskRows(
    rows: Record<string, unknown>[]
  ): Promise<ImportResult> {

    const users = await this.apiService.getUsers().toPromise() ?? [];

    const tasks = rows.map(row => {

      const assignedUserId = this.getOptionalNumber(
        row,
        'Assigned User ID',
        'AssignedToUserId',
        'Assigned To User ID'
      );

      const assignedName = this.getOptionalText(row, 'Assigned To');

      let resolvedUserId: number | null = assignedUserId;

      if (resolvedUserId === null && assignedName) {

        const matchingUser = users.find(
          user =>
            user.fullName.trim().toLowerCase() ===
            assignedName.trim().toLowerCase()
        );

        resolvedUserId = matchingUser?.userId ?? null;
      }

      return {
        task_Name: this.getCell(row, 'Task Name', 'Task_Name', 'Title'),
        emp_Id: this.getOptionalNumber(row, 'Employee ID', 'Emp ID', 'Emp_Id', 'EmpId'),
        pro_Id: this.getOptionalNumber(row, 'Project ID', 'Pro ID', 'Pro_Id', 'ProId'),
        status: this.getOptionalText(row, 'Status') || 'Pending',
        dueDate: this.getOptionalDate(row, 'Due Date', 'DueDate'),
        priority: this.getOptionalText(row, 'Priority') || 'Medium',
        assignedToUserId: resolvedUserId
      };
    });

    const rowsWithUnknownAssignee = rows.filter(row => {

      const assignedName = this.getOptionalText(row, 'Assigned To');

      const assignedId = this.getOptionalNumber(
        row,
        'Assigned User ID',
        'AssignedToUserId',
        'Assigned To User ID'
      );

      if (!assignedName || assignedId !== null) {
        return false;
      }

      return !users.some(
        user =>
          user.fullName.trim().toLowerCase() ===
          assignedName.trim().toLowerCase()
      );

    });

    if (rowsWithUnknownAssignee.length > 0) {
      throw new Error(
        'Some Assigned To names do not match any registered user. ' +
        'Use the correct full name or Assigned User ID in the file.'
      );
    }

    return this.apiService.importTasks(tasks).toPromise() as Promise<ImportResult>;
  }

  private normalizeHeader(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  private getCell(
    row: Record<string, unknown>,
    ...headers: string[]
  ): string {

    const normalizedHeaders = headers.map(header =>
      this.normalizeHeader(header)
    );

    const key = Object.keys(row).find(rowKey =>
      normalizedHeaders.includes(this.normalizeHeader(rowKey))
    );

    return key ? String(row[key] ?? '').trim() : '';
  }

  private getOptionalText(
    row: Record<string, unknown>,
    ...headers: string[]
  ): string {
    return this.getCell(row, ...headers);
  }

  private getOptionalNumber(
    row: Record<string, unknown>,
    ...headers: string[]
  ): number | null {

    const value = this.getCell(row, ...headers);

    if (!value) {
      return null;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : null;
  }

  private getOptionalDate(
    row: Record<string, unknown>,
    ...headers: string[]
  ): string | null {

    const value = this.getCell(row, ...headers);

    if (!value) {
      return null;
    }

    const dateMatch = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

    if (dateMatch) {
      const day = dateMatch[1].padStart(2, '0');
      const month = dateMatch[2].padStart(2, '0');
      const year = dateMatch[3];

      return `${year}-${month}-${day}`;
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      throw new Error(`Invalid date value: ${value}`);
    }

    return date.toISOString().split('T')[0];
  }

  exportTasks(format: ExportFormat): void {

    this.getAllTasksForExport().subscribe({

      next: tasks => {

        const rows = tasks.map(task => ({
          taskId: task.id,
          taskName: task.title,
          status: task.status ?? (task.isCompleted ? 'Completed' : 'Pending'),
          dueDate: task.dueDate
            ? new Date(task.dueDate).toLocaleDateString()
            : '',
          priority: task.priority ?? '',
          assignedTo: task.assignedTo ?? ''
        }));

        void this.downloadExport('Tasks', format, [
          { header: 'Task ID', key: 'taskId' },
          { header: 'Task Name', key: 'taskName' },
          { header: 'Status', key: 'status' },
          { header: 'Due Date', key: 'dueDate' },
          { header: 'Priority', key: 'priority' },
          { header: 'Assigned To', key: 'assignedTo' }
        ], rows);
      },

      error: error => console.error('Task export failed:', error)

    });
  }

  exportProjects(format: ExportFormat): void {

    this.apiService.getProjects().subscribe({

      next: projects => {

        const rows = projects.map(project => ({
          projectId: project.pro_Id,
          projectName: project.pro_Name,
          startDate: project.startDate
            ? new Date(project.startDate).toLocaleDateString()
            : '',
          endDate: project.endDate
            ? new Date(project.endDate).toLocaleDateString()
            : ''
        }));

        void this.downloadExport('Projects', format, [
          { header: 'Project ID', key: 'projectId' },
          { header: 'Project Name', key: 'projectName' },
          { header: 'Start Date', key: 'startDate' },
          { header: 'End Date', key: 'endDate' }
        ], rows);
      },

      error: error => console.error('Project export failed:', error)

    });
  }

  exportEmployees(format: ExportFormat): void {

    this.apiService.getEmployees().subscribe({

      next: employees => {

        const rows = employees.map(employee => ({
          employeeId: employee.emp_Id,
          employeeName: employee.emp_Name,
          age: employee.age ?? '',
          designation: employee.designation ?? ''
        }));

        void this.downloadExport('Employees', format, [
          { header: 'Employee ID', key: 'employeeId' },
          { header: 'Employee Name', key: 'employeeName' },
          { header: 'Age', key: 'age' },
          { header: 'Designation', key: 'designation' }
        ], rows);
      },

      error: error => console.error('Employee export failed:', error)

    });
  }

  private getAllTasksForExport(): Observable<ApiTask[]> {

    const isAdmin = this.authService.isAdmin();

    const firstPageRequest = isAdmin
      ? this.apiService.getPaginatedTasksForAdmin(1, 100)
      : this.apiService.getPaginatedTasksForUser(1, 100);

    return firstPageRequest.pipe(

      switchMap(firstPage => {

        const remainingPages: Observable<PaginatedTasksResponse>[] = [];

        for (let page = 2; page <= firstPage.totalPages; page++) {

          const request = isAdmin
            ? this.apiService.getPaginatedTasksForAdmin(page, 100)
            : this.apiService.getPaginatedTasksForUser(page, 100);

          remainingPages.push(request);
        }

        if (remainingPages.length === 0) {
          return [firstPage.tasks];
        }

        return forkJoin(remainingPages).pipe(
          map(responses => [
            ...firstPage.tasks,
            ...responses.flatMap(response => response.tasks)
          ])
        );
      })

    );
  }

  private async downloadExport(
    name: string,
    format: ExportFormat,
    columns: ExportColumn[],
    rows: Record<string, string | number>[]
  ): Promise<void> {

    try {

      if (format === 'csv') {
        this.downloadCsv(name, columns, rows);

      } else if (format === 'excel') {

        const XLSX = await import('xlsx');

        const worksheetData = [
          columns.map(column => column.header),
          ...rows.map(row =>
            columns.map(column => row[column.key] ?? '')
          )
        ];

        const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(workbook, worksheet, name);
        XLSX.writeFile(workbook, `${name}.xlsx`);

      } else {

        const { jsPDF } = await import('jspdf');
        const { default: autoTable } = await import('jspdf-autotable');

        const document = new jsPDF({
          orientation: 'landscape'
        });

        document.setFontSize(16);
        document.text(`${name} Report`, 14, 15);

        autoTable(document, {
          startY: 23,
          head: [columns.map(column => column.header)],
          body: rows.map(row =>
            columns.map(column => String(row[column.key] ?? ''))
          ),
          styles: {
            fontSize: 8,
            cellPadding: 3
          },
          headStyles: {
            fillColor: [40, 65, 100]
          }
        });

        document.save(`${name}.pdf`);
      }

    } catch (error) {
      console.error(`${name} export failed:`, error);
    }
  }

  private downloadCsv(
    name: string,
    columns: ExportColumn[],
    rows: Record<string, string | number>[]
  ): void {

    const headers = columns.map(column =>
      this.escapeCsv(column.header)
    );

    const data = rows.map(row =>
      columns
        .map(column =>
          this.escapeCsv(String(row[column.key] ?? ''))
        )
        .join(',')
    );

    const csvContent = '\uFEFF' +
      [headers.join(','), ...data].join('\r\n');

    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;'
    });

    this.saveBlob(blob, `${name}.csv`);
  }

  private escapeCsv(value: string): string {
    return `"${value.replace(/"/g, '""')}"`;
  }

  private saveBlob(
    blob: Blob,
    fileName: string
  ): void {

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = fileName;
    link.click();

    URL.revokeObjectURL(url);
  }
}
