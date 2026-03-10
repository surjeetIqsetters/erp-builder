/**
 * API Route: Agreement Management
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/agreements - List agreements
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const bookingId = searchParams.get('bookingId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const where: Record<string, unknown> = {};

    if (status) where.status = status;
    if (type) where.type = type;
    if (bookingId) where.bookingId = bookingId;

    const [agreements, total] = await Promise.all([
      db.agreement.findMany({
        where,
        include: {
          booking: {
            include: {
              property: {
                include: {
                  project: { select: { name: true } },
                },
              },
            },
          },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.agreement.count({ where }),
    ]);

    const formattedAgreements = agreements.map(agr => ({
      id: agr.id,
      agreementNumber: agr.agreementNumber,
      bookingId: agr.bookingId,
      type: agr.type,
      status: agr.status,
      customerName: 'Customer', // Would fetch from booking
      projectName: agr.booking?.property?.project?.name || '',
      unitNumber: agr.booking?.property?.unitNumber || '',
      totalAmount: agr.booking?.totalAmount || 0,
      version: agr.version || 1,
      createdAt: agr.createdAt,
      updatedAt: agr.updatedAt,
      signedAt: agr.signedAt,
      pdfUrl: agr.pdfUrl,
      signedPdfUrl: agr.signedPdfUrl,
    }));

    return NextResponse.json({
      success: true,
      data: formattedAgreements,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching agreements:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch agreements' },
      { status: 500 }
    );
  }
}

// POST /api/agreements - Create agreement
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { bookingId, type, templateId } = body;

    // Get booking details
    const booking = await db.booking.findUnique({
      where: { id: bookingId },
      include: {
        property: {
          include: {
            project: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, error: 'Booking not found' },
        { status: 404 }
      );
    }

    // Generate agreement number
    const count = await db.agreement.count({ where: { type } });
    const prefix = type === 'BOOKING_AGREEMENT' ? 'BA' :
                   type === 'SALE_DEED' ? 'SD' :
                   type === 'ALLOTMENT_LETTER' ? 'AL' : 'PL';

    const agreementNumber = `${prefix}-${new Date().getFullYear()}-${String(count + 1).padStart(6, '0')}`;

    // Create agreement
    const agreement = await db.agreement.create({
      data: {
        id: `AGR${Date.now()}`,
        agreementNumber,
        bookingId,
        type,
        status: 'DRAFT',
        templateId: templateId || null,
        content: '', // Would be generated from template
        variables: {},
        version: 1,
      },
    });

    return NextResponse.json({
      success: true,
      data: agreement,
      message: 'Agreement created successfully',
    });
  } catch (error) {
    console.error('Error creating agreement:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create agreement' },
      { status: 500 }
    );
  }
}
