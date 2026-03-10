/**
 * API Route: KYC Management
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const where: Record<string, unknown> = {};
    if (status) where.kycStatus = status;
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [customers, total] = await Promise.all([
      db.customer.findMany({
        where,
        include: {
          documents: { select: { id: true, type: true, status: true } },
          bookings: { select: { id: true }, take: 1 },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.customer.count({ where }),
    ]);

    const kycStatuses = customers.map(c => ({
      customerId: c.id,
      customerName: `${c.firstName} ${c.lastName}`,
      overallStatus: c.kycStatus,
      completionPercentage: c.documents.filter(d => d.status === 'VERIFIED').length * 33,
      mandatoryDocumentsComplete: c.documents.filter(d => d.status === 'VERIFIED').length,
      mandatoryDocumentsTotal: 3,
      lastActivityAt: c.updatedAt,
      hasBooking: c.bookings.length > 0,
    }));

    return NextResponse.json({ success: true, data: kycStatuses, pagination: { page, limit, total } });
  } catch (error) {
    console.error('Error fetching KYC:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch KYC' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, documentType, documentNumber, documentUrl } = body;

    const document = await db.document.create({
      data: {
        id: `DOC${Date.now()}`,
        name: `${documentType}_${customerId}`,
        type: documentType,
        status: 'PENDING',
        documentNumber,
        documentUrl,
        entityType: 'CUSTOMER',
        entityId: customerId,
        uploadedAt: new Date(),
      },
    });

    return NextResponse.json({ success: true, data: document, message: 'Document uploaded' });
  } catch (error) {
    console.error('Error uploading document:', error);
    return NextResponse.json({ success: false, error: 'Failed to upload document' }, { status: 500 });
  }
}
