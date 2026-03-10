import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/v1/vendors/[id] - Get vendor by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const vendor = await db.vendorProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatar: true,
            createdAt: true,
          },
        },
        category: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        purchaseOrders: {
          select: {
            id: true,
            poNumber: true,
            poDate: true,
            totalAmount: true,
            status: true,
          },
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        invoices: {
          select: {
            id: true,
            invoiceNumber: true,
            invoiceDate: true,
            totalAmount: true,
            status: true,
          },
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            purchaseOrders: true,
            invoices: true,
          },
        },
      },
    });
    
    if (!vendor) {
      return NextResponse.json(
        { success: false, error: 'Vendor not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: vendor,
    });
  } catch (error) {
    console.error('Error fetching vendor:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch vendor' },
      { status: 500 }
    );
  }
}

// PUT /api/v1/vendors/[id] - Update vendor
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Check if vendor exists
    const existingVendor = await db.vendorProfile.findUnique({
      where: { id },
      include: { user: true },
    });
    
    if (!existingVendor) {
      return NextResponse.json(
        { success: false, error: 'Vendor not found' },
        { status: 404 }
      );
    }
    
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
      status,
    } = body;
    
    // Update vendor and user in transaction
    const result = await db.$transaction(async (tx) => {
      // Update user if needed
      if (email || phone || name) {
        await tx.user.update({
          where: { id: existingVendor.userId },
          data: {
            ...(email && { email }),
            ...(phone !== undefined && { phone: phone || null }),
            ...(name && { name }),
          },
        });
      }
      
      // Update vendor profile
      const vendor = await tx.vendorProfile.update({
        where: { id },
        data: {
          ...(vendorType && { vendorType }),
          ...(companyName !== undefined && { companyName: companyName || null }),
          ...(tradeName !== undefined && { tradeName: tradeName || null }),
          ...(gstNumber !== undefined && { gstNumber: gstNumber || null }),
          ...(panNumber !== undefined && { panNumber: panNumber || null }),
          ...(cinNumber !== undefined && { cinNumber: cinNumber || null }),
          ...(msmeNumber !== undefined && { msmeNumber: msmeNumber || null }),
          ...(msmeType !== undefined && { msmeType: msmeType || null }),
          ...(categoryId !== undefined && { categoryId: categoryId || null }),
          ...(contactPerson !== undefined && { contactPerson: contactPerson || null }),
          ...(contactDesignation !== undefined && { contactDesignation: contactDesignation || null }),
          ...(addressLine1 !== undefined && { addressLine1: addressLine1 || null }),
          ...(addressLine2 !== undefined && { addressLine2: addressLine2 || null }),
          ...(city !== undefined && { city: city || null }),
          ...(state !== undefined && { state: state || null }),
          ...(pincode !== undefined && { pincode: pincode || null }),
          ...(country && { country }),
          ...(website !== undefined && { website: website || null }),
          ...(bankAccountNumber !== undefined && { bankAccountNumber: bankAccountNumber || null }),
          ...(bankIfsc !== undefined && { bankIfsc: bankIfsc || null }),
          ...(bankName !== undefined && { bankName: bankName || null }),
          ...(bankBranch !== undefined && { bankBranch: bankBranch || null }),
          ...(creditLimit !== undefined && { creditLimit: parseFloat(creditLimit) || 0 }),
          ...(creditDays !== undefined && { creditDays: parseInt(creditDays) || 30 }),
          ...(services !== undefined && { services: services || null }),
          ...(materials !== undefined && { materials: materials || null }),
          ...(status && { status }),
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
      message: 'Vendor updated successfully',
    });
  } catch (error) {
    console.error('Error updating vendor:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update vendor' },
      { status: 500 }
    );
  }
}

// DELETE /api/v1/vendors/[id] - Delete/Blacklist vendor
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Check if vendor exists
    const vendor = await db.vendorProfile.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            purchaseOrders: {
              where: {
                status: { in: ['PENDING_APPROVAL', 'APPROVED', 'ISSUED', 'PARTIALLY_RECEIVED'] }
              }
            },
          },
        },
      },
    });
    
    if (!vendor) {
      return NextResponse.json(
        { success: false, error: 'Vendor not found' },
        { status: 404 }
      );
    }
    
    // Check for active purchase orders
    if (vendor._count.purchaseOrders > 0) {
      return NextResponse.json(
        { success: false, error: 'Cannot delete vendor with active purchase orders. Blacklist instead.' },
        { status: 400 }
      );
    }
    
    // Blacklist the vendor (soft delete)
    const updatedVendor = await db.vendorProfile.update({
      where: { id },
      data: {
        status: 'BLACKLISTED',
      },
    });
    
    return NextResponse.json({
      success: true,
      data: updatedVendor,
      message: 'Vendor blacklisted successfully',
    });
  } catch (error) {
    console.error('Error deleting vendor:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete vendor' },
      { status: 500 }
    );
  }
}
