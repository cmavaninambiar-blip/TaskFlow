import { Component,Input,Output,EventEmitter } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-button',
  styleUrl: './button.css',
  templateUrl: './button.html',
})
export class Button {
  @Input()label='Click me';
  @Output()buttonClick=new EventEmitter<void>();
  onClick(){
    this.buttonClick.emit();
  }
}
