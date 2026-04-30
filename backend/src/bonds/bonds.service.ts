import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BondsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.bond.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: number) {
    const bond = await this.prisma.bond.findUnique({ where: { id } });
    if (!bond) throw new NotFoundException('Bond not found');
    return bond;
  }

  holdings(bondId: number) {
    return this.prisma.holding.findMany({ where: { bondId } });
  }

  coupons(bondId: number) {
    return this.prisma.coupon.findMany({ where: { bondId }, orderBy: { paidAt: 'desc' } });
  }

  portfolio(address: string) {
    return this.prisma.holding.findMany({
      where: { holder: address, amount: { gt: 0 } },
      include: { bond: true },
    });
  }
}
