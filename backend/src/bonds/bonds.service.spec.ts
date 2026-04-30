import { Test } from '@nestjs/testing';
import { BondsService } from './bonds.service';
import { PrismaService } from '../prisma/prisma.service';

const mockPrisma = {
  bond: {
    findMany: jest.fn().mockResolvedValue([]),
    findUnique: jest.fn(),
  },
  holding: { findMany: jest.fn().mockResolvedValue([]) },
  coupon: { findMany: jest.fn().mockResolvedValue([]) },
};

describe('BondsService', () => {
  let service: BondsService;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        BondsService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(BondsService);
  });

  it('findAll returns array', async () => {
    expect(await service.findAll()).toEqual([]);
  });

  it('findOne throws when not found', async () => {
    mockPrisma.bond.findUnique.mockResolvedValueOnce(null);
    await expect(service.findOne(999)).rejects.toThrow('Bond not found');
  });

  it('portfolio returns holdings with bond', async () => {
    mockPrisma.holding.findMany.mockResolvedValueOnce([{ id: 1, holder: 'G...', amount: 5n }]);
    const result = await service.portfolio('G...');
    expect(result).toHaveLength(1);
  });
});
