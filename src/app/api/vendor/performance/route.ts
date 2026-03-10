import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/vendor/performance - Get performance metrics
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id') || 'demo-vendor-id';
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'all';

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
      const demoPerformance = {
        summary: {
          overallRating: 4.3,
          qualityRating: 4.2,
          deliveryRating: 4.5,
          communicationRating: 4.0,
          pricingRating: 4.4,
          totalOrders: 25,
          onTimeDeliveries: 23,
          onTimeDeliveryRate: 92,
          averageResponseTime: '2.5 hours',
          totalValue: 12500000,
          disputedAmount: 50000,
        },
        ratings: [
          { rating: 5, count: 12, percentage: 48 },
          { rating: 4, count: 8, percentage: 32 },
          { rating: 3, count: 4, percentage: 16 },
          { rating: 2, count: 1, percentage: 4 },
          { rating: 1, count: 0, percentage: 0 },
        ],
        monthlyTrend: [
          { month: 'Aug 2023', orders: 3, onTimeDelivery: 100, quality: 4.5, rating: 4.6 },
          { month: 'Sep 2023', orders: 4, onTimeDelivery: 100, quality: 4.3, rating: 4.4 },
          { month: 'Oct 2023', orders: 2, onTimeDelivery: 100, quality: 4.2, rating: 4.3 },
          { month: 'Nov 2023', orders: 3, onTimeDelivery: 67, quality: 4.0, rating: 4.1 },
          { month: 'Dec 2023', orders: 5, onTimeDelivery: 80, quality: 4.1, rating: 4.2 },
          { month: 'Jan 2024', orders: 2, onTimeDelivery: 100, quality: 4.4, rating: 4.4 },
          { month: 'Feb 2024', orders: 4, onTimeDelivery: 100, quality: 4.3, rating: 4.3 },
          { month: 'Mar 2024', orders: 2, onTimeDelivery: 100, quality: 4.5, rating: 4.5 },
        ],
        reviews: [
          {
            id: 'rev-1',
            project: 'Green Valley',
            poNumber: 'PO-2024-003',
            reviewDate: '2024-01-28',
            qualityRating: 5,
            deliveryRating: 5,
            communicationRating: 4,
            overallRating: 4.7,
            comments: 'Excellent quality materials delivered on time. Very professional service.',
            reviewer: 'Amit Sharma',
            reviewerRole: 'Site Engineer',
          },
          {
            id: 'rev-2',
            project: 'Sunrise Heights',
            poNumber: 'PO-2024-002',
            reviewDate: '2024-02-28',
            qualityRating: 4,
            deliveryRating: 5,
            communicationRating: 4,
            overallRating: 4.3,
            comments: 'Good plumbing work. Minor adjustments needed but overall satisfied.',
            reviewer: 'Priya Patel',
            reviewerRole: 'Project Manager',
          },
          {
            id: 'rev-3',
            project: 'Urban Oasis',
            poNumber: 'PO-2024-005',
            reviewDate: '2024-02-25',
            qualityRating: 4,
            deliveryRating: 4,
            communicationRating: 5,
            overallRating: 4.3,
            comments: 'Tiles delivered as per specifications. Good communication throughout.',
            reviewer: 'Sanjay Gupta',
            reviewerRole: 'Site Engineer',
          },
          {
            id: 'rev-4',
            project: 'Green Valley',
            poNumber: 'PO-2024-001',
            reviewDate: '2024-03-18',
            qualityRating: 4,
            deliveryRating: 4,
            communicationRating: 3,
            overallRating: 3.7,
            comments: 'Materials good quality but delivery was slightly delayed.',
            reviewer: 'Rahul Verma',
            reviewerRole: 'Construction Manager',
          },
        ],
        categories: [
          { name: 'On-Time Delivery', score: 92, maxScore: 100, trend: 'up', change: '+5%' },
          { name: 'Quality Compliance', score: 88, maxScore: 100, trend: 'up', change: '+3%' },
          { name: 'Documentation', score: 95, maxScore: 100, trend: 'stable', change: '0%' },
          { name: 'Communication', score: 85, maxScore: 100, trend: 'down', change: '-2%' },
          { name: 'Price Competitiveness', score: 78, maxScore: 100, trend: 'up', change: '+4%' },
        ],
        recentIssues: [
          {
            date: '2024-03-15',
            type: 'DELAY',
            description: 'Material delivery delayed by 2 days',
            resolution: 'Resolved - Vendor compensated with express delivery',
            status: 'RESOLVED',
          },
          {
            date: '2024-02-20',
            type: 'QUALITY',
            description: 'Minor quality issue with tile batch',
            resolution: 'Replaced with new batch immediately',
            status: 'RESOLVED',
          },
        ],
      };

      return NextResponse.json({
        success: true,
        data: demoPerformance
      });
    }

    // Get performance reviews
    const performanceReviews = await db.vendorPerformance.findMany({
      where: { vendorId: vendorProfile.id },
      orderBy: { reviewDate: 'desc' },
      take: period === 'all' ? undefined : 12,
    });

    // Calculate summary
    const summary = {
      overallRating: vendorProfile.overallRating,
      qualityRating: vendorProfile.qualityRating,
      deliveryRating: vendorProfile.onTimeDeliveryRate / 20, // Convert percentage to 1-5 scale
      communicationRating: performanceReviews.length > 0 
        ? performanceReviews.reduce((sum, r) => sum + r.communicationRating, 0) / performanceReviews.length 
        : 0,
      pricingRating: performanceReviews.length > 0 
        ? performanceReviews.reduce((sum, r) => sum + r.pricingRating, 0) / performanceReviews.length 
        : 0,
      totalOrders: vendorProfile.totalOrders,
      onTimeDeliveries: Math.round(vendorProfile.totalOrders * (vendorProfile.onTimeDeliveryRate / 100)),
      onTimeDeliveryRate: vendorProfile.onTimeDeliveryRate,
      averageResponseTime: 'N/A',
      totalValue: vendorProfile.totalPurchaseValue,
      disputedAmount: performanceReviews.reduce((sum, r) => sum + r.disputedAmount, 0),
    };

    // Calculate ratings distribution
    const ratings = [5, 4, 3, 2, 1].map(rating => {
      const count = performanceReviews.filter(r => Math.round(r.overallRating) === rating).length;
      return {
        rating,
        count,
        percentage: performanceReviews.length > 0 ? Math.round((count / performanceReviews.length) * 100) : 0,
      };
    });

    // Monthly trend
    const monthlyTrend = performanceReviews.slice(0, 12).reverse().map(r => ({
      month: r.reviewPeriod,
      orders: r.totalOrders,
      onTimeDelivery: r.totalOrders > 0 ? Math.round((r.onTimeDeliveries / r.totalOrders) * 100) : 0,
      quality: r.qualityRating,
      rating: r.overallRating,
    }));

    return NextResponse.json({
      success: true,
      data: {
        summary,
        ratings,
        monthlyTrend,
        reviews: performanceReviews.map(r => ({
          id: r.id,
          project: r.reviewPeriod,
          reviewDate: r.reviewDate,
          qualityRating: r.qualityRating,
          deliveryRating: r.deliveryRating,
          communicationRating: r.communicationRating,
          pricingRating: r.pricingRating,
          overallRating: r.overallRating,
          strengths: r.strengths,
          areasOfImprovement: r.areasOfImprovement,
        })),
        categories: [
          { name: 'On-Time Delivery', score: vendorProfile.onTimeDeliveryRate, maxScore: 100, trend: 'stable' },
          { name: 'Quality Compliance', score: vendorProfile.qualityRating * 20, maxScore: 100, trend: 'stable' },
          { name: 'Documentation', score: 90, maxScore: 100, trend: 'stable' },
          { name: 'Communication', score: summary.communicationRating * 20, maxScore: 100, trend: 'stable' },
          { name: 'Price Competitiveness', score: summary.pricingRating * 20, maxScore: 100, trend: 'stable' },
        ],
      }
    });
  } catch (error) {
    console.error('Error fetching vendor performance:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch performance data' },
      { status: 500 }
    );
  }
}
