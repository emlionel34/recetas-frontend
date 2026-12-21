import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { Alert } from './alerta';
import type { Receta } from './buscador';

export type RecetaPdf = Receta & {
  descripcion?: string;
};

// Escapa caracteres HTML para el PDF.
const escapar = (texto: string | undefined | null): string =>
  String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// Arma el HTML de la receta.
const armarHtml = (receta: RecetaPdf): string => {
  const ingredientes = String(receta.ingredientes || '')
    .split('\n')
    .map((linea) => linea.trim())
    .filter((linea) => linea.length > 0)
    .map((linea) => `<li>${escapar(linea)}</li>`)
    .join('');

  const preparacion = escapar(receta.descripcion).replace(/\n/g, '<br/>');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${escapar(receta.nombre || 'Receta')}</title>
        <style>
          @page { margin: 18mm; }
          body {
            font-family: Helvetica, Arial, sans-serif;
            padding: 24px;
            color: #222222;
            background: #ffffff;
          }
          h1 {
            color: #e67e22;
            margin-top: 0;
            margin-bottom: 6px;
            font-size: 26px;
          }
          h2 {
            color: #333333;
            margin-top: 22px;
            margin-bottom: 8px;
            font-size: 18px;
          }
          hr {
            border: none;
            border-top: 2px solid #e67e22;
            margin: 10px 0 18px;
          }
          ul {
            padding-left: 20px;
            margin: 0;
          }
          li {
            margin-bottom: 6px;
            line-height: 1.45;
          }
          p {
            line-height: 1.55;
            margin: 0;
          }
        </style>
      </head>
      <body>
        <h1>${escapar(receta.nombre)}</h1>
        <hr />
        ${ingredientes ? `<h2>Ingredientes</h2><ul>${ingredientes}</ul>` : ''}
        <h2>Preparaci\u00f3n</h2>
        <p>${preparacion}</p>
      </body>
    </html>
  `;
};

const abrirEnPestanaParaImprimir = (html: string): boolean => {
  if (typeof window === 'undefined' || typeof Blob === 'undefined') {
    return false;
  }

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const ventana = window.open(url, '_blank', 'noopener,noreferrer');

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);

  if (!ventana) {
    return false;
  }

  return true;
};

const imprimirSoloRecetaEnWeb = (html: string): Promise<void> =>
  new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('No hay contexto de documento en web'));
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '1px';
    iframe.style.height = '1px';
    iframe.style.opacity = '0.01';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');

    document.body.appendChild(iframe);

    let resuelto = false;
    const limpiar = () => {
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 800);
    };

    const doc = iframe.contentWindow?.document;
    const win = iframe.contentWindow;
    if (!doc || !win) {
      limpiar();
      reject(new Error('No se pudo inicializar el marco de impresión'));
      return;
    }

    const timeout = setTimeout(() => {
      if (!resuelto) {
        resuelto = true;
        limpiar();
        reject(new Error('Tiempo de espera agotado al imprimir en web'));
      }
    }, 2500);

    iframe.onload = () => {
      if (resuelto) return;
      clearTimeout(timeout);
      try {
        win.focus();
        win.print();
        resuelto = true;
        limpiar();
        resolve();
      } catch (err) {
        resuelto = true;
        limpiar();
        reject(err);
      }
    };

    doc.open();
    doc.write(html);
    doc.close();
  });

// Genera el PDF y abre el menú para compartir o guardar.
export const descargarPdf = async (receta: RecetaPdf): Promise<void> => {
  try {
    const html = armarHtml(receta);

    if (Platform.OS === 'web') {
      try {
        await imprimirSoloRecetaEnWeb(html);
      } catch {
        const abrio = abrirEnPestanaParaImprimir(html);
        if (!abrio) {
          Alert.alert(
            'Aviso',
            'Permití las ventanas emergentes en el navegador para ver o guardar la receta.'
          );
        }
      }
      return;
    }

    const { uri } = await Print.printToFileAsync({ html });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
      });
    } else {
      Alert.alert('PDF creado', uri);
    }
  } catch (error) {
    console.log(error);
    Alert.alert('Error', 'No se pudo generar el PDF');
  }
};