import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/vendor/purchase-orders - List vendor's purchase orders
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = request.headers.get('x-user-id') || 'demo-vendor-id';
    const status = searchParams.get('status');
    const projectId = searchParams.get('projectId');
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
      // Return demo data for development
      const demoPOs = [
        {
          id: 'po-1',
          poNumber: 'PO-2024-001',
          poDate: '2024-02-15',
          poType: 'MATERIAL',
          subject: 'Supply of Cement and Steel',
          description: 'Supply of construction materials for Phase 1',
          deliveryDate: '2024-03-15',
          actualDeliveryDate: null,
          subtotal: 800000,
          taxAmount: 144000,
          totalAmount: 944000,
          status: 'APPROVED',
          project: { id: 'proj-1', name: 'Green Valley', code: 'GV-001' },
          items: [
            { description: 'Cement - OPC 53 Grade', quantity: 500, unit: 'Bags', rate: 400, amount: 200000 },
            { description: 'TMT Steel Bars 12mm', quantity: 100, unit: 'MT', rate: 5500, amount: 550000 },
            { description: 'Sand', quantity: 200, unit: 'Brass', rate: 250, amount: 50000 },
          ],
          termsAndConditions: 'Payment within 30 days of delivery',
          paymentTerms: 'Net 30',
          deliveryAddress: 'Green Valley Site, Sector 15, Navi Mumbai',
          createdAt: '2024-02-15',
        },
        {
          id: 'po-2',
          poNumber: 'PO-2024-002',
          poDate: '2024-02-20',
          poType: 'SERVICE',
          subject: 'Plumbing Works - Tower A',
          description: 'Complete plumbing installation for Tower A floors 1-10',
          deliveryDate: '2024-04-30',
          actualDeliveryDate: null,
          subtotal: 450000,
          taxAmount: 81000,
          totalAmount: 531000,
          status: 'IN_PROGRESS',
          project: { id: 'proj-2', name: 'Sunrise Heights', code: 'SH-001' },
          items: [
            { description: 'PVC Pipes & Fittings', quantity: 1, unit: 'Lot', rate: 150000, amount: 150000 },
            { description: 'Sanitary Fixtures', quantity: 50, unit: 'Sets', rate: 4000, amount: 200000 },
            { description: 'Installation Labour', quantity: 1, unit: 'Lot', rate: 100000, amount: 100000 },
          ],
          termsAndConditions: 'Work to be completed as per specifications',
          paymentTerms: '50% advance, 50% on completion',
          deliveryAddress: 'Sunrise Heights Site, Thane West',
          createdAt: '2024-02-20',
        },
        {
          id: 'po-3',
          poNumber: 'PO-2024-003',
          poDate: '2024-01-10',
          poType: 'MATERIAL',
          subject: 'Bricks Supply',
          description: 'Fly ash bricks for construction',
          deliveryDate: '2024-01-25',
          actualDeliveryDate: '2024-01-24',
          subtotal: 320000,
          taxAmount: 57600,
          totalAmount: 377600,
          status: 'COMPLETED',
          project: { id: 'proj-1', name: 'Green Valley', code: 'GV-001' },
          items: [
            { description: 'Fly Ash Bricks', quantity: 80000, unit: 'Pcs', rate: 4, amount: 320000 },
          ],
          termsAndConditions: 'Quality as per IS standards',
          paymentTerms: 'Payment on delivery',
          deliveryAddress: 'Green Valley Site, Sector 15, Navi Mumbai',
          createdAt: '2024-01-10',
        },
        {
          id: 'po-4',
          poNumber: 'PO-2024-004',
          poDate: '2024-03-01',
          poType: 'WORKS',
          subject: 'Electrical Wiring - Tower B',
          description: 'Complete electrical wiring for Tower B',
          deliveryDate: '2024-05-15',
          actualDeliveryDate: null,
          subtotal: 650000,
          taxAmount: 117000,
          totalAmount: 767000,
          status: 'PENDING',
          project: { id: 'proj-2', name: 'Sunrise Heights', code: 'SH-001' },
          items: [
            { description: 'Electrical Cables', quantity: 5000, unit: 'Mtr', rate: 80, amount: 400000 },
            { description: 'Switches & Sockets', quantity: 500, unit: 'Pcs', rate: 200, amount: 100000 },
            { description: 'Distribution Boards', quantity: 10, unit: 'Nos', rate: 15000, amount: 150000 },
          ],
          termsAndConditions: 'As per electrical drawings provided',
          paymentTerms: 'Monthly progress payments',
          deliveryAddress: 'Sunrise Heights Site, Thane West',
          createdAt: '2024-03-01',
        },
        {
          id: 'po-5',
          poNumber: 'PO-2024-005',
          poDate: '2024-02-05',
          poType: 'MATERIAL',
          subject: 'Tiles Supply - Flooring',
          description: 'Vitrified tiles for common areas',
          deliveryDate: '2024-02-20',
          actualDeliveryDate: '2024-02-22',
          subtotal: 280000,
          taxAmount: 50400,
          totalAmount: 330400,
          status: 'COMPLETED',
          project: { id: 'proj-3', name: 'Urban Oasis', code: 'UO-001' },
          items: [
            { description: 'Vitrified Tiles 2x2', quantity: 10000, unit: 'SqFt', rate: 28, amount: 280000 },
          ],
          termsAndConditions: 'First quality tiles only',
          paymentTerms: 'Net 15',
          deliveryAddress: 'Urban Oasis Site, Powai',
          createdAt: '2024-02-05',
        },
      ];

      // Apply filters
      let filtered = demoPOs;
      if (status && status !== 'all') {
        filtered = filtered.filter(po => po.status === status);
      }
      if (projectId) {
        filtered = filtered.filter(po => po.project.id === projectId);
      }

      const stats = {
        total: demoPOs.length,
        totalAmount: demoPOs.reduce((sum, po) => sum + po.totalAmount, 0),
        pending: demoPOs.filter(po => ['PENDING', 'APPROVED'].includes(po.status)).length,
        inProgress: demoPOs.filter(po => po.status === 'IN_PROGRESS').length,
        completed: demoPOs.filter(po => po.status === 'COMPLETED').length,
      };

      return NextResponse.json({
        success: true,
        data: {
          purchaseOrders: filtered.slice(skip, skip + limit),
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
    if (projectId) {
      where.projectId = projectId;
    }

    // Get purchase orders
    const purchaseOrders = await db.purchaseOrder.findMany({
      where,
      include: {
        invoices: {
          select: {
            id: true,
            invoiceNumber: true,
            totalAmount: true,
            status: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    // Get projects for POs
    const projectIds = [...new Set(purchaseOrders.map(po => po.projectId).filter(Boolean))];
    const projects = await db.project.findMany({
      where: { id: { in: projectIds } },
      select: { id: true, name: true, code: true }
    });
    const projectMap = Object.fromEntries(projects.map(p => [p.id, p]));

    // Get stats
    const stats = await db.purchaseOrder.aggregate({
      where: { vendorId: vendorProfile.id },
      _count: { id: true },
      _sum: { totalAmount: true },
    });

    const statusCounts = await db.purchaseOrder.groupBy({
      by: ['status'],
      where: { vendorId: vendorProfile.id },
      _count: { id: true },
    });

    return NextResponse.json({
      success: true,
      data: {
        purchaseOrders: purchaseOrders.map(po => ({
          ...po,
          project: po.projectId ? projectMap[po.projectId] : null,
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
          ...Object.fromEntries(statusCounts.map(s => [s.status.toLowerCase(), s._count.id])),
        },
      }
    });
  } catch (error) {
    console.error('Error fetching purchase orders:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch purchase orders' },
      { status: 500 }
    );
  }
}
