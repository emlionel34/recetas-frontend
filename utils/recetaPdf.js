import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { Alert } from './alerta';

// Convierte un texto en HTML seguro (evita que caracteres raros rompan el PDF).
const escapar = (texto) =>
  String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// Arma el HTML con el diseño exclusivo de la receta.
const armarHtml = (receta) => {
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

const imprimirSoloRecetaEnWeb = (html) =>
  new Promise((resolve, reject) => {
    if (typeof document === 'undefined') {
      reject(new Error('No hay contexto de documento en web'));
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');

    document.body.appendChild(iframe);

    const limpiar = () => {
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 500);
    };

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      limpiar();
      reject(new Error('No se pudo inicializar el marco de impresión'));
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    iframe.onload = () => {
      try {
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
        limpiar();
        resolve();
      } catch (err) {
        limpiar();
        reject(err);
      }
    };
  });

// Genera el PDF de la receta y abre el menu para guardarlo o compartirlo.
export const descargarPdf = async (receta) => {
  try {
    const html = armarHtml(receta);

    if (Platform.OS === 'web') {
      await imprimirSoloRecetaEnWeb(html);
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