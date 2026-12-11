
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [],
  templateUrl: './welcome.html',
  styleUrl: './welcome.css'
})
export class Welcome implements OnInit, OnDestroy {

  private redirectTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.redirectTimer = setTimeout(() => {
      this.router.navigate(['/login']);
    }, 2000);
  }

  ngOnDestroy(): void {
    if (this.redirectTimer) {
      clearTimeout(this.redirectTimer);
    }
  }
}
