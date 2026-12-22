// Contrato con un modelo de IA. Nada de aquí depende de un proveedor concreto.

export interface MensajeChat {
  rol: "usuario" | "asistente";
  texto: string;
}

export interface DeclaracionHerramienta {
  nombre: string;
  descripcion: string;
  /** JSON Schema de un objeto con los argumentos. */
  parametros: Record<string, unknown>;
}

export interface LlamadaHerramienta {
  id: string;
  nombre: string;
  argumentos: unknown;
}

export interface ResultadoHerramienta {
  id: string;
  nombre: string;
  resultado: unknown;
  esError: boolean;
}

export interface Turno {
  texto: string;
  llamadas: LlamadaHerramienta[];
}

export interface SolicitudConversacion {
  instruccion: string;
  historial: MensajeChat[];
  pregunta: string;
  herramientas: DeclaracionHerramienta[];
}

/**
 * La conversación guarda el estado opaco del proveedor (por ejemplo, las firmas
 * de razonamiento) que hay que devolver intacto junto con los resultados.
 */
export interface Conversacion {
  /** `tiempoMaximoMs` es lo que queda del plazo total; el proveedor no debe superarlo. */
  enviar(resultados?: ResultadoHerramienta[], tiempoMaximoMs?: number): Promise<Turno>;
}

export interface Proveedor {
  iniciar(solicitud: SolicitudConversacion): Conversacion;
}

export type TipoError = "cuota" | "fallo" | "plazo";

export class ErrorProveedor extends Error {
  readonly tipo: TipoError;
  /** Código HTTP del proveedor, si lo hubo. */
  readonly estado?: number;

  constructor(tipo: TipoError, estado?: number) {
    // Sin el mensaje original: podría incluir detalles de la petición.
    super(`Fallo del proveedor de IA (${tipo})`);
    this.name = "ErrorProveedor";
    this.tipo = tipo;
    this.estado = estado;
  }
}
