export interface Resultado {
  valido: boolean;
  /** Motivo, solo cuando no es válido. */
  error?: string;
}

export interface ResultadoCedula extends Resultado {
  provincia?: string;
}

export type TipoRuc = 'natural' | 'privada' | 'publica';

export interface ResultadoRuc extends Resultado {
  tipo?: TipoRuc;
  provincia?: string;
  establecimiento?: string;
}

export interface DatosClave {
  fecha: string;
  tipoComprobante: string;
  nombreComprobante: string | null;
  ruc: string;
  ambiente: 'pruebas' | 'produccion' | null;
  establecimiento: string;
  puntoEmision: string;
  secuencial: string;
  numero: string;
  codigoNumerico: string;
  tipoEmision: string;
  digitoVerificador: string;
}

export interface ResultadoClave extends Resultado {
  datos?: DatosClave;
}

export interface OpcionesClave {
  /** Date, o texto dd/mm/aaaa. */
  fecha: Date | string;
  /** '01'..'07', o 'factura', 'notaCredito', 'notaDebito', 'guiaRemision', 'retencion', 'liquidacion'. */
  tipoComprobante: string;
  ruc: string;
  /** 1 o 'pruebas', 2 o 'produccion'. */
  ambiente: 1 | 2 | '1' | '2' | 'pruebas' | 'produccion';
  establecimiento: number | string;
  puntoEmision: number | string;
  secuencial: number | string;
  /** 8 dígitos; si no se da, se genera al azar. */
  codigoNumerico?: number | string;
  /** 1 = emisión normal (por defecto). */
  tipoEmision?: number | string;
}

export interface Iva {
  base: number;
  iva: number;
  total: number;
}

export const PROVINCIAS: Readonly<Record<string, string>>;
export const TIPOS_COMPROBANTE: Readonly<Record<string, string>>;

export function digitoCedula(nueveDigitos: string): number;
export function validarCedula(cedula: string): ResultadoCedula;
export function validarRuc(ruc: string, opciones?: {verificarDigito?: boolean}): ResultadoRuc;
export function digitoClaveAcceso(cuarentaYOcho: string): number;
export function desarmarClaveAcceso(clave: string): DatosClave;
export function validarClaveAcceso(clave: string): ResultadoClave;
export function generarClaveAcceso(opciones: OpcionesClave): string;
export function redondear(n: number): number;
/**
 * IVA con redondeo a 2 decimales.
 * @example calcularIva(100, {tarifa: 15}) // {base: 100, iva: 15, total: 115}
 */
export function calcularIva(
  valor: number | string,
  opciones?: {
    /** Tarifa en porcentaje: 15 para el 15 % (por defecto). Con 0.15 calcula el 0,15 %. */
    tarifa?: number;
    /** true si el valor ya incluye el IVA y hay que separarlo. */
    incluido?: boolean;
  }
): Iva;
export function identificar(valor: string): (ResultadoCedula | ResultadoRuc | ResultadoClave) & {que?: 'cedula' | 'ruc' | 'claveAcceso'};
