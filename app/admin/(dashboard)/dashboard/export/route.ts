import { getReport } from '@/actions/admin'
import { csvRow as row } from '@/lib/text'

// CSV of the enquiries received in the selected period, plus a summary.
// GET /admin/dashboard/export?period=week&date=2026-11-22
// Protected twice: the proxy guards /admin, and getReport() requires an admin.

export async function GET(request: Request) {
  const url = new URL(request.url)
  const report = await getReport(url.searchParams.get('period'), url.searchParams.get('date'))

  const lines: string[] = [
    row(['Aram CCTV Solution — Enquiry report']),
    row(['Period', report.label]),
    row(['Enquiries received', report.received.current]),
    row(['Moved to sales', report.movedToSales.current]),
    row(['Orders successful', report.successful.current]),
    row(['Orders cancelled', report.cancelled.current]),
    row(['Not interested', report.notInterested.current]),
    row(['Success rate', report.conversion.current === null ? '' : `${report.conversion.current}%`]),
    '',
    row(['Received', 'Lead number', 'Customer', 'Phone', 'City / Area', 'Service', 'Source', 'Stage', 'Status']),
    ...report.enquiries.map((e) =>
      row([
        e.receivedAt,
        e.leadNumber,
        e.customerName,
        e.phone,
        e.location,
        e.service,
        e.source,
        e.stageLabel,
        e.statusLabel,
      ])
    ),
  ]

  // BOM so Excel opens it as UTF-8; CRLF line endings for Excel too.
  const body = '﻿' + lines.join('\r\n') + '\r\n'
  const filename = `aram-enquiries-${report.period}-${report.anchor}.csv`

  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  })
}
