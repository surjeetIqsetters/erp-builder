import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/v1/vendors - List vendors with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;
    
    // Filters
    const status = searchParams.get('status');
    const vendorType = searchParams.get('vendorType');
    const search = searchParams.get('search');
    const categoryId = searchParams.get('categoryId');
    
    // Build where clause
    const where: Record<string, unknown> = {};
    
    if (status) {
      where.status = status;
    }
    
    if (vendorType) {
      where.vendorType = vendorType;
    }
    
    if (categoryId) {
      where.categoryId = categoryId;
    }
    
    if (search) {
      where.OR = [
        { vendorCode: { contains: search } },
        { companyName: { contains: search } },
        { tradeName: { contains: search } },
        { gstNumber: { contains: search } },
        { contactPerson: { contains: search } },
        { user: { email: { contains: search } } },
        { user: { name: { contains: search } } },
      ];
    }
    
    // Get vendors with pagination
    const [vendors, total] = await Promise.all([
      db.vendorProfile.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.vendorProfile.count({ where }),
    ]);
    
    // Calculate stats
    const stats = await db.vendorProfile.aggregate({
      _count: true,
      _sum: {
        totalPurchaseValue: true,
        outstandingAmount: true,
      },
      _avg: {
        overallRating: true,
      },
    });
    
    // Get status counts
    const statusCounts = await db.vendorProfile.groupBy({
      by: ['status'],
      _count: true,
    });
    
    const statusCountMap = statusCounts.reduce((acc, item) => {
      acc[item.status] = item._count;
      return acc;
    }, {} as Record<string, number>);
    
    return NextResponse.json({
      success: true,
      data: {
        vendors,
        stats: {
          total: stats._count,
          totalPurchaseValue: stats._sum.totalPurchaseValue || 0,
          outstandingAmount: stats._sum.outstandingAmount || 0,
          avgRating: stats._avg.overallRating || 0,
        },
        statusCounts: statusCountMap,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    console.error('Error fetching vendors:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch vendors' },
      { status: 500 }
    );
  }
}

// POST /api/v1/vendors - Create a new vendor
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const {
      email,
      phone,
      name,
      vendorType,
      companyName,
      tradeName,
      contactPerson,
      contactDesignation,
      gstNumber,
      panNumber,
      cinNumber,
      msmeNumber,
      msmeType,
      categoryId,
      addressLine1,
      addressLine2,
      city,
      state,
      pincode,
      country,
      website,
      bankAccountNumber,
      bankIfsc,
      bankName,
      bankBranch,
      creditLimit,
      creditDays,
      services,
      materials,
    } = body;
    
    // Validate required fields
    if (!email || !vendorType) {
      return NextResponse.json(
        { success: false, error: 'Email and vendor type are required' },
        { status: 400 }
      );
    }
    
    // Check if user with email already exists
    const existingUser = await db.user.findUnique({
      where: { email },
    });
    
    if (existingUser) {
      // Check if already a vendor
      const existingVendor = await db.vendorProfile.findUnique({
        where: { userId: existingUser.id },
      });
      
      if (existingVendor) {
        return NextResponse.json(
          { success: false, error: 'Vendor with this email already exists' },
          { status: 400 }
        );
      }
    }
    
    // Generate vendor code
    const vendorCount = await db.vendorProfile.count();
    const vendorCode = `VEN${String(vendorCount + 1).padStart(5, '0')}`;
    
    // Create user and vendor profile in transaction
    const result = await db.$transaction(async (tx) => {
      // Create or get user
      let user;
      if (existingUser) {
        user = existingUser;
      } else {
        user = await tx.user.create({
          data: {
            email,
            name: name || contactPerson || companyName || tradeName || email.split('@')[0],
            phone: phone || null,
            passwordHash: '$2a$10$dummy.hash.for.vendor', // Will need to set real password
            isActive: true,
          },
        });
      }
      
      // Create vendor profile
      const vendor = await tx.vendorProfile.create({
        data: {
          userId: user.id,
          vendorCode,
          vendorType,
          companyName: companyName || null,
          tradeName: tradeName || null,
          gstNumber: gstNumber || null,
          panNumber: panNumber || null,
          cinNumber: cinNumber || null,
          msmeNumber: msmeNumber || null,
          msmeType: msmeType || null,
          categoryId: categoryId || null,
          contactPerson: contactPerson || null,
          contactDesignation: contactDesignation || null,
          addressLine1: addressLine1 || null,
          addressLine2: addressLine2 || null,
          city: city || null,
          state: state || null,
          pincode: pincode || null,
          country: country || 'India',
          website: website || null,
          bankAccountNumber: bankAccountNumber || null,
          bankIfsc: bankIfsc || null,
          bankName: bankName || null,
          bankBranch: bankBranch || null,
          creditLimit: parseFloat(creditLimit) || 0,
          creditDays: parseInt(creditDays) || 30,
          services: services || null,
          materials: materials || null,
          status: 'PENDING',
          verificationStatus: 'PENDING',
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          category: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },
      });
      
      return vendor;
    });
    
    return NextResponse.json({
      success: true,
      data: result,
      message: 'Vendor created successfully',
    });
  } catch (error) {
    console.error('Error creating vendor:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create vendor' },
      { status: 500 }
    );
  }
}
