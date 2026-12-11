
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  provideHttpClientTesting,
  HttpTestingController
} from '@angular/common/http/testing';

import { ApiService, ApiTask } from './api';

describe('ApiService', () => {
  let service: ApiService;
  let httpMock: HttpTestingController;

  const apiUrl = 'https://localhost:7255/api/Tasks';

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ApiService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch tasks', () => {
    const tasks: ApiTask[] = [
      { id: 1, 
        title: 'Test Task', 
        isCompleted: false ,
        dueDate:null
      }
    ];

    service.getTasks().subscribe(result => {
      expect(result).toEqual(tasks);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('GET');
    req.flush(tasks);
  });

  it('should add a task', () => {
    const task: ApiTask = {
      id: 2,
      title: 'New Task',
      isCompleted: false,
      dueDate:null
    };

    service.addTask(task).subscribe(result => {
      expect(result).toEqual(task);
    });

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(task);
    req.flush(task);
  });

  it('should update a task', () => {
    const task: ApiTask = {
      id: 1,
      title: 'Updated Task',
      isCompleted: true,
      dueDate:null  
    };

    service.updateTask(1, task).subscribe(result => {
      expect(result).toEqual(task);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('PUT');
    req.flush(task);
  });

  it('should delete a task', () => {
    service.deleteTask(1).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('should return task titles', () => {
    const tasks: ApiTask[] = [
      { id: 1, title: 'Angular', isCompleted: false, dueDate:null },
      { id: 2, title: 'Dotnet', isCompleted: true , dueDate:null}
    ];

    service.getTaskTitles().subscribe(result => {
      expect(result).toEqual(['Angular', 'Dotnet']);
    });

    httpMock.expectOne(apiUrl).flush(tasks);
  });

  it('should return completed tasks', () => {
    const tasks: ApiTask[] = [
      { id: 1, title: 'Angular', isCompleted: false, dueDate:null },
      { id: 2, title: 'Dotnet', isCompleted: true, dueDate:null }
    ];

    service.getCompletedTasks().subscribe(result => {
      expect(result).toEqual([tasks[1]]);
    });

    httpMock.expectOne(apiUrl).flush(tasks);
  });
});
