// Buscador de recetas.
// Tolera tildes, mayúsculas y errores de tipeo, y sugiere recetas parecidas.

// Palabras de relleno que no ayudan a buscar (por ejemplo "ñoquis CON crema")
const RELLENO = ['con', 'de', 'del', 'la', 'el', 'los', 'las', 'y', 'e', 'al', 'en', 'a', 'un', 'una', 'para'];

// Pasa a minúsculas y quita las tildes para comparar sin que importen (la ñ cuenta como n)
export const normalizar = (texto) =>
  String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

// Separa un texto en palabras ya normalizadas
const separarPalabras = (texto) =>
  normalizar(texto)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

// Cuántos cambios (borrar, agregar o reemplazar letras) hacen falta para pasar de una palabra a otra
const distancia = (a, b) => {
  const fila = Array.from({ length: b.length + 1 }, (_, j) => j);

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

// Qué tan bien una palabra buscada coincide con una palabra de la receta
//   3 = empieza igual (lo que el usuario va escribiendo)
//   2 = es casi igual (hay un error de tipeo)
//   1 = el comienzo de la palabra es casi igual (escribiendo, con un error)
//   0 = no coincide
const puntajePalabra = (buscada, palabra) => {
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

// Palabras que se buscan (sin las de relleno, salvo que no quede ninguna)
const palabrasDeBusqueda = (consulta) => {
  const todas = separarPalabras(consulta);
  const utiles = todas.filter((palabra) => !RELLENO.includes(palabra));

  return utiles.length > 0 ? utiles : todas;
};

// Puntúa una receta: busca cada palabra en el nombre (pesa más) y en los ingredientes
const puntuar = (receta, palabras) => {
  const nombre = separarPalabras(receta.nombre);
  const ingredientes = separarPalabras(receta.ingredientes);

  let coinciden = 0;
  let total = 0;
  let literal = true;

  for (const palabra of palabras) {
    const enNombre = Math.max(0, ...nombre.map((p) => puntajePalabra(palabra, p)));
    const enIngredientes = Math.max(0, ...ingredientes.map((p) => puntajePalabra(palabra, p)));
    const mejor = Math.max(enNombre * 2, enIngredientes);

    if (mejor > 0) {
      coinciden += 1;
      total += mejor;
    }

    if (Math.max(enNombre, enIngredientes) !== 3) {
      literal = false;
    }
  }

  return { coinciden, total, literal };
};

// Busca recetas. Devuelve:
//   exactas:      recetas que coinciden con todas las palabras (ordenadas de mejor a peor)
//   relacionadas: recetas que coinciden con algunas palabras, pero no con todas
//   hayBusqueda:  false si no se escribió nada
//   correccion:   receta sugerida cuando lo escrito tenía un error de tipeo ("¿Quisiste decir...?")
export const buscarRecetas = (recetas, consulta) => {
  const palabras = palabrasDeBusqueda(consulta);

  if (palabras.length === 0) {
    return { exactas: recetas, relacionadas: [], hayBusqueda: false, correccion: null };
  }

  const puntuadas = recetas
    .map((receta) => ({ receta, ...puntuar(receta, palabras) }))
    .filter((item) => item.coinciden > 0)
    .sort((a, b) => b.coinciden - a.coinciden || b.total - a.total);

  const completas = puntuadas.filter((item) => item.coinciden === palabras.length);

  const exactas = completas.map((item) => item.receta);

  const relacionadas = puntuadas
    .filter((item) => item.coinciden < palabras.length)
    .map((item) => item.receta);

  // Si ninguna coincide "tal cual", lo escrito tenía un error: se sugiere la mejor
  const correccion =
    completas.length > 0 && !completas.some((item) => item.literal)
      ? completas[0].receta
      : null;

  return { exactas, relacionadas, hayBusqueda: true, correccion };
};
