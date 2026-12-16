import { TAMANO_MAXIMO_INFORME_BYTES, validarArchivoInforme } from './archivo-informe.util';

function makeFile(name: string, type: string, size = 1024): File {
  const blob = new Blob([new Uint8Array(size)], { type });
  return new File([blob], name, { type });
}

describe('validarArchivoInforme', () => {
  it('devuelve null para un PDF válido dentro del límite', () => {
    const pdf = makeFile('informe.pdf', 'application/pdf', 1024);
    expect(validarArchivoInforme(pdf)).toBeNull();
  });

  it('devuelve error para un archivo no-PDF (tipo MIME)', () => {
    const docx = makeFile('informe.docx', 'application/vnd.openxmlformats', 1024);
    expect(validarArchivoInforme(docx)).toContain('Solo se aceptan archivos PDF');
  });

  it('acepta archivo con extensión .pdf aunque el tipo MIME sea vacío', () => {
    const pdf = makeFile('informe.pdf', '', 1024);
    expect(validarArchivoInforme(pdf)).toBeNull();
  });

  it('devuelve error cuando el archivo supera 10 MB', () => {
    const grande = makeFile('grande.pdf', 'application/pdf', TAMANO_MAXIMO_INFORME_BYTES + 1);
    const error = validarArchivoInforme(grande);
    expect(error).toContain('10 MB');
  });

  it('acepta un PDF de exactamente 10 MB', () => {
    const limite = makeFile('limite.pdf', 'application/pdf', TAMANO_MAXIMO_INFORME_BYTES);
    expect(validarArchivoInforme(limite)).toBeNull();
  });
});
