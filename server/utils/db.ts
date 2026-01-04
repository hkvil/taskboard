import { PrismaClient } from '@prisma/client';

let prisma: PrismaClient;

export const useDb = () => {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
};
