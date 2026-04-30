import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { BondsService } from './bonds.service';

@Controller('bonds')
export class BondsController {
  constructor(private readonly bonds: BondsService) {}

  @Get()
  findAll() {
    return this.bonds.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.bonds.findOne(id);
  }

  @Get(':id/holdings')
  holdings(@Param('id', ParseIntPipe) id: number) {
    return this.bonds.holdings(id);
  }

  @Get(':id/coupons')
  coupons(@Param('id', ParseIntPipe) id: number) {
    return this.bonds.coupons(id);
  }

  @Get('portfolio/:address')
  portfolio(@Param('address') address: string) {
    return this.bonds.portfolio(address);
  }
}
