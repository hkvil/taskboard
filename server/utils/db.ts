import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

let prisma: PrismaClient;

export const useDb = () => {
  if (!prisma) {
    const adapter = new PrismaBetterSqlite3({
      url: 'file:todos.db'
    });
    prisma = new PrismaClient({ adapter });
  }
  return prisma;
};
