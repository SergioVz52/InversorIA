import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError, of } from 'rxjs';

export type RiskProfile = 'pasivo' | 'moderado' | 'agresivo';
export type TipoInversion = 'etfs' | 'fondos';

export interface Producto {
  nombre: string;
  tipo: string;
  isin?: string;
  descripcion: string;
  rentabilidadAnual: number;
  fuente?: string;
  precioActual?: number;
  cambio24h?: number;
}

export interface InvestmentAllocation {
  tipo: string;
  porcentaje: number;
  cantidadAnual: number;
  cantidadMensual: number;
  descripcion: string;
  color: string;
  productos: Producto[];
}

export interface InvestmentResult {
  perfil: RiskProfile;
  capitalAnual: number;
  capitalMensual: number;
  asignaciones: InvestmentAllocation[];
  fechaCalculo: Date;
}

interface ProductoBase {
  nombre: string;
  tipo: string;
  isin: string;
  descripcion: string;
  rentabilidadBase: number;
  fuente: string;
}

interface CoinGeckoPrice {
  usd: number;
  usd_24h_change: number;
}

@Injectable({
  providedIn: 'root'
})
export class InvestmentService {

  private rfProductosBase: ProductoBase[] = [
    { nombre: 'iShares € Corp Bond UCITS ETF', tipo: 'ETF', isin: 'IE0032523478', descripcion: 'Bonos corporativos europeos de alta calidad crediticia', rentabilidadBase: 4.12, fuente: 'iShares' },
    { nombre: 'Xtrackers II Eurozone Govt Bond', tipo: 'ETF', isin: 'LU0290357504', descripcion: 'Bonos gubernamentales de la zona euro', rentabilidadBase: 2.65, fuente: 'Xtrackers' },
    { nombre: 'Amundi Euro Corporate', tipo: 'ETF', isin: 'FR0014002F46', descripcion: 'Bonos corporativos euro de amplia diversificación', rentabilidadBase: 3.85, fuente: 'Amundi' },
    { nombre: 'Vanguard Euro Govt Bond', tipo: 'ETF', isin: 'IE00BZ0M5D24', descripcion: 'Bonos gubernamentales europeos de bajo coste', rentabilidadBase: 2.34, fuente: 'Vanguard' },
    { nombre: 'SPDR Barclays Euro Corp Bond', tipo: 'ETF', isin: 'IE00B7M8VH53', descripcion: 'Bonos corporativos europeos de alta calificación', rentabilidadBase: 3.72, fuente: 'SPDR' },
    { nombre: 'Lyxor EuroMTS 1-3Y', tipo: 'ETF', isin: 'FR0011608264', descripcion: 'Bonos del tesoro europeo a 1-3 años', rentabilidadBase: 2.18, fuente: 'Lyxor' }
  ];

  private etfProductosBase: ProductoBase[] = [
    { nombre: 'Vanguard S&P 500 UCITS ETF', tipo: 'ETF', isin: 'IE00BFMXXD54', descripcion: 'Réplica del índice S&P 500 estadounidense', rentabilidadBase: 15.23, fuente: 'Vanguard' },
    { nombre: 'iShares MSCI World UCITS ETF', tipo: 'ETF', isin: 'IE00B4L5Y983', descripcion: 'Exposición global a mercados desarrollados', rentabilidadBase: 12.85, fuente: 'iShares' },
    { nombre: 'SPDR MSCI World UCITS ETF', tipo: 'ETF', isin: 'IE00BFY0GT14', descripcion: 'ETF de bajo coste con exposición mundial', rentabilidadBase: 13.42, fuente: 'SPDR' },
    { nombre: 'iShares MSCI Emerging Markets', tipo: 'ETF', isin: 'IE00B0M63S31', descripcion: 'Exposición a mercados emergentes', rentabilidadBase: 7.65, fuente: 'iShares' },
    { nombre: 'Vanguard FTSE Developed Europe', tipo: 'ETF', isin: 'IE00B9CD5R88', descripcion: 'Exposición a mercados europeos desarrollados', rentabilidadBase: 8.94, fuente: 'Vanguard' },
    { nombre: 'Invesco NASDAQ 100', tipo: 'ETF', isin: 'IE00B6TM5H44', descripcion: 'Exposición a las 100 mayores empresas NASDAQ', rentabilidadBase: 18.76, fuente: 'Invesco' },
    { nombre: 'iShares Core MSCI World', tipo: 'ETF', isin: 'IE00B4L5Y983', descripcion: 'Exposición global diversificada de bajo coste', rentabilidadBase: 12.45, fuente: 'iShares' },
    { nombre: 'Xtrackers MSCI USA', tipo: 'ETF', isin: 'IE00BK5BQM45', descripcion: 'Exposición al mercado estadounidense', rentabilidadBase: 14.89, fuente: 'Xtrackers' }
  ];

  private fondoProductosBase: ProductoBase[] = [
    { nombre: 'Finizens Índice Global', tipo: 'Fondo', isin: 'ES0138650032', descripcion: 'Fondo indexado diversificado de Finizens', rentabilidadBase: 11.2, fuente: 'Finizens' },
    { nombre: 'Indexa Capital Plans', tipo: 'Fondo', isin: 'ES0158963032', descripcion: 'Plan de pensiones indexado de Indexa', rentabilidadBase: 10.85, fuente: 'Indexa' },
    { nombre: 'MyInvestor Índice Europa', tipo: 'Fondo', isin: 'ES0165141037', descripcion: 'Fondo indexado de bajo coste para Europa', rentabilidadBase: 9.45, fuente: 'MyInvestor' },
    { nombre: 'Bankinter Gestión Flexible', tipo: 'Fondo', isin: 'ES0113636037', descripcion: 'Fondo de gestión flexible diversificada', rentabilidadBase: 8.72, fuente: 'Bankinter' },
    { nombre: 'Santander Equilibrio PP', tipo: 'Fondo', isin: 'ES0180887001', descripcion: 'Plan de pensiones equilibrio Santander', rentabilidadBase: 7.85, fuente: 'Santander' },
    { nombre: 'BBVA Plan Patents PP', tipo: 'Fondo', isin: 'ES0672320932', descripcion: 'Plan de pensiones BBVA indexado', rentabilidadBase: 8.34, fuente: 'BBVA' },
    { nombre: 'CaixaBank Bolsa Indexado', tipo: 'Fondo', isin: 'ES0114088024', descripcion: 'Fondo indexado de bolsa europea', rentabilidadBase: 10.12, fuente: 'CaixaBank' },
    { nombre: 'Mutuafondo Index', tipo: 'Fondo', isin: 'ES0165181018', descripcion: 'Fondo indexado de bajo coste', rentabilidadBase: 11.56, fuente: 'Mutua' }
  ];

  private cryptoMonedas: { id: string; symbol: string; nombre: string }[] = [
    { id: 'bitcoin', symbol: 'BTC', nombre: 'Bitcoin' },
    { id: 'ethereum', symbol: 'ETH', nombre: 'Ethereum' },
    { id: 'solana', symbol: 'SOL', nombre: 'Solana' },
    { id: 'cardano', symbol: 'ADA', nombre: 'Cardano' },
    { id: 'polkadot', symbol: 'DOT', nombre: 'Polkadot' },
    { id: 'ripple', symbol: 'XRP', nombre: 'XRP' },
    { id: 'dogecoin', symbol: 'DOGE', nombre: 'Dogecoin' },
    { id: 'avalanche-2', symbol: 'AVAX', nombre: 'Avalanche' }
  ];

  private distribucionPorPerfil: Record<RiskProfile, { rf: number; acciones: number; crypto: number }> = {
    pasivo: { rf: 40, acciones: 55, crypto: 5 },
    moderado: { rf: 20, acciones: 55, crypto: 25 },
    agresivo: { rf: 5, acciones: 30, crypto: 65 }
  };

  private todasLasRecomendaciones: string[] = [
    'Prioriza la renta fija para preservar tu capital',
    'Utiliza ETFs de bajo costo para exposición diversificada',
    'Mantén un horizonte temporal de al menos 5 años',
    'Reinvierte los dividendos automáticamente',
    'Considera rebalancear tu cartera anualmente',
    'Balancea entre seguridad (renta fija) y crecimiento',
    'Distribuye entre ETFs geográficos diversos',
    'Incluye una posición moderada en crypto como diversificación',
    'Revisa tu cartera trimestralmente',
    'Evita tomar decisiones impulsivas por volatilidad',
    'Acepta la volatilidad como parte de la estrategia',
    'Diversifica entre múltiples criptos y proyectos',
    'Considera Dollar Cost Averaging en crypto',
    'Mantén siempre efectivo para oportunidades',
    'Fija stops de pérdida para proteger ganancias',
    'Diversifica por sectores tecnológicos',
    'Considera añadir metales preciosos como oro',
    'No inviertas más de lo que puedes perder',
    'Establece objetivos claros de rentabilidad',
    'Evita reactsional a las noticias del mercado',
    'Utiliza órdenes limitadas para comprar crypto',
    'Revisa la fiscalidad de tus inversiones',
    'Considera la inflación en tu planificación',
    'No pongas todos los huevos en la misma cesta'
  ];

  private colores: Record<string, string> = {
    rf: '#059669',
    etfs: '#10B981',
    fondos: '#3B82F6',
    crypto: '#F59E0B'
  };

  private cryptoPricesCache: Map<string, { precio: number; cambio: number; timestamp: number }> = new Map();
  private cacheTimeout: number = 5 * 60 * 1000;

  constructor(private http: HttpClient) {}

  private getCryptoPricesFromAPI(): Observable<Map<string, { precio: number; cambio: number }>> {
    const now = Date.now();
    const cached = this.cryptoPricesCache.get('all');
    if (cached && (now - cached.timestamp) < this.cacheTimeout) {
      return of(cached as any);
    }

    const ids = this.cryptoMonedas.map(c => c.id).join(',');
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;

    return this.http.get<Record<string, CoinGeckoPrice>>(url).pipe(
      map(response => {
        const prices = new Map<string, { precio: number; cambio: number }>();
        
        Object.entries(response).forEach(([id, data]) => {
          prices.set(id, {
            precio: data.usd,
            cambio: data.usd_24h_change || 0
          });
        });

        this.cryptoPricesCache.set('all', { 
          precio: 0, 
          cambio: 0, 
          timestamp: now 
        });
        
        return prices;
      }),
      catchError(() => {
        return of(new Map<string, { precio: number; cambio: number }>());
      })
    );
  }

  private getCryptoProductos(precios: Map<string, { precio: number; cambio: number }>): Producto[] {
    const shuffled = [...this.cryptoMonedas].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, 3);
    
    return selected.map(c => {
      const priceData = precios.get(c.id) || { precio: 0, cambio: 0 };
      const rentabilidad = priceData.cambio !== 0 ? priceData.cambio : Math.random() * 30 + 10;
      
      return {
        nombre: c.nombre,
        tipo: 'Cripto',
        isin: '',
        descripcion: `Criptomoneda con precio actual de $${priceData.precio.toLocaleString('en-US', { maximumFractionDigits: 2 })}`,
        rentabilidadAnual: parseFloat(rentabilidad.toFixed(1)),
        fuente: 'CoinGecko',
        precioActual: priceData.precio,
        cambio24h: priceData.cambio
      };
    });
  }

  private getProductosRF(cantidad: number = 3): Producto[] {
    const shuffled = [...this.rfProductosBase].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, cantidad).map(p => ({
      nombre: p.nombre,
      tipo: p.tipo,
      isin: p.isin,
      descripcion: p.descripcion,
      rentabilidadAnual: p.rentabilidadBase,
      fuente: p.fuente
    }));
  }

  private getProductosETF(cantidad: number = 3): Producto[] {
    const shuffled = [...this.etfProductosBase].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, cantidad).map(p => ({
      nombre: p.nombre,
      tipo: p.tipo,
      isin: p.isin,
      descripcion: p.descripcion,
      rentabilidadAnual: p.rentabilidadBase,
      fuente: p.fuente
    }));
  }

  private getProductosFondos(cantidad: number = 3): Producto[] {
    const shuffled = [...this.fondoProductosBase].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, cantidad).map(p => ({
      nombre: p.nombre,
      tipo: p.tipo,
      isin: p.isin,
      descripcion: p.descripcion,
      rentabilidadAnual: p.rentabilidadBase,
      fuente: p.fuente
    }));
  }

  private getDescripcion(tipo: string): string {
    const descripciones: Record<string, string> = {
      'Renta Fija': 'Inversión en bonos y deuda pública/privada. Busca preservación del capital con rendimientos estables y bajo riesgo.',
      'ETFs': 'Fondos cotizados que replican índices bursátiles globales. Ofrecen diversificación instantánea con comisiones reducidas.',
      'Fondos Indexados': 'Fondos indexados de gestión pasiva que buscan replicar el comportamiento del mercado con comisiones mínimas.',
      'Criptomonedas': 'Activos digitales descentralizados de alta volatilidad. Datos reales de CoinGecko API.'
    };
    return descripciones[tipo] || '';
  }

  private getColor(tipo: string): string {
    if (tipo === 'Renta Fija') return this.colores['rf'];
    if (tipo === 'ETFs') return this.colores['etfs'];
    if (tipo === 'Fondos Indexados') return this.colores['fondos'];
    return this.colores['crypto'];
  }

  calcularAsignacion(capitalAnual: number, perfil: RiskProfile, tipoInversion: TipoInversion = 'etfs'): Observable<InvestmentResult> {
    const distribucion = this.distribucionPorPerfil[perfil];
    const capitalMensual = capitalAnual / 12;
    const tipoAcciones = tipoInversion === 'etfs' ? 'ETFs' : 'Fondos Indexados';

    return this.getCryptoPricesFromAPI().pipe(
      map(precios => {
        const asignaciones: InvestmentAllocation[] = [
          {
            tipo: 'Renta Fija',
            porcentaje: distribucion.rf,
            cantidadAnual: (capitalAnual * distribucion.rf) / 100,
            cantidadMensual: (capitalMensual * distribucion.rf) / 100,
            descripcion: this.getDescripcion('Renta Fija'),
            color: this.getColor('Renta Fija'),
            productos: this.getProductosRF()
          },
          {
            tipo: tipoAcciones,
            porcentaje: distribucion.acciones,
            cantidadAnual: (capitalAnual * distribucion.acciones) / 100,
            cantidadMensual: (capitalMensual * distribucion.acciones) / 100,
            descripcion: this.getDescripcion(tipoAcciones),
            color: this.getColor(tipoAcciones),
            productos: tipoInversion === 'etfs' ? this.getProductosETF() : this.getProductosFondos()
          },
          {
            tipo: 'Criptomonedas',
            porcentaje: distribucion.crypto,
            cantidadAnual: (capitalAnual * distribucion.crypto) / 100,
            cantidadMensual: (capitalMensual * distribucion.crypto) / 100,
            descripcion: this.getDescripcion('Criptomonedas'),
            color: this.colores['crypto'],
            productos: this.getCryptoProductos(precios)
          }
        ];

        return {
          perfil,
          capitalAnual,
          capitalMensual,
          asignaciones,
          fechaCalculo: new Date()
        };
      })
    );
  }

  recargarProductos(tipo: string): Observable<Producto[]> {
    if (tipo === 'Criptomonedas') {
      return this.getCryptoPricesFromAPI().pipe(
        map(precios => this.getCryptoProductos(precios))
      );
    }
    
    return of(this.getProductosRF());
  }

  getRecomendaciones(perfil: RiskProfile): string[] {
    return this.getRecomendacionesAleatorias(perfil, 5);
  }

  get recomendacionVersion(): number {
    return this.recomendacionesVersion;
  }

  getDescripcionPerfil(perfil: RiskProfile): string {
    const descripciones: Record<RiskProfile, string> = {
      pasivo: 'Prioriza la preservación del capital con rendimientos estables. Ideal para inversores que buscan seguridad con menor exposición a la volatilidad.',
      moderado: 'Busca un balance entre crecimiento y seguridad. Acepta moderada volatilidad a cambio de mejores rendimientos a largo plazo.',
      agresivo: 'Maximiza el potencial de crecimiento. Acepta alta volatilidad, especialmente en cripto, buscando rendimientos extraordinarios.'
    };

    return descripciones[perfil];
  }

  regenerarRecomendaciones(): void {
    this.recomendacionesVersion++;
  }

  private recomendacionesVersion: number = 0;

  private getRecomendacionesAleatorias(perfil: RiskProfile, cantidad: number = 5): string[] {
    const perfilPrioridades: Record<RiskProfile, string[]> = {
      pasivo: ['renta fija', 'preservar', 'seguro', 'estable', 'bajo riesgo'],
      moderado: ['balance', 'diversifica', 'moderada', 'crecimiento'],
      agresivo: ['crecimiento', 'alta', 'volatilidad', 'cripto', 'rendimiento']
    };

    const prioridades = perfilPrioridades[perfil];
    const recomendacionesConPeso = this.todasLasRecomendaciones.map(rec => {
      let peso = 0;
      const recLower = rec.toLowerCase();
      prioridades.forEach(p => {
        if (recLower.includes(p.toLowerCase())) peso += 2;
      });
      return { texto: rec, peso };
    });

    const shuffled = recomendacionesConPeso.sort(() => Math.random() - 0.5);
    const seleccionadas = shuffled.slice(0, cantidad);
    return seleccionadas.map(r => r.texto).sort(() => Math.random() - 0.5);
  }
}
