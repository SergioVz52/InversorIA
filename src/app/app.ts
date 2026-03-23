import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InvestmentCalculatorComponent } from './components/investment-calculator/investment-calculator.component';
import { ResultsDisplayComponent } from './components/results-display/results-display.component';
import { InvestmentResult } from './services/investment.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, InvestmentCalculatorComponent, ResultsDisplayComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  resultado: InvestmentResult | null = null;

  constructor(private cdr: ChangeDetectorRef) {}

  onResultadoCalculado(resultado: InvestmentResult): void {
    this.resultado = resultado;
    this.cdr.detectChanges();
    setTimeout(() => {
      const resultsSection = document.querySelector('.results-section');
      if (resultsSection) {
        resultsSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  }
}
