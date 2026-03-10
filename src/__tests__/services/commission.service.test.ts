/**
 * ============================================
 * COMMISSION SERVICE UNIT TESTS
 * ============================================
 */

import { commissionService } from '@/services/commission.service';
import { db } from '@/lib/db';
import { eventBus } from '@/lib/core/events';
import { cache } from '@/lib/core/cache';
import { BusinessRuleError } from '@/lib/core/errors';

// Mock dependencies
jest.mock('@/lib/db');
jest.mock('@/lib/core/events');
jest.mock('@/lib/core/cache');

describe('CommissionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateCommission', () => {
    it('should calculate commission with correct tier distribution', async () => {
      const input = {
        bookingId: 'BOOK-001',
        bookingAmount: 10000000,
        channelPartnerId: 'CP-001',
        salesPersonId: 'SP-001',
        teamLeadId: 'TL-001',
        managerId: 'MGR-001',
        projectId: 'PROJ-001',
        propertyId: 'PROP-001',
      };

      (db.user.findUnique as jest.Mock).mockResolvedValue({
        panNumber: 'ABCDE1234F',
        isResident: true,
      });

      (db.project.findUnique as jest.Mock).mockResolvedValue({
        commissionPercentage: 2.0,
      });

      const result = await commissionService.calculateCommission(input);

      expect(result.grossCommission).toBeGreaterThan(0);
      expect(result.tiers).toHaveLength(4);
      expect(result.totalTDS).toBeGreaterThan(0);
    });

    it('should apply higher TDS for non-residents', async () => {
      const input = {
        bookingId: 'BOOK-001',
        bookingAmount: 10000000,
        channelPartnerId: 'CP-001',
        projectId: 'PROJ-001',
        propertyId: 'PROP-001',
      };

      (db.user.findUnique as jest.Mock).mockResolvedValue({
        panNumber: 'ABCDE1234F',
        isResident: false,
      });

      (db.project.findUnique as jest.Mock).mockResolvedValue({
        commissionPercentage: 2.0,
      });

      const result = await commissionService.calculateCommission(input);

      // Non-resident TDS is 20%
      expect(result.tiers[0].tds).toBe(result.tiers[0].amount * 0.2);
    });
  });

  describe('approveCommission', () => {
    it('should approve pending commission', async () => {
      const mockCommission = {
        id: 'COMM-001',
        status: 'PENDING',
        amount: 200000,
      };

      (db.commission.findUnique as jest.Mock).mockResolvedValue(mockCommission);
      (db.commission.update as jest.Mock).mockResolvedValue({
        ...mockCommission,
        status: 'APPROVED',
      });
      (cache.delete as jest.Mock).mockResolvedValue(undefined);
      (eventBus.emit as jest.Mock).mockResolvedValue(undefined);

      const result = await commissionService.approveCommission('COMM-001', 'USER-001');

      expect(result.previousStatus).toBe('PENDING');
    });

    it('should throw error if commission is not pending', async () => {
      const mockCommission = {
        id: 'COMM-001',
        status: 'APPROVED',
      };

      (db.commission.findUnique as jest.Mock).mockResolvedValue(mockCommission);

      await expect(
        commissionService.approveCommission('COMM-001', 'USER-001')
      ).rejects.toThrow(BusinessRuleError);
    });
  });

  describe('processPayout', () => {
    it('should process payout for commission in PROCESSING status', async () => {
      const mockCommission = {
        id: 'COMM-001',
        status: 'PROCESSING',
        amount: 200000,
        userId: 'CP-001',
      };

      (db.commission.findUnique as jest.Mock).mockResolvedValue(mockCommission);
      (db.commission.update as jest.Mock).mockResolvedValue({
        ...mockCommission,
        status: 'PAID',
        transactionRef: 'TXN-001',
      });
      (cache.delete as jest.Mock).mockResolvedValue(undefined);
      (eventBus.emit as jest.Mock).mockResolvedValue(undefined);

      const result = await commissionService.processPayout('COMM-001', 'TXN-001', 'USER-001');

      expect(result.status).toBe('PAID');
    });
  });
});
