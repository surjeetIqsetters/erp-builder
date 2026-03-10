import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/vendor/profile - Get current vendor profile
export async function GET(request: NextRequest) {
  try {
    // In production, get userId from session/auth
    // For demo, use a header or default to a demo vendor
    const userId = request.headers.get('x-user-id') || 'demo-vendor-id';
    
    // Find vendor profile by userId
    const vendorProfile = await db.vendorProfile.findFirst({
      where: {
        OR: [
          { userId: userId },
          { vendorCode: 'VND-001' } // Demo vendor fallback
        ]
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatar: true,
          }
        },
        category: {
          select: {
            id: true,
            name: true,
            code: true,
          }
        }
      }
    });

    if (!vendorProfile) {
      // Return a demo vendor profile for development
      const demoVendor = {
        id: 'demo-vendor-profile',
        vendorCode: 'VND-001',
        vendorType: 'PRIVATE_LIMITED',
        companyName: 'ABC Constructions Pvt Ltd',
        tradeName: 'ABC Builders',
        gstNumber: '27AAAAA0000A1Z5',
        panNumber: 'AAAAA0000A',
        cinNumber: 'U12345MH2020PTC123456',
        msmeNumber: null,
        msmeType: null,
        contactPerson: 'Rajesh Kumar',
        contactDesignation: 'Managing Director',
        alternatePhone: '+91 98765 43210',
        website: 'https://www.abcbuilders.com',
        addressLine1: '123, Industrial Estate',
        addressLine2: 'Andheri West',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400058',
        country: 'India',
        bankAccountNumber: '12345678901234',
        bankIfsc: 'SBIN0001234',
        bankName: 'State Bank of India',
        bankBranch: 'Andheri West',
        status: 'ACTIVE',
        verificationStatus: 'VERIFIED',
        verifiedAt: new Date('2024-01-15'),
        totalOrders: 25,
        completedOrders: 22,
        pendingOrders: 3,
        cancelledOrders: 0,
        onTimeDeliveryRate: 92.5,
        qualityRating: 4.2,
        overallRating: 4.3,
        totalPurchaseValue: 12500000,
        totalPaidAmount: 10500000,
        outstandingAmount: 2000000,
        creditLimit: 5000000,
        creditDays: 45,
        services: ['Construction', 'Civil Works', 'Plumbing'],
        materials: ['Cement', 'Steel', 'Bricks', 'Sand'],
        gstCompliance: 'COMPLIANT',
        createdAt: new Date('2023-06-15'),
        updatedAt: new Date('2024-03-01'),
        user: {
          id: 'demo-vendor-user',
          name: 'Rajesh Kumar',
          email: 'rajesh@abcbuilders.com',
          phone: '+91 98765 43210',
          avatar: null,
        },
        category: {
          id: 'cat-1',
          name: 'Construction',
          code: 'CONSTRUCTION',
        },
        documents: [
          { id: 'doc-1', name: 'GST Certificate', type: 'GST_CERTIFICATE', status: 'VERIFIED', uploadedAt: '2023-06-15' },
          { id: 'doc-2', name: 'PAN Card', type: 'PAN_CARD', status: 'VERIFIED', uploadedAt: '2023-06-15' },
          { id: 'doc-3', name: 'Company Registration', type: 'COMPANY_REG', status: 'VERIFIED', uploadedAt: '2023-06-15' },
          { id: 'doc-4', name: 'Bank Statement', type: 'BANK_STATEMENT', status: 'PENDING', uploadedAt: '2024-02-20' },
        ]
      };
      
      return NextResponse.json({ success: true, data: demoVendor });
    }

    // Get vendor documents
    const documents = await db.document.findMany({
      where: {
        entityType: 'VendorProfile',
        entityId: vendorProfile.id,
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      success: true,
      data: {
        ...vendorProfile,
        services: vendorProfile.services ? JSON.parse(vendorProfile.services) : [],
        materials: vendorProfile.materials ? JSON.parse(vendorProfile.materials) : [],
        documents: documents.map(d => ({
          id: d.id,
          name: d.name,
          type: d.category,
          status: d.isVerified ? 'VERIFIED' : 'PENDING',
          uploadedAt: d.createdAt,
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching vendor profile:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch vendor profile' },
      { status: 500 }
    );
  }
}

// PUT /api/vendor/profile - Update vendor profile
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const userId = request.headers.get('x-user-id') || 'demo-vendor-id';
    
    // Find vendor profile
    const vendorProfile = await db.vendorProfile.findFirst({
      where: {
        OR: [
          { userId: userId },
          { vendorCode: 'VND-001' }
        ]
      }
    });

    if (!vendorProfile) {
      return NextResponse.json(
        { success: false, error: 'Vendor profile not found' },
        { status: 404 }
      );
    }

    // Update vendor profile
    const updatedProfile = await db.vendorProfile.update({
      where: { id: vendorProfile.id },
      data: {
        companyName: body.companyName,
        tradeName: body.tradeName,
        contactPerson: body.contactPerson,
        contactDesignation: body.contactDesignation,
        alternatePhone: body.alternatePhone,
        website: body.website,
        addressLine1: body.addressLine1,
        addressLine2: body.addressLine2,
        city: body.city,
        state: body.state,
        pincode: body.pincode,
        bankAccountNumber: body.bankAccountNumber,
        bankIfsc: body.bankIfsc,
        bankName: body.bankName,
        bankBranch: body.bankBranch,
        services: body.services ? JSON.stringify(body.services) : undefined,
        materials: body.materials ? JSON.stringify(body.materials) : undefined,
      }
    });

    return NextResponse.json({
      success: true,
      data: updatedProfile,
      message: 'Profile updated successfully'
    });
  } catch (error) {
    console.error('Error updating vendor profile:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update vendor profile' },
      { status: 500 }
    );
  }
}
