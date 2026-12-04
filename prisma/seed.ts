import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const nickname = process.env.ADMIN_NICKNAME || '管理员';

  const existing = await prisma.user.findUnique({ where: { username } });
  const passwordHash = await bcrypt.hash(password, 10);

  if (existing) {
    await prisma.user.update({
      where: { username },
      data: { passwordHash, role: 'ADMIN', isActive: true, expiresAt: null },
    });
    console.log(`[seed] 已重置管理员 ${username} 的密码与权限`);
  } else {
    await prisma.user.create({
      data: { username, nickname, passwordHash, role: 'ADMIN', isActive: true },
    });
    console.log(`[seed] 已创建管理员 ${username} / ${password}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
