import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/signatures - List signature requests
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const documentType = searchParams.get('documentType');
    const customerId = searchParams.get('customerId');
    const bookingId = searchParams.get('bookingId');
    const search = searchParams.get('search');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    // For now, return mock data since we don't have a signatures table
    // In production, this would query the database
    const mockSignatures = [
      {
        id: 'sig-001',
        requestNumber: 'SIG-2024-001',
        documentType: 'AGREEMENT',
        documentName: 'Sale Agreement - Rajesh Kumar',
        documentUrl: '/documents/agreement_rajesh.pdf',
        documentSize: 2048000,
        status: 'IN_PROGRESS',
        createdAt: '2024-01-18T09:00:00Z',
        createdBy: 'Legal Manager',
        expiresAt: '2024-02-18T23:59:59Z',
        priority: 'HIGH',
        relatedBookingId: 'BK-2024-001',
        relatedCustomerId: 'cust-001',
        customerName: 'Rajesh Kumar',
        bookingNumber: 'BK-2024-001',
        notes: 'Urgent agreement for booking confirmation',
        signatureCount: 2,
        totalSigners: 3,
        signers: [
          {
            id: 'signer-001',
            name: 'Rajesh Kumar',
            email: 'rajesh.kumar@email.com',
            phone: '+91-98765-43210',
            role: 'CUSTOMER',
            status: 'SIGNED',
            signatureMethod: 'AADHAAR_ESIGN',
            signedAt: '2024-01-20T14:30:00Z',
          },
          {
            id: 'signer-002',
            name: 'Priya Sharma',
            email: 'priya.sharma@email.com',
            phone: '+91-87654-32109',
            role: 'WITNESS',
            status: 'PENDING',
            signatureMethod: 'OTP_VERIFICATION',
          },
          {
            id: 'signer-003',
            name: 'Amit Verma',
            email: 'amit.verma@company.com',
            phone: '+91-76543-21098',
            role: 'MANAGER',
            status: 'SIGNED',
            signatureMethod: 'DIGITAL_CERTIFICATE',
            signedAt: '2024-01-19T11:00:00Z',
          },
        ],
      },
      {
        id: 'sig-002',
        requestNumber: 'SIG-2024-002',
        documentType: 'KYC',
        documentName: 'KYC Documents - Sunita Reddy',
        documentUrl: '/documents/kyc_sunita.pdf',
        documentSize: 3072000,
        status: 'COMPLETED',
        createdAt: '2024-01-14T08:30:00Z',
        createdBy: 'Legal Executive',
        expiresAt: '2024-02-14T23:59:59Z',
        completedAt: '2024-01-15T16:05:00Z',
        priority: 'MEDIUM',
        relatedCustomerId: 'cust-004',
        customerName: 'Sunita Reddy',
        signatureCount: 1,
        totalSigners: 1,
        signers: [
          {
            id: 'signer-004',
            name: 'Sunita Reddy',
            email: 'sunita.reddy@email.com',
            phone: '+91-65432-10987',
            role: 'CUSTOMER',
            status: 'SIGNED',
            signatureMethod: 'AADHAAR_ESIGN',
            signedAt: '2024-01-15T16:00:00Z',
          },
        ],
      },
      {
        id: 'sig-003',
        requestNumber: 'SIG-2024-003',
        documentType: 'ALLOTMENT_LETTER',
        documentName: 'Allotment Letter - Amit Patel',
        documentUrl: '/documents/allotment_amit.pdf',
        documentSize: 1024000,
        status: 'PENDING',
        createdAt: '2024-01-22T11:00:00Z',
        createdBy: 'Sales Executive',
        expiresAt: '2024-02-22T23:59:59Z',
        priority: 'MEDIUM',
        relatedBookingId: 'BK-2024-003',
        relatedCustomerId: 'cust-003',
        customerName: 'Amit Patel',
        bookingNumber: 'BK-2024-003',
        signatureCount: 0,
        totalSigners: 1,
        signers: [
          {
            id: 'signer-005',
            name: 'Amit Patel',
            email: 'amit.patel@email.com',
            phone: '+91-76543-21098',
            role: 'CUSTOMER',
            status: 'PENDING',
            signatureMethod: 'AADHAAR_ESIGN',
          },
        ],
      },
      {
        id: 'sig-004',
        requestNumber: 'SIG-2024-004',
        documentType: 'RECEIPT',
        documentName: 'Payment Receipt - Priya Sharma',
        documentUrl: '/documents/receipt_priya.pdf',
        documentSize: 512000,
        status: 'EXPIRED',
        createdAt: '2023-12-01T08:00:00Z',
        createdBy: 'Finance Manager',
        expiresAt: '2024-01-01T23:59:59Z',
        priority: 'LOW',
        relatedCustomerId: 'cust-002',
        customerName: 'Priya Sharma',
        signatureCount: 0,
        totalSigners: 1,
        signers: [
          {
            id: 'signer-006',
            name: 'Priya Sharma',
            email: 'priya.sharma@email.com',
            phone: '+91-87654-32109',
            role: 'CUSTOMER',
            status: 'EXPIRED',
            signatureMethod: 'OTP_VERIFICATION',
          },
        ],
      },
      {
        id: 'sig-005',
        requestNumber: 'SIG-2024-005',
        documentType: 'AGREEMENT',
        documentName: 'Sale Agreement - Vikram Singh',
        documentUrl: '/documents/agreement_vikram.pdf',
        documentSize: 2560000,
        status: 'FAILED',
        createdAt: '2024-01-10T08:00:00Z',
        createdBy: 'Legal Manager',
        expiresAt: '2024-02-10T23:59:59Z',
        priority: 'URGENT',
        relatedBookingId: 'BK-2024-005',
        relatedCustomerId: 'cust-005',
        customerName: 'Vikram Singh',
        bookingNumber: 'BK-2024-005',
        notes: 'Customer declined - needs document correction',
        signatureCount: 0,
        totalSigners: 1,
        signers: [
          {
            id: 'signer-007',
            name: 'Vikram Singh',
            email: 'vikram.singh@email.com',
            phone: '+91-98765-12345',
            role: 'CUSTOMER',
            status: 'DECLINED',
            signatureMethod: 'AADHAAR_ESIGN',
            declineReason: 'Incorrect property details in the document',
          },
        ],
      },
    ];

    // Apply filters
    let filteredSignatures = mockSignatures;

    if (status) {
      filteredSignatures = filteredSignatures.filter(s => s.status === status);
    }

    if (documentType) {
      filteredSignatures = filteredSignatures.filter(s => s.documentType === documentType);
    }

    if (customerId) {
      filteredSignatures = filteredSignatures.filter(s => s.relatedCustomerId === customerId);
    }

    if (bookingId) {
      filteredSignatures = filteredSignatures.filter(s => s.relatedBookingId === bookingId);
    }

    if (search) {
      const searchLower = search.toLowerCase();
      filteredSignatures = filteredSignatures.filter(s =>
        s.requestNumber.toLowerCase().includes(searchLower) ||
        s.documentName.toLowerCase().includes(searchLower) ||
        s.customerName?.toLowerCase().includes(searchLower) ||
        s.bookingNumber?.toLowerCase().includes(searchLower)
      );
    }

    // Calculate statistics
    const stats = {
      total: mockSignatures.length,
      pending: mockSignatures.filter(s => s.status === 'PENDING').length,
      inProgress: mockSignatures.filter(s => s.status === 'IN_PROGRESS').length,
      completed: mockSignatures.filter(s => s.status === 'COMPLETED').length,
      expired: mockSignatures.filter(s => s.status === 'EXPIRED').length,
      failed: mockSignatures.filter(s => s.status === 'FAILED').length,
      completedThisMonth: mockSignatures.filter(s =>
        s.status === 'COMPLETED' &&
        s.completedAt &&
        new Date(s.completedAt).getMonth() === new Date().getMonth()
      ).length,
    };

    return NextResponse.json({
      success: true,
      data: filteredSignatures.slice(offset, offset + limit),
      total: filteredSignatures.length,
      stats,
      pagination: {
        limit,
        offset,
        hasMore: offset + limit < filteredSignatures.length,
      },
    });
  } catch (error) {
    console.error('Error fetching signatures:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch signature requests' },
      { status: 500 }
    );
  }
}

// POST /api/signatures - Create signature request
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      documentType,
      documentName,
      documentUrl,
      documentSize,
      priority,
      expiresAt,
      notes,
      relatedBookingId,
      relatedCustomerId,
      signers,
    } = body;

    // Validate required fields
    if (!documentType || !documentName || !signers || signers.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Generate request number
    const requestNumber = `SIG-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

    // Create signature request (mock - in production, save to database)
    const newSignatureRequest = {
      id: `sig-${Date.now()}`,
      requestNumber,
      documentType,
      documentName,
      documentUrl: documentUrl || `/documents/${documentName.toLowerCase().replace(/\s+/g, '_')}.pdf`,
      documentSize: documentSize || 0,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      createdBy: 'Current User', // In production, get from auth context
      expiresAt: expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      priority: priority || 'MEDIUM',
      relatedBookingId,
      relatedCustomerId,
      notes,
      signatureCount: 0,
      totalSigners: signers.length,
      signers: signers.map((signer: { name: string; email: string; phone: string; role?: string; signatureMethod?: string }, index: number) => ({
        id: `signer-${Date.now()}-${index}`,
        name: signer.name,
        email: signer.email,
        phone: signer.phone,
        role: signer.role || 'CUSTOMER',
        status: 'PENDING',
        signatureMethod: signer.signatureMethod || 'AADHAAR_ESIGN',
      })),
    };

    return NextResponse.json({
      success: true,
      data: newSignatureRequest,
      message: 'Signature request created successfully',
    });
  } catch (error) {
    console.error('Error creating signature request:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create signature request' },
      { status: 500 }
    );
  }
}
