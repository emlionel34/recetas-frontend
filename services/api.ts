import { API_URL } from '../config';

type MetodoHttp = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface OpcionesPedido {
  metodo?: MetodoHttp | string;
  token?: string | null;
  cuerpo?: unknown;
}

export interface RespuestaPedido<T = any> {
  ok: boolean;
  datos: T;
}

// Petición HTTP al backend y parseo seguro de JSON.
export const pedir = async <T = any>(
  ruta: string,
  { metodo = 'GET', token, cuerpo }: OpcionesPedido = {}
): Promise<RespuestaPedido<T>> => {
  const headers: Record<string, string> = {};

  if (cuerpo !== undefined && cuerpo !== null) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(`${API_URL}${ruta}`, {
    method: metodo,
    headers,
    body: cuerpo !== undefined && cuerpo !== null ? JSON.stringify(cuerpo) : undefined,
  });

  const texto = await respuesta.text();

  try {
    return {
      ok: respuesta.ok,
      datos: texto ? JSON.parse(texto) : ({} as T),
    };
  } catch {
    // Respuesta no JSON del servidor.
    return {
      ok: false,
      datos: {
        error: `Respuesta inesperada del servidor (${respuesta.status})`,
      } as T,
    };
  }
};