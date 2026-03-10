import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/quotations - Get all quotations
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const leadId = searchParams.get('leadId');
    const propertyId = searchParams.get('propertyId');
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: Record<string, unknown> = {};
    if (leadId) where.leadId = leadId;
    if (propertyId) where.propertyId = propertyId;
    if (status) where.status = status;

    const [quotations, total] = await Promise.all([
      db.quotation.findMany({
        where,
        include: {
          lead: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          property: {
            select: {
              id: true,
              unitNumber: true,
              configuration: true,
              area: true,
              project: {
                select: { id: true, name: true },
              },
              tower: {
                select: { id: true, name: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.quotation.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: quotations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching quotations:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch quotations' },
      { status: 500 }
    );
  }
}

// POST /api/quotations - Create a new quotation
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Generate quotation number
    const lastQuotation = await db.quotation.findFirst({
      orderBy: { quotationNumber: 'desc' },
    });
    const quotationNumber = lastQuotation
      ? `QT${String(parseInt(lastQuotation.quotationNumber.replace('QT', '')) + 1).padStart(6, '0')}`
      : 'QT000001';

    // Validate lead and property exist
    const [lead, property] = await Promise.all([
      db.lead.findUnique({ where: { id: body.leadId } }),
      db.property.findUnique({ where: { id: body.propertyId } }),
    ]);

    if (!lead) {
      return NextResponse.json(
        { success: false, error: 'Lead not found' },
        { status: 404 }
      );
    }

    if (!property) {
      return NextResponse.json(
        { success: false, error: 'Property not found' },
        { status: 404 }
      );
    }

    const quotation = await db.quotation.create({
      data: {
        quotationNumber,
        leadId: body.leadId,
        propertyId: body.propertyId,
        createdById: body.createdById,
        baseAmount: body.baseAmount || 0,
        plcAmount: body.plcAmount || 0,
        otherCharges: body.otherCharges || 0,
        otherChargesDesc: body.otherChargesDescription,
        discountAmount: body.discountAmount || 0,
        discountReason: body.discountReason,
        gstPercentage: body.gstPercentage || 5,
        gstAmount: body.gstAmount || 0,
        totalAmount: body.totalAmount || 0,
        paymentPlanType: body.paymentPlanType || 'CLP',
        paymentMilestones: body.paymentMilestones ? JSON.stringify(body.paymentMilestones) : null,
        terms: body.terms ? JSON.stringify(body.terms) : null,
        specialNotes: body.specialNotes,
        validityDate: new Date(body.validityDate),
        status: body.status || 'DRAFT',
        notes: body.notes,
      },
      include: {
        lead: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        property: {
          select: {
            id: true,
            unitNumber: true,
            configuration: true,
            area: true,
            project: {
              select: { id: true, name: true },
            },
            tower: {
              select: { id: true, name: true },
            },
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: quotation,
      message: 'Quotation created successfully',
    });
  } catch (error) {
    console.error('Error creating quotation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create quotation' },
      { status: 500 }
    );
  }
}
