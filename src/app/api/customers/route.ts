import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/customers - List customers with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const kycStatus = searchParams.get('kycStatus');
    const projectId = searchParams.get('projectId');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: any = { isActive: true };

    if (kycStatus) {
      where.kycStatus = kycStatus;
    }

    if (projectId) {
      where.projectId = projectId;
    }

    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
        { customerNumber: { contains: search } },
      ];
    }

    const [customers, total] = await Promise.all([
      db.customer.findMany({
        where,
        include: {
          project: {
            select: { id: true, name: true }
          },
          assignedTo: {
            select: { id: true, name: true }
          },
          bookings: {
            select: { id: true, bookingNumber: true, status: true, totalAmount: true }
          },
          _count: {
            select: { bookings: true, supportTickets: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.customer.count({ where })
    ]);

    return NextResponse.json({
      success: true,
      data: customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch customers' },
      { status: 500 }
    );
  }
}

// POST /api/customers - Create new customer
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Generate customer number
    const count = await db.customer.count();
    const customerNumber = `CUS${String(count + 1).padStart(6, '0')}`;

    const customer = await db.customer.create({
      data: {
        customerNumber,
        type: body.type || 'INDIVIDUAL',
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email,
        phone: body.phone,
        alternatePhone: body.alternatePhone,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
        gender: body.gender,
        panNumber: body.panNumber,
        aadhaarNumber: body.aadhaarNumber,
        passportNumber: body.passportNumber,
        nationality: body.nationality || 'Indian',
        occupation: body.occupation,
        companyName: body.companyName,
        designation: body.designation,
        annualIncome: body.annualIncome,
        address: body.address,
        city: body.city,
        state: body.state,
        pincode: body.pincode,
        country: body.country || 'India',
        permanentAddress: body.permanentAddress,
        permanentCity: body.permanentCity,
        permanentState: body.permanentState,
        permanentPincode: body.permanentPincode,
        permanentCountry: body.permanentCountry,
        gstNumber: body.gstNumber,
        cinNumber: body.cinNumber,
        bankAccountNumber: body.bankAccountNumber,
        bankIfsc: body.bankIfsc,
        bankName: body.bankName,
        bankBranch: body.bankBranch,
        projectId: body.projectId,
        assignedToId: body.assignedToId,
        source: body.source,
        notes: body.notes,
        tags: body.tags,
      },
      include: {
        project: true,
        assignedTo: true,
      }
    });

    return NextResponse.json({
      success: true,
      data: customer,
      message: 'Customer created successfully'
    });
  } catch (error) {
    console.error('Error creating customer:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create customer' },
      { status: 500 }
    );
  }
}
