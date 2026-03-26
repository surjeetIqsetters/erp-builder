import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/compliance - Get compliance items
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const status = searchParams.get('status');
    const projectId = searchParams.get('projectId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (status) where.status = status;
    if (projectId) where.projectId = projectId;

    // Return mock compliance data since we don't have a ComplianceItem model
    const complianceItems = [
      {
        id: 'COMP-001',
        type: 'RERA_REGISTRATION',
        title: 'RERA Registration - Prestige Lakeside',
        description: 'Annual RERA registration renewal',
        status: 'COMPLIANT',
        dueDate: '2024-06-30',
        completedDate: '2024-03-15',
        projectId: 'PRJ-001',
        projectName: 'Prestige Lakeside',
        assignedTo: 'Compliance Officer',
        priority: 'HIGH',
      },
      {
        id: 'COMP-002',
        type: 'GST_FILING',
        title: 'GST Quarterly Filing - Q1 2024',
        description: 'GST returns for Q1 2024',
        status: 'DUE_SOON',
        dueDate: '2024-04-15',
        completedDate: null,
        projectId: null,
        projectName: 'All Projects',
        assignedTo: 'Finance Team',
        priority: 'HIGH',
      },
      {
        id: 'COMP-003',
        type: 'ENVIRONMENT Clearance',
        title: 'Environmental Clearance - Brigade Gateway',
        description: 'Stage II environmental clearance',
        status: 'COMPLIANT',
        dueDate: '2024-12-31',
        completedDate: '2024-01-20',
        projectId: 'PRJ-002',
        projectName: 'Brigade Gateway',
        assignedTo: 'Legal Manager',
        priority: 'MEDIUM',
      },
      {
        id: 'COMP-004',
        type: 'FIRE_SAFETY',
        title: 'Fire Safety Certificate - Urban Heights',
        description: 'Annual fire safety inspection',
        status: 'OVERDUE',
        dueDate: '2024-02-28',
        completedDate: null,
        projectId: 'PRJ-003',
        projectName: 'Urban Heights',
        assignedTo: 'Site Engineer',
        priority: 'CRITICAL',
      },
      {
        id: 'COMP-005',
        type: 'BUILDING_PLAN',
        title: 'Building Plan Approval - Phase 2',
        description: 'Phase 2 extension approval',
        status: 'PENDING_APPROVAL',
        dueDate: '2024-05-15',
        completedDate: null,
        projectId: 'PRJ-001',
        projectName: 'Prestige Lakeside',
        assignedTo: 'Legal Executive',
        priority: 'HIGH',
      },
    ];

    // Filter if needed
    let filteredItems = complianceItems;
    if (type) {
      filteredItems = filteredItems.filter(item => item.type === type);
    }
    if (status) {
      filteredItems = filteredItems.filter(item => item.status === status);
    }

    return NextResponse.json({
      success: true,
      data: {
        items: filteredItems,
        pagination: {
          page,
          limit,
          total: filteredItems.length,
          totalPages: 1,
        },
        summary: {
          total: complianceItems.length,
          compliant: complianceItems.filter(i => i.status === 'COMPLIANT').length,
          dueSoon: complianceItems.filter(i => i.status === 'DUE_SOON').length,
          overdue: complianceItems.filter(i => i.status === 'OVERDUE').length,
          pending: complianceItems.filter(i => i.status === 'PENDING_APPROVAL').length,
        },
      },
    });
  } catch (error) {
    console.error('Error fetching compliance items:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch compliance items' },
      { status: 500 }
    );
  }
}

// POST /api/compliance - Create a new compliance item
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const complianceItem = {
      id: `COMP-${Date.now()}`,
      ...body,
      status: 'PENDING_APPROVAL',
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({ success: true, data: complianceItem });
  } catch (error) {
    console.error('Error creating compliance item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create compliance item' },
      { status: 500 }
    );
  }
}
