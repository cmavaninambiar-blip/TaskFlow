import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditTask } from './edit-task';
import { ActivatedRoute,provideRouter } from '@angular/router';
import { ApiService } from '../api';
import { of } from 'rxjs';
describe('EditTask', () => {
  let component: EditTask;
  let fixture: ComponentFixture<EditTask>;

  const mockApiService={
    getTasks:()=> of([]),
    updateTask:()=>of({
      id:1,
      title:'Test Task',
      isCompleted:false
    })
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditTask],
      providers:[
        provideRouter([]),
        {
        provide:ActivatedRoute,
        useValue:{
          snapshot:{
            paramMap:{
              get:(key:string)=>key=='id'?'1':null
            }
          }
        }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(EditTask);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
