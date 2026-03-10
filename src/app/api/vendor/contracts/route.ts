import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/vendor/contracts - List vendor's contracts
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
      const demoContracts = [
        {
          id: 'contract-1',
          contractNumber: 'CON-2024-001',
          contractType: 'SUPPLY',
          title: 'Material Supply Agreement - Green Valley',
          description: 'Annual contract for supply of construction materials',
          scopeOfWork: 'Supply of cement, steel, bricks, sand and other construction materials as per project requirements',
          startDate: '2024-01-01',
          endDate: '2024-12-31',
          contractValue: 15000000,
          currency: 'INR',
          status: 'ACTIVE',
          termsAndConditions: 'Standard supply terms with quality guarantees',
          paymentTerms: 'Net 45',
          contractDocument: '/contracts/CON-2024-001.pdf',
          autoRenewal: true,
          renewalNoticeDays: 60,
          approvedById: 'mgr-1',
          approvedAt: '2023-12-15',
          daysRemaining: 280,
          totalOrdersUnderContract: 5,
          totalValueDelivered: 5500000,
        },
        {
          id: 'contract-2',
          contractNumber: 'CON-2024-002',
          contractType: 'SERVICE',
          title: 'Plumbing Services Agreement',
          description: 'Comprehensive plumbing services for Sunrise Heights project',
          scopeOfWork: 'Complete plumbing installation including piping, fixtures, water supply and drainage systems',
          startDate: '2024-02-01',
          endDate: '2024-08-31',
          contractValue: 2500000,
          currency: 'INR',
          status: 'ACTIVE',
          termsAndConditions: 'Service to be completed as per specifications and timeline',
          paymentTerms: 'Monthly progress billing',
          contractDocument: '/contracts/CON-2024-002.pdf',
          autoRenewal: false,
          renewalNoticeDays: null,
          approvedById: 'mgr-1',
          approvedAt: '2024-01-20',
          daysRemaining: 180,
          totalOrdersUnderContract: 2,
          totalValueDelivered: 450000,
        },
        {
          id: 'contract-3',
          contractNumber: 'CON-2023-015',
          contractType: 'WORKS',
          title: 'Civil Works - Tower A Foundation',
          description: 'Foundation and structural works for Tower A',
          scopeOfWork: 'Complete foundation work including excavation, PCC, RCC, and structural steel work',
          startDate: '2023-06-01',
          endDate: '2023-12-31',
          contractValue: 8500000,
          currency: 'INR',
          status: 'EXPIRED',
          termsAndConditions: 'Work to be completed as per structural drawings',
          paymentTerms: 'Milestone based payments',
          contractDocument: '/contracts/CON-2023-015.pdf',
          autoRenewal: false,
          renewalNoticeDays: null,
          approvedById: 'mgr-1',
          approvedAt: '2023-05-15',
          daysRemaining: 0,
          totalOrdersUnderContract: 8,
          totalValueDelivered: 8500000,
        },
        {
          id: 'contract-4',
          contractNumber: 'CON-2024-003',
          contractType: 'WORKS',
          title: 'Electrical Installation - Tower B',
          description: 'Complete electrical installation for Tower B',
          scopeOfWork: 'Electrical wiring, fixtures, distribution boards, and grounding systems',
          startDate: '2024-03-01',
          endDate: '2024-09-30',
          contractValue: 4200000,
          currency: 'INR',
          status: 'ACTIVE',
          termsAndConditions: 'As per electrical specifications and safety standards',
          paymentTerms: 'Progress payments every 15 days',
          contractDocument: '/contracts/CON-2024-003.pdf',
          autoRenewal: false,
          renewalNoticeDays: 30,
          approvedById: 'mgr-1',
          approvedAt: '2024-02-20',
          daysRemaining: 210,
          totalOrdersUnderContract: 1,
          totalValueDelivered: 0,
        },
        {
          id: 'contract-5',
          contractNumber: 'CON-2023-008',
          contractType: 'CONSULTANCY',
          title: 'Quality Assurance Consultancy',
          description: 'Quality inspection and assurance services',
          scopeOfWork: 'Regular quality inspections, material testing, and certification',
          startDate: '2023-04-01',
          endDate: '2024-03-31',
          contractValue: 500000,
          currency: 'INR',
          status: 'EXPIRED',
          termsAndConditions: 'Monthly reporting and certification',
          paymentTerms: 'Monthly retainer',
          contractDocument: '/contracts/CON-2023-008.pdf',
          autoRenewal: true,
          renewalNoticeDays: 45,
          approvedById: 'mgr-1',
          approvedAt: '2023-03-20',
          daysRemaining: -30,
          renewalAlert: 'Contract expired - Renewal pending',
          totalOrdersUnderContract: 12,
          totalValueDelivered: 500000,
        },
      ];

      let filtered = demoContracts;
      if (status && status !== 'all') {
        filtered = filtered.filter(c => c.status === status);
      }

      const stats = {
        total: demoContracts.length,
        active: demoContracts.filter(c => c.status === 'ACTIVE').length,
        totalValue: demoContracts.reduce((sum, c) => sum + c.contractValue, 0),
        activeValue: demoContracts.filter(c => c.status === 'ACTIVE').reduce((sum, c) => sum + c.contractValue, 0),
        expiringSoon: demoContracts.filter(c => c.daysRemaining > 0 && c.daysRemaining <= 60).length,
      };

      return NextResponse.json({
        success: true,
        data: {
          contracts: filtered.slice(skip, skip + limit),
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

    // Get contracts
    const contracts = await db.vendorContract.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });

    // Calculate days remaining for each contract
    const today = new Date();
    const contractsEnriched = contracts.map(c => {
      const endDate = new Date(c.endDate);
      const daysRemaining = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return {
        ...c,
        daysRemaining,
        renewalAlert: daysRemaining > 0 && daysRemaining <= 60 && c.autoRenewal 
          ? 'Contract expiring soon - Renewal notice required' 
          : daysRemaining <= 0 && c.status === 'ACTIVE'
            ? 'Contract expired - Action required'
            : null,
      };
    });

    // Get stats
    const stats = await db.vendorContract.aggregate({
      where: { vendorId: vendorProfile.id },
      _count: { id: true },
      _sum: { contractValue: true },
    });

    const activeContracts = await db.vendorContract.count({
      where: { vendorId: vendorProfile.id, status: 'ACTIVE' }
    });

    const activeValue = await db.vendorContract.aggregate({
      where: { vendorId: vendorProfile.id, status: 'ACTIVE' },
      _sum: { contractValue: true },
    });

    return NextResponse.json({
      success: true,
      data: {
        contracts: contractsEnriched,
        pagination: {
          page,
          limit,
          total: stats._count.id,
          totalPages: Math.ceil(stats._count.id / limit),
        },
        stats: {
          total: stats._count.id,
          active: activeContracts,
          totalValue: stats._sum.contractValue || 0,
          activeValue: activeValue._sum.contractValue || 0,
        },
      }
    });
  } catch (error) {
    console.error('Error fetching vendor contracts:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch contracts' },
      { status: 500 }
    );
  }
}
