import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export type PrintOrientation = 'portrait' | 'landscape';

export async function exportElementToPDF(
  elementId: string,
  filename: string,
  orientation: PrintOrientation = 'portrait'
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error('لم يتم العثور على عنصر التقرير المطلوب طباعته');
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  const imgWidth = pdfWidth - 16;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  let heightLeft = imgHeight;
  let position = 8;

  pdf.addImage(imgData, 'PNG', 8, position, imgWidth, imgHeight);
  heightLeft -= pdfHeight - 16;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight + 8;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 8, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight - 16;
  }

  pdf.save(`${filename}.pdf`);
}

export function triggerPrintWithOrientation(orientation: PrintOrientation = 'portrait'): void {
  const styleId = 'dynamic-print-page-orientation';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@media print { @page { size: A4 ${orientation}; margin: 10mm; } }`;
  window.print();
}
