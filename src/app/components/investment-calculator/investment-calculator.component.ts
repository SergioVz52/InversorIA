import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { InvestmentService, RiskProfile, InvestmentResult, TipoInversion } from '../../services/investment.service';

@Component({
  selector: 'app-investment-calculator',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './investment-calculator.component.html',
  styleUrl: './investment-calculator.component.scss'
})
export class InvestmentCalculatorComponent {
  @Output() resultadoCalculado = new EventEmitter<InvestmentResult>();

  capital: number = 10000;
  perfil: RiskProfile = 'moderado';
  tipoInversion: TipoInversion = 'etfs';
  mostrarError: boolean = false;

  perfiles: { value: RiskProfile; label: string; icon: string }[] = [
    { value: 'pasivo', label: 'Perfil Pasivo', icon: '🛡️' },
    { value: 'moderado', label: 'Perfil Moderado', icon: '⚖️' },
    { value: 'agresivo', label: 'Perfil Agresivo', icon: '🚀' }
  ];

  tiposInversion: { value: TipoInversion; label: string }[] = [
    { value: 'etfs', label: 'ETFs' },
    { value: 'fondos', label: 'Fondos Indexados' }
  ];

  constructor(private investmentService: InvestmentService) {}

  calcular(): void {
    if (this.capital <= 0) {
      this.mostrarError = true;
      return;
    }
    this.mostrarError = false;
    this.investmentService.calcularAsignacion(this.capital, this.perfil, this.tipoInversion).subscribe(resultado => {
      this.resultadoCalculado.emit(resultado);
    });
  }

  seleccionarPerfil(perfil: RiskProfile): void {
    this.perfil = perfil;
  }

  formatearNumero(valor: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(valor);
  }
}
