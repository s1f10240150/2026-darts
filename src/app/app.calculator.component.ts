import { Component } from '@angular/core';
import { PrizeCalculatorComponent } from './prize-calculator.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [PrizeCalculatorComponent],
  template: '<app-prize-calculator></app-prize-calculator>'
})
export class CalculatorAppComponent {}
