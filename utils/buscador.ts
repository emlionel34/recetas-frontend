// Buscador con tolerancia a tildes y errores; prioriza coincidencias en el título.

export interface Receta {
  id?: number | string;
  nombre?: string;
  ingredientes?: string;
  preparacion?: string;
  imagen?: string;
  aprobada?: boolean;
  id_usuario?: number;
  [key: string]: any;
}

export interface ResultadoBusqueda<T extends Receta = Receta> {
  exactas: T[];
  relacionadas: T[];
  hayBusqueda: boolean;
  correccion: T | null;
}

interface ItemPuntuado<T extends Receta = Receta> {
  receta: T;
  coinciden: number;
  coincidenEnTitulo: number;
  total: number;
  literal: boolean;
}

const RELLENO: string[] = [
  'con', 'de', 'del', 'la', 'el', 'los', 'las',
  'y', 'e', 'al', 'en', 'a', 'un', 'una', 'para',
];

// Normaliza texto para comparar sin tildes ni mayúsculas.
export const normalizar = (texto: string | undefined | null): string =>
  String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const separarPalabras = (texto: string | undefined | null): string[] =>
  normalizar(texto)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

// Distancia de Levenshtein para tolerar tipeos.
const distancia = (a: string, b: string): number => {
  const fila: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);

  for (let i = 1; i <= a.length; i++) {
    let diagonal = fila[0];
    fila[0] = i;

    for (let j = 1; j <= b.length; j++) {
      const arriba = fila[j];
      fila[j] = Math.min(
        fila[j] + 1,
        fila[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      diagonal = arriba;
    }
  }

  return fila[b.length];
};

// Puntaje por palabra: 3 prefijo, 2 error leve, 1 inicio aproximado, 0 sin coincidencia.
const puntajePalabra = (buscada: string, palabra: string): number => {
  if (palabra.startsWith(buscada)) return 3;
  if (buscada.length < 3) return 0;

  const tolerancia = buscada.length <= 5 ? 1 : 2;
  if (distancia(buscada, palabra) <= tolerancia) return 2;

  if (
    palabra.length > buscada.length &&
    distancia(buscada, palabra.slice(0, buscada.length)) <= 1
  ) {
    return 1;
  }

  return 0;
};

const palabrasDeBusqueda = (consulta: string): string[] => {
  const todas = separarPalabras(consulta);
  const utiles = todas.filter((palabra) => !RELLENO.includes(palabra));
  return utiles.length > 0 ? utiles : todas;
};

// Pesa más el título que los ingredientes para evitar falsos positivos como "carne" en boloñesa.
const puntuar = (receta: Receta, palabras: string[]) => {
  const nombre = separarPalabras(receta.nombre);
  const ingredientes = separarPalabras(receta.ingredientes);

  let coinciden = 0;
  let coincidenEnTitulo = 0;
  let total = 0;
  let literal = true;

  for (const palabra of palabras) {
    const enNombre = Math.max(0, ...nombre.map((p) => puntajePalabra(palabra, p)));
    const enIngredientes = Math.max(0, ...ingredientes.map((p) => puntajePalabra(palabra, p)));
    const mejor = Math.max(enNombre * 10, enIngredientes);

    if (mejor > 0) {
      coinciden += 1;
      total += mejor;
    }

    if (enNombre > 0) coincidenEnTitulo += 1;
    if (enNombre !== 3) literal = false;
  }

  return { coinciden, coincidenEnTitulo, total, literal };
};

export const buscarRecetas = <T extends Receta>(
  recetas: T[],
  consulta: string
): ResultadoBusqueda<T> => {
  const palabras = palabrasDeBusqueda(consulta);

  if (palabras.length === 0) {
    return { exactas: recetas, relacionadas: [], hayBusqueda: false, correccion: null };
  }

  const puntuadas: ItemPuntuado<T>[] = recetas
    .map((receta) => ({ receta, ...puntuar(receta, palabras) }))
    .filter((item) => item.coinciden > 0)
    .sort(
      (a, b) =>
        b.coincidenEnTitulo - a.coincidenEnTitulo ||
        b.coinciden - a.coinciden ||
        b.total - a.total
    );

  const completasEnTitulo = puntuadas.filter(
    (item) => item.coincidenEnTitulo === palabras.length
  );

  const exactas = completasEnTitulo.map((item) => item.receta);
  const relacionadas = puntuadas
    .filter((item) => item.coincidenEnTitulo < palabras.length)
    .map((item) => item.receta);

  const correccion =
    completasEnTitulo.length > 0 && !completasEnTitulo.some((item) => item.literal)
      ? completasEnTitulo[0].receta
      : null;

  return { exactas, relacionadas, hayBusqueda: true, correccion };
};