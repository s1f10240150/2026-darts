import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { CalculatorAppComponent } from './app/app.calculator.component';
import { bootstrapApplication } from '@angular/platform-browser';

bootstrapApplication(CalculatorAppComponent).catch(error => console.error(error));
