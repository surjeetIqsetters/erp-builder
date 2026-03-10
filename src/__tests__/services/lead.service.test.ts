/**
 * ============================================
 * LEAD SERVICE UNIT TESTS
 * ============================================
 * 
 * Tests for LeadService business logic
 */

import { leadService } from '@/services/lead.service';
import { leadRepository } from '@/repositories/lead.repository';
import { eventBus } from '@/lib/core/events';
import { cache } from '@/lib/core/cache';
import { 
  NotFoundError, 
  BusinessRuleError,
  DuplicateEntryError 
} from '@/lib/core/errors';
import { createMockLead } from '@/__tests__/utils/test-utils';

// Mock dependencies
jest.mock('@/repositories/lead.repository');
jest.mock('@/lib/core/events');
jest.mock('@/lib/core/cache');

describe('LeadService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ============================================
  // CREATE LEAD TESTS
  // ============================================

  describe('createLead', () => {
    it('should create a new lead successfully', async () => {
      const input = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+919876543210',
        source: 'WEBSITE',
        projectId: 'PROJ-001',
      };

      const mockLead = createMockLead(input);

      (leadRepository.findByPhone as jest.Mock).mockResolvedValue(null);
      (leadRepository.findByEmail as jest.Mock).mockResolvedValue(null);
      (leadRepository.create as jest.Mock).mockResolvedValue(mockLead);
      (leadRepository.addActivity as jest.Mock).mockResolvedValue(undefined);
      (eventBus.emit as jest.Mock).mockResolvedValue(undefined);

      const result = await leadService.createLead(input, 'USER-001');

      expect(leadRepository.create).toHaveBeenCalled();
      expect(eventBus.emit).toHaveBeenCalledWith('lead.created', expect.any(Object));
      expect(result.name).toBe(input.name);
    });

    it('should throw DuplicateEntryError if phone already exists', async () => {
      const input = {
        name: 'John Doe',
        phone: '+919876543210',
        source: 'WEBSITE',
      };

      (leadRepository.findByPhone as jest.Mock).mockResolvedValue(createMockLead());

      await expect(leadService.createLead(input)).rejects.toThrow(DuplicateEntryError);
    });

    it('should throw DuplicateEntryError if email already exists', async () => {
      const input = {
        name: 'John Doe',
        email: 'existing@example.com',
        phone: '+919876543210',
        source: 'WEBSITE',
      };

      (leadRepository.findByPhone as jest.Mock).mockResolvedValue(null);
      (leadRepository.findByEmail as jest.Mock).mockResolvedValue(createMockLead());

      await expect(leadService.createLead(input)).rejects.toThrow(DuplicateEntryError);
    });
  });

  // ============================================
  // GET LEAD TESTS
  // ============================================

  describe('getLeadById', () => {
    it('should return lead from cache if available', async () => {
      const mockLead = createMockLead();
      (cache.get as jest.Mock).mockResolvedValue(mockLead);

      const result = await leadService.getLeadById('LEAD-001');

      expect(result).toEqual(mockLead);
      expect(leadRepository.findById).not.toHaveBeenCalled();
    });

    it('should throw NotFoundError if lead does not exist', async () => {
      (cache.get as jest.Mock).mockResolvedValue(null);
      (leadRepository.findById as jest.Mock).mockResolvedValue(null);

      await expect(leadService.getLeadById('LEAD-999')).rejects.toThrow(NotFoundError);
    });
  });

  // ============================================
  // STATUS TRANSITION TESTS
  // ============================================

  describe('updateStatus', () => {
    it('should allow valid status transition NEW -> CONTACTED', async () => {
      const existingLead = createMockLead({ status: 'NEW' });
      const updatedLead = { ...existingLead, status: 'CONTACTED' };

      (leadRepository.findById as jest.Mock).mockResolvedValue(existingLead);
      (leadRepository.updateStatus as jest.Mock).mockResolvedValue(updatedLead);
      (leadRepository.addActivity as jest.Mock).mockResolvedValue(undefined);
      (cache.delete as jest.Mock).mockResolvedValue(undefined);
      (eventBus.emit as jest.Mock).mockResolvedValue(undefined);

      const result = await leadService.updateStatus('LEAD-001', 'CONTACTED');

      expect(result.status).toBe('CONTACTED');
    });

    it('should reject invalid status transition NEW -> BOOKED', async () => {
      const existingLead = createMockLead({ status: 'NEW' });

      (leadRepository.findById as jest.Mock).mockResolvedValue(existingLead);

      await expect(
        leadService.updateStatus('LEAD-001', 'BOOKED')
      ).rejects.toThrow(BusinessRuleError);
    });
  });

  // ============================================
  // ASSIGNMENT TESTS
  // ============================================

  describe('assignLead', () => {
    it('should assign lead to user', async () => {
      const mockLead = createMockLead();
      const updatedLead = { ...mockLead, assignedToId: 'USER-002' };

      (leadRepository.assign as jest.Mock).mockResolvedValue(updatedLead);
      (leadRepository.addActivity as jest.Mock).mockResolvedValue(undefined);
      (cache.delete as jest.Mock).mockResolvedValue(undefined);
      (eventBus.emit as jest.Mock).mockResolvedValue(undefined);

      await leadService.assignLead('LEAD-001', 'USER-002', 'USER-001');

      expect(eventBus.emit).toHaveBeenCalledWith('lead.assigned', expect.any(Object));
    });
  });

  // ============================================
  // BULK OPERATIONS TESTS
  // ============================================

  describe('bulkAssign', () => {
    it('should bulk assign leads', async () => {
      const leadIds = ['LEAD-001', 'LEAD-002', 'LEAD-003'];

      (leadRepository.bulkAssign as jest.Mock).mockResolvedValue(3);
      (cache.delete as jest.Mock).mockResolvedValue(undefined);

      const result = await leadService.bulkAssign(leadIds, 'USER-002');

      expect(result).toBe(3);
      expect(cache.delete).toHaveBeenCalledTimes(3);
    });
  });
});
