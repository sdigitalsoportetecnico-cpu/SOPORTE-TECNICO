import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const tickets = await prisma.ticket.findMany({
    include: { auditLogs: true }
  });
  console.log(JSON.stringify(tickets, null, 2));
}

check().catch(console.error).finally(() => prisma.$disconnect());
