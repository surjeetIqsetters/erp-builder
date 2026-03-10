import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/vendor/invoices - List vendor's invoices
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = request.headers.get('x-user-id') || 'demo-vendor-id';
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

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
      // Return demo data
      const demoInvoices = [
        {
          id: 'inv-1',
          invoiceNumber: 'INV-2024-001',
          gstInvoiceNumber: '27AAAAA0000A1Z5-001',
          invoiceDate: '2024-02-20',
          dueDate: '2024-03-22',
          subtotal: 800000,
          taxAmount: 144000,
          totalAmount: 944000,
          status: 'SUBMITTED',
          paidAmount: 0,
          paymentDate: null,
          paymentReference: null,
          purchaseOrder: {
            id: 'po-1',
            poNumber: 'PO-2024-001',
            subject: 'Supply of Cement and Steel',
            project: { id: 'proj-1', name: 'Green Valley' },
          },
          attachmentUrl: '/invoices/INV-2024-001.pdf',
          notes: 'Invoice for PO-2024-001 - Cement and Steel supply',
          createdAt: '2024-02-20',
        },
        {
          id: 'inv-2',
          invoiceNumber: 'INV-2024-002',
          gstInvoiceNumber: '27AAAAA0000A1Z5-002',
          invoiceDate: '2024-02-25',
          dueDate: '2024-03-27',
          subtotal: 450000,
          taxAmount: 81000,
          totalAmount: 531000,
          status: 'APPROVED',
          paidAmount: 265500,
          paymentDate: null,
          paymentReference: null,
          purchaseOrder: {
            id: 'po-2',
            poNumber: 'PO-2024-002',
            subject: 'Plumbing Works - Tower A',
            project: { id: 'proj-2', name: 'Sunrise Heights' },
          },
          attachmentUrl: '/invoices/INV-2024-002.pdf',
          notes: '50% advance invoice for plumbing works',
          createdAt: '2024-02-25',
        },
        {
          id: 'inv-3',
          invoiceNumber: 'INV-2024-003',
          gstInvoiceNumber: '27AAAAA0000A1Z5-003',
          invoiceDate: '2024-01-28',
          dueDate: '2024-02-28',
          subtotal: 320000,
          taxAmount: 57600,
          totalAmount: 377600,
          status: 'PAID',
          paidAmount: 377600,
          paymentDate: '2024-02-15',
          paymentReference: 'NEFT-123456789',
          purchaseOrder: {
            id: 'po-3',
            poNumber: 'PO-2024-003',
            subject: 'Bricks Supply',
            project: { id: 'proj-1', name: 'Green Valley' },
          },
          attachmentUrl: '/invoices/INV-2024-003.pdf',
          notes: 'Payment received for bricks delivery',
          createdAt: '2024-01-28',
        },
        {
          id: 'inv-4',
          invoiceNumber: 'INV-2024-004',
          gstInvoiceNumber: '27AAAAA0000A1Z5-004',
          invoiceDate: '2024-02-10',
          dueDate: '2024-03-12',
          subtotal: 280000,
          taxAmount: 50400,
          totalAmount: 330400,
          status: 'PAID',
          paidAmount: 330400,
          paymentDate: '2024-03-01',
          paymentReference: 'NEFT-123456790',
          purchaseOrder: {
            id: 'po-5',
            poNumber: 'PO-2024-005',
            subject: 'Tiles Supply - Flooring',
            project: { id: 'proj-3', name: 'Urban Oasis' },
          },
          attachmentUrl: '/invoices/INV-2024-004.pdf',
          notes: 'Payment received for tiles',
          createdAt: '2024-02-10',
        },
        {
          id: 'inv-5',
          invoiceNumber: 'INV-2024-005',
          gstInvoiceNumber: '27AAAAA0000A1Z5-005',
          invoiceDate: '2024-03-05',
          dueDate: '2024-04-05',
          subtotal: 650000,
          taxAmount: 117000,
          totalAmount: 767000,
          status: 'REJECTED',
          paidAmount: 0,
          paymentDate: null,
          paymentReference: null,
          purchaseOrder: {
            id: 'po-4',
            poNumber: 'PO-2024-004',
            subject: 'Electrical Wiring - Tower B',
            project: { id: 'proj-2', name: 'Sunrise Heights' },
          },
          attachmentUrl: '/invoices/INV-2024-005.pdf',
          notes: 'Invoice rejected - work not yet started',
          rejectionReason: 'Work has not commenced as per contract. Please resubmit after 50% completion.',
          createdAt: '2024-03-05',
        },
      ];

      let filtered = demoInvoices;
      if (status && status !== 'all') {
        filtered = filtered.filter(inv => inv.status === status);
      }

      const stats = {
        total: demoInvoices.length,
        totalAmount: demoInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0),
        paidAmount: demoInvoices.filter(inv => inv.status === 'PAID').reduce((sum, inv) => sum + inv.paidAmount, 0),
        pendingAmount: demoInvoices.filter(inv => ['SUBMITTED', 'APPROVED'].includes(inv.status)).reduce((sum, inv) => sum + inv.totalAmount, 0),
        overdue: demoInvoices.filter(inv => inv.status === 'OVERDUE').length,
      };

      return NextResponse.json({
        success: true,
        data: {
          invoices: filtered.slice(skip, skip + limit),
          pagination: {
            page,
            limit,
            total: filtered.length,
            totalPages: Math.ceil(filtered.length / limit),
          },
          stats,
        }
      });
    }

    // Build where clause
    const where: Record<string, unknown> = { vendorId: vendorProfile.id };
    if (status && status !== 'all') {
      where.status = status;
    }

    // Get invoices
    const invoices = await db.vendorInvoice.findMany({
      where,
      include: {
        purchaseOrder: {
          select: {
            id: true,
            poNumber: true,
            subject: true,
            projectId: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    // Get projects
    const projectIds = [...new Set(invoices.filter(inv => inv.purchaseOrder?.projectId).map(inv => inv.purchaseOrder!.projectId))];
    const projects = await db.project.findMany({
      where: { id: { in: projectIds as string[] } },
      select: { id: true, name: true }
    });
    const projectMap = Object.fromEntries(projects.map(p => [p.id, p]));

    // Get stats
    const stats = await db.vendorInvoice.aggregate({
      where: { vendorId: vendorProfile.id },
      _count: { id: true },
      _sum: { totalAmount: true, paidAmount: true },
    });

    return NextResponse.json({
      success: true,
      data: {
        invoices: invoices.map(inv => ({
          ...inv,
          purchaseOrder: inv.purchaseOrder ? {
            ...inv.purchaseOrder,
            project: inv.purchaseOrder.projectId ? projectMap[inv.purchaseOrder.projectId] : null,
          } : null,
        })),
        pagination: {
          page,
          limit,
          total: stats._count.id,
          totalPages: Math.ceil(stats._count.id / limit),
        },
        stats: {
          total: stats._count.id,
          totalAmount: stats._sum.totalAmount || 0,
          paidAmount: stats._sum.paidAmount || 0,
          pendingAmount: (stats._sum.totalAmount || 0) - (stats._sum.paidAmount || 0),
        },
      }
    });
  } catch (error) {
    console.error('Error fetching vendor invoices:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch invoices' },
      { status: 500 }
    );
  }
}

// POST /api/vendor/invoices - Create new invoice
export async function POST(request: NextRequest) {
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

    // Generate invoice number
    const invoiceCount = await db.vendorInvoice.count({
      where: { vendorId: vendorProfile.id }
    });
    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(invoiceCount + 1).padStart(3, '0')}`;

    // Create invoice
    const invoice = await db.vendorInvoice.create({
      data: {
        invoiceNumber,
        vendorId: vendorProfile.id,
        poId: body.poId || null,
        invoiceDate: new Date(body.invoiceDate),
        dueDate: new Date(body.dueDate),
        subtotal: body.subtotal,
        taxAmount: body.taxAmount || 0,
        totalAmount: body.totalAmount,
        status: 'SUBMITTED',
        gstInvoiceNumber: body.gstInvoiceNumber,
        attachmentUrl: body.attachmentUrl,
        notes: body.notes,
      }
    });

    return NextResponse.json({
      success: true,
      data: invoice,
      message: 'Invoice created successfully'
    });
  } catch (error) {
    console.error('Error creating invoice:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create invoice' },
      { status: 500 }
    );
  }
}
