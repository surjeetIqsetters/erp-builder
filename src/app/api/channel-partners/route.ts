import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/channel-partners - List channel partners
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: 'insensitive' } },
        { partnerCode: { contains: search } },
        { contactPerson: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [partners, total] = await Promise.all([
      db.channelPartner.findMany({
        where,
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true, isActive: true }
          },
          assignedManager: {
            select: { id: true, name: true }
          },
          leads: {
            select: { id: true, status: true },
            take: 10,
            orderBy: { createdAt: 'desc' }
          },
          bookings: {
            select: { id: true, grandTotal: true, status: true }
          },
          commissions: {
            select: { id: true, totalCommission: true, status: true }
          },
          _count: {
            select: { leads: true, bookings: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.channelPartner.count({ where })
    ]);

    // Calculate performance metrics
    const partnersWithMetrics = partners.map(partner => {
      const totalCommission = partner.commissions.reduce((sum, c) => sum + c.totalCommission, 0);
      const paidCommission = partner.commissions
        .filter(c => c.status === 'PAID')
        .reduce((sum, c) => sum + c.totalCommission, 0);
      
      const convertedLeads = partner.leads.filter(l => l.status === 'BOOKED').length;
      const conversionRate = partner.leads.length > 0 
        ? (convertedLeads / partner.leads.length) * 100 
        : 0;

      return {
        ...partner,
        metrics: {
          totalCommission,
          paidCommission,
          pendingCommission: totalCommission - paidCommission,
          conversionRate,
          convertedLeads,
        }
      };
    });

    return NextResponse.json({
      success: true,
      data: partnersWithMetrics,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching channel partners:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch channel partners' },
      { status: 500 }
    );
  }
}

// POST /api/channel-partners - Register new channel partner
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Generate partner code
    const count = await db.channelPartner.count();
    const partnerCode = `CP${String(count + 1).padStart(4, '0')}`;

    // Create user account first
    const user = await db.user.create({
      data: {
        email: body.email,
        name: body.contactPerson,
        phone: body.phone,
        role: 'CHANNEL_PARTNER_ADMIN',
        isActive: true,
      }
    });

    const partner = await db.channelPartner.create({
      data: {
        userId: user.id,
        partnerCode,
        companyName: body.companyName,
        contactPerson: body.contactPerson,
        email: body.email,
        phone: body.phone,
        alternatePhone: body.alternatePhone,
        address: body.address,
        city: body.city,
        state: body.state,
        pincode: body.pincode,
        gstNumber: body.gstNumber,
        panNumber: body.panNumber,
        bankAccountNumber: body.bankAccountNumber,
        bankIfsc: body.bankIfsc,
        bankName: body.bankName,
        status: 'PENDING',
        assignedManagerId: body.assignedManagerId,
        notes: body.notes,
      },
      include: {
        user: true,
        assignedManager: true,
      }
    });

    return NextResponse.json({
      success: true,
      data: partner,
      message: 'Channel partner registered successfully'
    });
  } catch (error) {
    console.error('Error registering channel partner:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to register channel partner' },
      { status: 500 }
    );
  }
}
