import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

interface ExportColumn {
  header: string;
  key: string;
  width?: number;
}

interface ExportOptions {
  title: string;
  filename: string;
  columns: ExportColumn[];
  data: Record<string, any>[];
  subtitle?: string;
}

export function useExportData() {
  const exportToPDF = ({ title, filename, columns, data, subtitle }: ExportOptions) => {
    const doc = new jsPDF();
    
    // Add title
    doc.setFontSize(18);
    doc.setTextColor(40, 40, 40);
    doc.text(title, 14, 22);
    
    // Add subtitle if provided
    if (subtitle) {
      doc.setFontSize(11);
      doc.setTextColor(100, 100, 100);
      doc.text(subtitle, 14, 30);
    }
    
    // Add date
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, subtitle ? 38 : 30);
    
    // Prepare table data
    const tableHeaders = columns.map(col => col.header);
    const tableRows = data.map(row => 
      columns.map(col => {
        const value = row[col.key];
        if (value === null || value === undefined) return "-";
        if (typeof value === "number") return value.toLocaleString();
        return String(value);
      })
    );
    
    // Add table
    autoTable(doc, {
      head: [tableHeaders],
      body: tableRows,
      startY: subtitle ? 44 : 36,
      styles: {
        fontSize: 9,
        cellPadding: 3,
      },
      headStyles: {
        fillColor: [59, 130, 246],
        textColor: 255,
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250],
      },
      columnStyles: columns.reduce((acc, col, idx) => {
        if (col.width) acc[idx] = { cellWidth: col.width };
        return acc;
      }, {} as Record<number, { cellWidth: number }>),
    });
    
    // Save the PDF
    doc.save(`${filename}.pdf`);
  };

  const exportToExcel = ({ title, filename, columns, data }: ExportOptions) => {
    // Create workbook
    const wb = XLSX.utils.book_new();
    
    // Create worksheet data with headers
    const wsData = [
      columns.map(col => col.header),
      ...data.map(row => 
        columns.map(col => {
          const value = row[col.key];
          if (value === null || value === undefined) return "";
          return value;
        })
      ),
    ];
    
    // Create worksheet
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    
    // Set column widths
    ws["!cols"] = columns.map(col => ({ wch: col.width || 15 }));
    
    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, title.substring(0, 31)); // Excel sheet names max 31 chars
    
    // Save the file
    XLSX.writeFile(wb, `${filename}.xlsx`);
  };

  const exportToCSV = ({ filename, columns, data }: ExportOptions) => {
    const headers = columns.map(col => col.header);
    const rows = data.map(row => 
      columns.map(col => {
        const value = row[col.key];
        if (value === null || value === undefined) return "";
        // Escape quotes and wrap in quotes if contains comma
        const strValue = String(value);
        if (strValue.includes(",") || strValue.includes('"')) {
          return `"${strValue.replace(/"/g, '""')}"`;
        }
        return strValue;
      })
    );

    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return {
    exportToPDF,
    exportToExcel,
    exportToCSV,
  };
}
