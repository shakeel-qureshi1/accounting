import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';

@Injectable()
export class ReportExportService {
  async trialBalanceExcel(data: { rows: any[]; totals: { debit: string; credit: string; balanced: boolean } }) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Trial Balance');
    ws.columns = [
      { header: 'Account Code', key: 'code', width: 16 },
      { header: 'Account Name', key: 'name', width: 36 },
      { header: 'Account Type', key: 'type', width: 12 },
      { header: 'Debit', key: 'debit', width: 16 },
      { header: 'Credit', key: 'credit', width: 16 },
    ];
    ws.getRow(1).font = { bold: true };
    data.rows.forEach((r) => ws.addRow({ code: r.accountCode, name: r.accountName, type: r.accountType, debit: r.debit, credit: r.credit }));
    ws.addRow([]);
    ws.addRow({ code: '', name: 'Total', type: '', debit: data.totals.debit, credit: data.totals.credit }).font = { bold: true };
    const buf = await wb.xlsx.writeBuffer();
    return Buffer.from(buf);
  }

  async trialBalancePdf(data: { rows: any[]; totals: { debit: string; credit: string } }, title = 'Trial Balance') {
    const doc = new (PDFDocument as any)({ margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.fontSize(16).text(title, { align: 'center' });
    doc.moveDown();
    const tableTop = doc.y;
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Account Code', 50, tableTop); doc.text('Account Name', 120, tableTop);
    doc.text('Debit', 320, tableTop); doc.text('Credit', 400, tableTop);
    doc.font('Helvetica');
    let y = tableTop + 18;
    data.rows.slice(0, 40).forEach((r) => {
      doc.text(String(r.accountCode).slice(0, 14), 50, y);
      doc.text(String(r.accountName).slice(0, 32), 120, y);
      doc.text(r.debit, 320, y); doc.text(r.credit, 400, y);
      y += 16;
    });
    y += 8;
    doc.font('Helvetica-Bold').text('Total', 120, y); doc.text(data.totals.debit, 320, y); doc.text(data.totals.credit, 400, y);
    doc.end();
    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
    });
  }

  async generalLedgerExcel(data: { rows: any[]; closingBalance: string }, accountLabel = 'General Ledger') {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(accountLabel.slice(0, 31));
    ws.columns = [
      { header: 'Date', key: 'date', width: 12 },
      { header: 'Entry #', key: 'entryNumber', width: 14 },
      { header: 'Description', key: 'description', width: 32 },
      { header: 'Debit', key: 'debit', width: 14 },
      { header: 'Credit', key: 'credit', width: 14 },
      { header: 'Balance', key: 'balance', width: 14 },
    ];
    ws.getRow(1).font = { bold: true };
    data.rows.forEach((r) => ws.addRow(r));
    ws.addRow([]);
    ws.addRow({ date: '', entryNumber: '', description: 'Closing Balance', debit: '', credit: '', balance: data.closingBalance }).font = { bold: true };
    const buf = await wb.xlsx.writeBuffer();
    return Buffer.from(buf);
  }

  async balanceSheetExcel(data: any) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Balance Sheet');
    ws.addRow(['Balance Sheet', `As of ${data.asOfDate}`]).font = { bold: true };
    ws.addRow([]);
    let row = 4;
    ws.getCell(row, 1).value = 'Assets'; ws.getCell(row, 1).font = { bold: true }; row++;
    (data.assets?.items || []).forEach((r: any) => {
      ws.getCell(row, 1).value = r.accountCode; ws.getCell(row, 2).value = r.accountName; ws.getCell(row, 3).value = parseFloat(r.balance); row++;
    });
    ws.getCell(row, 2).value = 'Total Assets'; ws.getCell(row, 3).value = parseFloat(data.assets?.total || 0); ws.getCell(row, 2).font = { bold: true }; row += 2;
    ws.getCell(row, 1).value = 'Liabilities'; ws.getCell(row, 1).font = { bold: true }; row++;
    (data.liabilities?.items || []).forEach((r: any) => {
      ws.getCell(row, 1).value = r.accountCode; ws.getCell(row, 2).value = r.accountName; ws.getCell(row, 3).value = parseFloat(r.balance); row++;
    });
    ws.getCell(row, 2).value = 'Total Liabilities'; ws.getCell(row, 3).value = parseFloat(data.liabilities?.total || 0); ws.getCell(row, 2).font = { bold: true }; row += 2;
    ws.getCell(row, 1).value = 'Equity'; ws.getCell(row, 1).font = { bold: true }; row++;
    (data.equity?.items || []).forEach((r: any) => {
      ws.getCell(row, 1).value = r.accountCode; ws.getCell(row, 2).value = r.accountName; ws.getCell(row, 3).value = parseFloat(r.balance || 0); row++;
    });
    ws.getCell(row, 2).value = 'Total Liabilities & Equity'; ws.getCell(row, 3).value = parseFloat(data.liabilitiesAndEquity || 0); ws.getCell(row, 2).font = { bold: true };
    const buf = await wb.xlsx.writeBuffer();
    return Buffer.from(buf);
  }

  async pnlExcel(data: any) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Profit & Loss');
    ws.addRow(['Profit & Loss', `${data.period?.startDate} to ${data.period?.endDate}`]).font = { bold: true };
    ws.addRow([]);
    let row = 4;
    ws.getCell(row, 1).value = 'Revenue'; ws.getCell(row, 1).font = { bold: true }; row++;
    (data.revenue?.items || []).forEach((r: any) => {
      ws.getCell(row, 1).value = r.accountCode; ws.getCell(row, 2).value = r.accountName; ws.getCell(row, 3).value = parseFloat(r.amount); row++;
    });
    ws.getCell(row, 2).value = 'Total Revenue'; ws.getCell(row, 3).value = parseFloat(data.revenue?.total || 0); ws.getCell(row, 2).font = { bold: true }; row += 2;
    ws.getCell(row, 1).value = 'Cost of Goods Sold'; ws.getCell(row, 1).font = { bold: true }; row++;
    (data.costOfGoodsSold?.items || []).forEach((r: any) => {
      ws.getCell(row, 1).value = r.accountCode; ws.getCell(row, 2).value = r.accountName; ws.getCell(row, 3).value = parseFloat(r.amount); row++;
    });
    ws.getCell(row, 2).value = 'Total COGS'; ws.getCell(row, 3).value = parseFloat(data.costOfGoodsSold?.total || 0); ws.getCell(row, 2).font = { bold: true }; row++;
    ws.getCell(row, 2).value = 'Gross Profit'; ws.getCell(row, 3).value = parseFloat(data.grossProfit || 0); ws.getCell(row, 2).font = { bold: true }; row += 2;
    ws.getCell(row, 1).value = 'Operating Expenses'; ws.getCell(row, 1).font = { bold: true }; row++;
    (data.operatingExpenses?.items || []).forEach((r: any) => {
      ws.getCell(row, 1).value = r.accountCode; ws.getCell(row, 2).value = r.accountName; ws.getCell(row, 3).value = parseFloat(r.amount); row++;
    });
    ws.getCell(row, 2).value = 'Total Expenses'; ws.getCell(row, 3).value = parseFloat(data.operatingExpenses?.total || 0); ws.getCell(row, 2).font = { bold: true }; row++;
    ws.getCell(row, 2).value = 'Net Income'; ws.getCell(row, 3).value = parseFloat(data.netIncome || 0); ws.getCell(row, 2).font = { bold: true };
    const buf = await wb.xlsx.writeBuffer();
    return Buffer.from(buf);
  }

  async dayBookExcel(entries: any[]) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Day Book');
    ws.columns = [
      { header: 'Date', key: 'date', width: 12 },
      { header: 'Entry #', key: 'entryNumber', width: 14 },
      { header: 'Description', key: 'description', width: 28 },
      { header: 'Account', key: 'account', width: 20 },
      { header: 'Debit', key: 'debit', width: 12 },
      { header: 'Credit', key: 'credit', width: 12 },
    ];
    ws.getRow(1).font = { bold: true };
    entries.forEach((entry) => {
      (entry.lines || []).forEach((line: any, i: number) => {
        ws.addRow({
          date: i === 0 ? entry.entryDate : '',
          entryNumber: i === 0 ? entry.entryNumber : '',
          description: i === 0 ? entry.description : '',
          account: `${line.accountCode || ''} ${line.accountName || ''}`.trim(),
          debit: line.debit,
          credit: line.credit,
        });
      });
    });
    const buf = await wb.xlsx.writeBuffer();
    return Buffer.from(buf);
  }
}
