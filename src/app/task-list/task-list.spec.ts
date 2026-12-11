import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TaskList } from './task-list';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../api';
import { TaskDataService } from '../task-data';

describe('TaskList', () => {
  let component: TaskList;
  let fixture: ComponentFixture<TaskList>;
  
  const mockApiService={
    getTasks:()=>of([]),
    getTaskTitles:()=>of([]),
    getCompletedTasks:()=>of([]),
    getTaskById:()=>of(undefined),
    getTasksWithErrorHandling:()=>of([]),
    deleteTask:()=>of(undefined)
  }

  const mockTaskDataService={
    getTasks:()=>[],
    markCompleted:()=>{}
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskList],
      providers:[
        provideRouter([]),
        {provide:ApiService,useValue:mockApiService},
        {provide:TaskDataService,useValue:mockTaskDataService}
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TaskList);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
