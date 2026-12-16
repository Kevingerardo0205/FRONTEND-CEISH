/**
 * Validación del PDF de un informe de seguimiento antes de pedir la URL de subida: el del
 * investigador (F06) y el Anexo 19 del evaluador (F12). El backend vuelve a verificarlo
 * (spec-003 RF-15.2: `application/pdf`, entre 1 byte y 10 MB).
 */
export const TAMANO_MAXIMO_INFORME_BYTES = 10 * 1024 * 1024;

export function validarArchivoInforme(archivo: File): string | null {
  const esPdf =
    archivo.type === 'application/pdf' || archivo.name.toLowerCase().endsWith('.pdf');
  if (!esPdf) {
    return 'Solo se aceptan archivos PDF.';
  }
  if (archivo.size > TAMANO_MAXIMO_INFORME_BYTES) {
    const mb = (archivo.size / 1024 / 1024).toFixed(1);
    return `El archivo no debe superar 10 MB. Tamaño actual: ${mb} MB.`;
  }
  return null;
}
