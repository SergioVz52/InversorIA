import { Component, Input, OnChanges, SimpleChanges, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { InvestmentResult, InvestmentService } from '../../services/investment.service';

@Component({
  selector: 'app-results-display',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './results-display.component.html',
  styleUrl: './results-display.component.scss'
})
export class ResultsDisplayComponent implements OnChanges {
  @Input() resultado!: InvestmentResult;
  expandedCards: Set<string> = new Set();
  recomendacionesList: string[] = [];

  constructor(private investmentService: InvestmentService, private cdr: ChangeDetectorRef) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['resultado'] && this.resultado) {
      this.expandedCards.clear();
      this.recomendacionesList = this.investmentService.getRecomendaciones(this.resultado.perfil);
      console.log('Recomendaciones generadas:', this.recomendacionesList);
    }
  }

  get descripcionPerfil(): string {
    return this.investmentService.getDescripcionPerfil(this.resultado.perfil);
  }

  get nombrePerfil(): string {
    const nombres: Record<string, string> = {
      pasivo: 'Perfil Pasivo',
      moderado: 'Perfil Moderado',
      agresivo: 'Perfil Agresivo'
    };
    return nombres[this.resultado.perfil];
  }

  formatearNumero(valor: number): string {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(valor);
  }

  getAngulo(asignacion: any, index: number): number {
    if (!this.resultado) return 0;
    let angulo = 0;
    for (let i = 0; i < index; i++) {
      angulo += (this.resultado.asignaciones[i].porcentaje / 100) * 360;
    }
    return angulo;
  }

  copiarISIN(isin: string): void {
    navigator.clipboard.writeText(isin).then(() => {
      alert('ISIN copiado: ' + isin);
    });
  }

  toggleExpand(tipo: string): void {
    if (this.expandedCards.has(tipo)) {
      this.expandedCards.delete(tipo);
    } else {
      this.expandedCards.add(tipo);
    }
  }

  isExpanded(tipo: string): boolean {
    return this.expandedCards.has(tipo);
  }

  recargarResultados(): void {
    this.investmentService.regenerarRecomendaciones();
    this.cdr.detectChanges();
  }

  recargarSeccion(tipo: string): void {
    this.investmentService.recargarProductos(tipo).subscribe(nuevosProductos => {
      const asignacion = this.resultado.asignaciones.find(a => a.tipo === tipo);
      if (asignacion) {
        asignacion.productos = nuevosProductos;
        this.cdr.detectChanges();
      }
    });
  }
}
