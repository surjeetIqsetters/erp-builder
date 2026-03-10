import { NextRequest, NextResponse } from 'next/server';

// GET /api/signatures/[id] - Get single signature request
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Mock data - in production, fetch from database
    const mockSignatures: Record<string, any> = {
      'sig-001': {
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
            viewedAt: '2024-01-20T14:15:00Z',
            notifiedAt: '2024-01-18T10:00:00Z',
            ipAddress: '192.168.1.100',
            geoLocation: { latitude: 28.6139, longitude: 77.2090, city: 'New Delhi', country: 'India' },
            deviceInfo: { browser: 'Chrome 120', os: 'Windows 11', device: 'Desktop' },
          },
          {
            id: 'signer-002',
            name: 'Priya Sharma',
            email: 'priya.sharma@email.com',
            phone: '+91-87654-32109',
            role: 'WITNESS',
            status: 'PENDING',
            signatureMethod: 'OTP_VERIFICATION',
            notifiedAt: '2024-01-18T10:05:00Z',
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
            viewedAt: '2024-01-19T10:45:00Z',
            notifiedAt: '2024-01-18T10:10:00Z',
            ipAddress: '192.168.1.50',
            geoLocation: { latitude: 28.5355, longitude: 77.3910, city: 'Noida', country: 'India' },
            deviceInfo: { browser: 'Firefox 121', os: 'macOS 14', device: 'Desktop' },
          },
        ],
        auditLog: [
          { id: 'log-001', action: 'Request created', performedBy: 'Legal Manager', performedAt: '2024-01-18T09:00:00Z', details: 'Created signature request for 3 signers' },
          { id: 'log-002', action: 'Notification sent', performedBy: 'System', performedAt: '2024-01-18T10:00:00Z', details: 'Email and SMS sent to all signers' },
          { id: 'log-003', action: 'Document viewed', performedBy: 'Amit Verma', performedAt: '2024-01-19T10:45:00Z', ipAddress: '192.168.1.50' },
          { id: 'log-004', action: 'Document signed', performedBy: 'Amit Verma', performedAt: '2024-01-19T11:00:00Z', ipAddress: '192.168.1.50', details: 'Signed using Digital Certificate' },
          { id: 'log-005', action: 'Document viewed', performedBy: 'Rajesh Kumar', performedAt: '2024-01-20T14:15:00Z', ipAddress: '192.168.1.100' },
          { id: 'log-006', action: 'Document signed', performedBy: 'Rajesh Kumar', performedAt: '2024-01-20T14:30:00Z', ipAddress: '192.168.1.100', details: 'Signed using Aadhaar eSign' },
        ],
      },
      'sig-002': {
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
            ipAddress: '203.192.65.42',
            geoLocation: { latitude: 17.3850, longitude: 78.4867, city: 'Hyderabad', country: 'India' },
            deviceInfo: { browser: 'Safari 17', os: 'iOS 17', device: 'iPhone 15' },
          },
        ],
        auditLog: [
          { id: 'log-007', action: 'Request created', performedBy: 'Legal Executive', performedAt: '2024-01-14T08:30:00Z' },
          { id: 'log-008', action: 'Notification sent', performedBy: 'System', performedAt: '2024-01-14T09:00:00Z' },
          { id: 'log-009', action: 'Document signed', performedBy: 'Sunita Reddy', performedAt: '2024-01-15T16:00:00Z', ipAddress: '203.192.65.42' },
          { id: 'log-010', action: 'Request completed', performedBy: 'System', performedAt: '2024-01-15T16:05:00Z' },
        ],
      },
    };

    const signature = mockSignatures[id];

    if (!signature) {
      return NextResponse.json(
        { success: false, error: 'Signature request not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: signature,
    });
  } catch (error) {
    console.error('Error fetching signature request:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch signature request' },
      { status: 500 }
    );
  }
}

// PUT /api/signatures/[id] - Update signature request
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    // In production, update database
    // For now, return success
    return NextResponse.json({
      success: true,
      message: 'Signature request updated successfully',
      data: { id, ...body },
    });
  } catch (error) {
    console.error('Error updating signature request:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update signature request' },
      { status: 500 }
    );
  }
}

// DELETE /api/signatures/[id] - Cancel signature request
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // In production, update status to CANCELLED in database
    return NextResponse.json({
      success: true,
      message: 'Signature request cancelled successfully',
    });
  } catch (error) {
    console.error('Error cancelling signature request:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to cancel signature request' },
      { status: 500 }
    );
  }
}
