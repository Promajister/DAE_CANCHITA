import { Component, Directive, ElementRef, OnDestroy, computed, inject, input, signal } from '@angular/core';

function pasoLindo(v: number): number {
  if (v <= 0) return 1;
  const e = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e;
}

function escala(max: number) {
  const paso = Math.max(1, pasoLindo(max / 5));
  const top = Math.max(paso, Math.ceil(max / paso) * paso);
  const ticks: number[] = [];
  for (let t = 0; t <= top + 1e-9; t += paso) ticks.push(t);
  return { top, ticks };
}

@Directive()
abstract class Medible implements OnDestroy {
  private el = inject(ElementRef<HTMLElement>);
  protected ancho = signal(560);
  private ro = new ResizeObserver((e) => {
    const w = Math.round(e[0].contentRect.width);
    if (w > 0) this.ancho.set(w);
  });
  constructor() {
    this.ro.observe(this.el.nativeElement);
  }
  ngOnDestroy() {
    this.ro.disconnect();
  }
}

@Component({
  selector: 'app-bar-chart',
  template: `
    <svg [attr.viewBox]="'0 0 ' + W() + ' ' + H()" [attr.width]="W()" [attr.height]="H()" class="chart" role="img" [attr.aria-label]="titulo()">
      @for (t of ticks(); track t) {
        <line [attr.x1]="P" [attr.x2]="W() - 6" [attr.y1]="y(t)" [attr.y2]="y(t)" class="grid" />
        <text [attr.x]="P - 6" [attr.y]="y(t) + 4" text-anchor="end" class="eje">{{ t }}</text>
      }
      @for (d of datos(); track d.label; let i = $index) {
        <rect [attr.x]="x(i)" [attr.y]="y(d.value)" [attr.width]="barra()" [attr.height]="H() - B - y(d.value)" rx="4" [attr.fill]="d.color ?? color()">
          <title>{{ d.label }}: {{ d.value }}{{ unidad() }}</title>
        </rect>
        @if (valores() && d.value > 0) {
          <text [attr.x]="x(i) + barra() / 2" [attr.y]="y(d.value) - 6" text-anchor="middle" class="valor">{{ d.value }}</text>
        }
        <text [attr.x]="x(i) + barra() / 2" [attr.y]="H() - B + 18" text-anchor="middle" class="eje">{{ d.label }}</text>
      }
    </svg>
  `,
  styleUrl: './charts.scss',
})
export class BarChart extends Medible {
  datos = input.required<Array<{ label: string; value: number; color?: string }>>();
  color = input('#1558B1');
  unidad = input('');
  titulo = input('');
  valores = input(true);
  maximo = input<number>();
  alto = input(220);
  W = computed(() => this.ancho());
  H = computed(() => this.alto());
  P = 30;
  B = 26;
  esc = computed(() => escala(Math.max(this.maximo() ?? 0, ...this.datos().map((d) => d.value), 1)));
  top = computed(() => this.esc().top);
  ticks = computed(() => this.esc().ticks);
  barra = computed(() => Math.min(56, ((this.W() - this.P - 10) / this.datos().length) * 0.6));
  x(i: number) {
    const slot = (this.W() - this.P - 10) / this.datos().length;
    return this.P + 4 + i * slot + (slot - this.barra()) / 2;
  }
  y(v: number) {
    return 16 + (1 - v / this.top()) * (this.H() - this.B - 16);
  }
}

@Component({
  selector: 'app-stacked-chart',
  template: `
    <div class="leyenda">
      @for (s of series(); track s; let i = $index) {
        <span><i [style.background]="colores()[i]"></i>{{ s }}</span>
      }
    </div>
    <svg [attr.viewBox]="'0 0 ' + W() + ' ' + H" [attr.width]="W()" [attr.height]="H" class="chart" role="img" aria-label="Uso semanal por deporte">
      @for (t of ticks(); track t) {
        <line [attr.x1]="P" [attr.x2]="W() - 6" [attr.y1]="y(t)" [attr.y2]="y(t)" class="grid" />
        <text [attr.x]="P - 6" [attr.y]="y(t) + 4" text-anchor="end" class="eje">{{ t }}</text>
      }
      @for (col of valores(); track $index; let i = $index) {
        @for (seg of segmentos(col); track $index; let j = $index) {
          <rect [attr.x]="x(i)" [attr.y]="y(seg.fin)" [attr.width]="barra()" [attr.height]="y(seg.ini) - y(seg.fin)" [attr.fill]="colores()[j]">
            <title>{{ etiquetas()[i] }} · {{ series()[j] }}: {{ col[j] }} reservas</title>
          </rect>
        }
        <text [attr.x]="x(i) + barra() / 2" [attr.y]="H - B + 18" text-anchor="middle" class="eje">{{ etiquetas()[i] }}</text>
      }
    </svg>
  `,
  styleUrl: './charts.scss',
})
export class StackedChart extends Medible {
  etiquetas = input.required<string[]>();
  series = input.required<string[]>();
  colores = input.required<string[]>();
  valores = input.required<number[][]>();
  W = computed(() => this.ancho());
  H = 260;
  P = 34;
  B = 26;
  esc = computed(() => escala(Math.max(...this.valores().map((c) => c.reduce((a, b) => a + b, 0)))));
  top = computed(() => this.esc().top);
  ticks = computed(() => this.esc().ticks);
  barra = computed(() => Math.min(70, ((this.W() - this.P - 10) / this.valores().length) * 0.55));
  segmentos(col: number[]) {
    let acc = 0;
    return col.map((v) => {
      const ini = acc;
      acc += v;
      return { ini, fin: acc };
    });
  }
  x(i: number) {
    const slot = (this.W() - this.P - 10) / this.valores().length;
    return this.P + 4 + i * slot + (slot - this.barra()) / 2;
  }
  y(v: number) {
    return 10 + (1 - v / this.top()) * (this.H - this.B - 10);
  }
}

@Component({
  selector: 'app-gauge',
  template: `
    <svg viewBox="0 0 120 70" class="gauge" role="img" [attr.aria-label]="valor() + ' de ' + maximo()">
      <path d="M10 62 A50 50 0 0 1 110 62" class="g-fondo" />
      <path d="M10 62 A50 50 0 0 1 110 62" class="g-valor" [attr.stroke-dasharray]="largo" [attr.stroke-dashoffset]="largo * (1 - valor() / maximo())" />
      <text x="60" y="58" text-anchor="middle" class="g-texto">{{ valor() }} / {{ maximo() }}</text>
    </svg>
  `,
  styleUrl: './charts.scss',
})
export class Gauge {
  valor = input.required<number>();
  maximo = input.required<number>();
  largo = Math.PI * 50;
}

@Component({
  selector: 'app-ring',
  template: `
    <svg viewBox="0 0 120 120" class="ring" role="img" [attr.aria-label]="texto()">
      <circle cx="60" cy="60" r="48" class="r-fondo" />
      <circle cx="60" cy="60" r="48" class="r-valor" [attr.stroke]="color()" [attr.stroke-dasharray]="largo" [attr.stroke-dashoffset]="largo * (1 - pct())" transform="rotate(-90 60 60)" />
      <text x="60" y="58" text-anchor="middle" class="r-texto">{{ texto() }}</text>
      <text x="60" y="76" text-anchor="middle" class="r-sub">{{ sub() }}</text>
    </svg>
  `,
  styleUrl: './charts.scss',
})
export class Ring {
  valor = input.required<number>();
  maximo = input.required<number>();
  texto = input('');
  sub = input('');
  color = input('#1558B1');
  largo = 2 * Math.PI * 48;
  pct = computed(() => Math.min(1, this.valor() / this.maximo()));
}
