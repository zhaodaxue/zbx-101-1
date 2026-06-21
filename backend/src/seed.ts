import { prisma } from './db';
import { hashPassword } from './utils/auth';
import { Role, SkillCategory, ArchiveStatus } from '@prisma/client';

const seed = async (): Promise<void> => {
  console.log('🌱 开始初始化数据...');

  const currentYear = new Date().getFullYear();

  const existingLibrarian = await prisma.user.findUnique({
    where: { username: 'librarian' },
  });

  if (!existingLibrarian) {
    const hashedPassword = await hashPassword('123456');

    const librarian = await prisma.user.create({
      data: {
        username: 'librarian',
        name: '李馆员',
        passwordHash: hashedPassword,
        role: Role.LIBRARIAN,
      },
    });
    console.log('✅ 创建馆员账号:', librarian.username);

    const inheritor1 = await prisma.user.create({
      data: {
        username: 'inheritor1',
        name: '张大师',
        passwordHash: hashedPassword,
        role: Role.INHERITOR,
        skillCategory: SkillCategory.PAPER_CUTTING,
      },
    });
    console.log('✅ 创建传承人账号1:', inheritor1.username);

    const inheritor2 = await prisma.user.create({
      data: {
        username: 'inheritor2',
        name: '王大师',
        passwordHash: hashedPassword,
        role: Role.INHERITOR,
        skillCategory: SkillCategory.POTTERY,
      },
    });
    console.log('✅ 创建传承人账号2:', inheritor2.username);

    const inheritor3 = await prisma.user.create({
      data: {
        username: 'inheritor3',
        name: '陈大师',
        passwordHash: hashedPassword,
        role: Role.INHERITOR,
        skillCategory: SkillCategory.Quyi,
      },
    });
    console.log('✅ 创建传承人账号3:', inheritor3.username);

    const apprentice1 = await prisma.user.create({
      data: {
        username: 'apprentice1',
        name: '小明',
        passwordHash: hashedPassword,
        role: Role.APPRENTICE,
      },
    });
    console.log('✅ 创建徒弟账号1:', apprentice1.username);

    const apprentice2 = await prisma.user.create({
      data: {
        username: 'apprentice2',
        name: '小红',
        passwordHash: hashedPassword,
        role: Role.APPRENTICE,
      },
    });
    console.log('✅ 创建徒弟账号2:', apprentice2.username);

    await prisma.yearlyArchive.upsert({
      where: { year: currentYear },
      create: {
        year: currentYear,
        status: ArchiveStatus.OPEN,
      },
      update: {},
    });
    console.log(`✅ 初始化 ${currentYear} 年度归档记录`);

    console.log('\n📋 测试账号（密码均为 123456）：');
    console.log('   馆员: librarian / 123456');
    console.log('   传承人(剪纸): inheritor1 / 123456');
    console.log('   传承人(陶艺): inheritor2 / 123456');
    console.log('   传承人(曲艺): inheritor3 / 123456');
    console.log('   徒弟1: apprentice1 / 123456');
    console.log('   徒弟2: apprentice2 / 123456');
  } else {
    console.log('ℹ️  数据已存在，跳过初始化');
  }

  console.log('\n🌱 数据初始化完成！');
};

seed()
  .catch((e) => {
    console.error('❌ 数据初始化失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
