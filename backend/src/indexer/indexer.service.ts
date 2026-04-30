import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { Horizon } from 'stellar-sdk';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class IndexerService implements OnModuleInit {
  private readonly logger = new Logger(IndexerService.name);
  private server: Horizon.Server;
  private contractId: string;
  private cursor = 'now';

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    this.server = new Horizon.Server(
      this.config.get('HORIZON_URL', 'https://horizon-testnet.stellar.org'),
    );
    this.contractId = this.config.get('CONTRACT_ID', '');
  }

  async onModuleInit() {
    await this.index();
  }

  @Cron(CronExpression.EVERY_30_SECONDS)
  async index() {
    if (!this.contractId) return;
    try {
      const txs = await this.server
        .transactions()
        .forAccount(this.contractId)
        .cursor(this.cursor)
        .limit(50)
        .order('asc')
        .call();

      for (const tx of txs.records) {
        await this.processTx(tx);
        this.cursor = tx.paging_token;
      }
    } catch (e) {
      this.logger.warn(`Indexer error: ${e.message}`);
    }
  }

  private async processTx(tx: Horizon.ServerApi.TransactionRecord) {
    // Parse Soroban contract invocation events from tx meta
    // and upsert Bond / Holding / Coupon records accordingly.
    // Full XDR parsing omitted — use stellar-sdk's xdr module in production.
    this.logger.debug(`Indexed tx ${tx.hash}`);
  }

  // Called by indexer when a BondIssued event is detected
  async upsertBond(data: {
    bondId: bigint;
    issuer: string;
    faceValue: bigint;
    couponRate: number;
    maturityDate: Date;
    supply: bigint;
    tokenAddress: string;
  }) {
    await this.prisma.bond.upsert({
      where: { bondId: data.bondId },
      create: { ...data, remaining: data.supply },
      update: {},
    });
  }

  async upsertHolding(bondDbId: number, holder: string, amount: bigint) {
    await this.prisma.holding.upsert({
      where: { bondId_holder: { bondId: bondDbId, holder } },
      create: { bondId: bondDbId, holder, amount },
      update: { amount },
    });
  }

  async recordCoupon(bondDbId: number, txHash: string) {
    await this.prisma.coupon.create({ data: { bondId: bondDbId, txHash } });
  }
}
