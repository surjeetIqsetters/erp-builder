import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/payments/[id]/receipt - Generate payment receipt
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const payment = await db.payment.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            property: {
              include: {
                project: { select: { id: true, name: true } }
              }
            }
          }
        }
      }
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    // Generate receipt number if not exists
    let receiptNumber = payment.receiptNumber;
    if (!receiptNumber) {
      const count = await db.payment.count({
        where: { receiptNumber: { not: null } }
      });
      receiptNumber = `RCP${String(count + 1).padStart(8, '0')}`;
    }

    // Update payment with receipt details
    const updatedPayment = await db.payment.update({
      where: { id },
      data: {
        receiptNumber,
        receiptGeneratedAt: new Date(),
      },
      include: {
        booking: {
          include: {
            property: {
              include: {
                project: { select: { id: true, name: true } }
              }
            }
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: updatedPayment,
      message: 'Receipt generated successfully'
    });
  } catch (error) {
    console.error('Error generating receipt:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate receipt' },
      { status: 500 }
    );
  }
}

// GET /api/payments/[id]/receipt - Get receipt details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    const payment = await db.payment.findUnique({
      where: { id },
      include: {
        booking: {
          include: {
            property: {
              include: {
                project: { select: { id: true, name: true } }
              }
            }
          }
        }
      }
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    if (!payment.receiptNumber) {
      return NextResponse.json(
        { success: false, error: 'Receipt not generated for this payment' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: payment
    });
  } catch (error) {
    console.error('Error fetching receipt:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch receipt' },
      { status: 500 }
    );
  }
}
