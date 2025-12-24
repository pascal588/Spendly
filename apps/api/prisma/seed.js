import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Starting database seed...');

    // Create demo user
    const user = await prisma.user.upsert({
        where: { id: 'user-001' },
        update: {},
        create: {
            id: 'user-001',
            name: 'Gen Z User',
        },
    });

    console.log('✅ Demo user created:', user);

    // Create sample transactions
    const transactions = await prisma.transaction.createMany({
        data: [
            {
                userId: 'user-001',
                amount: 5000000,
                category: 'salary',
                type: 'income',
                description: 'Gaji bulan ini',
            },
            {
                userId: 'user-001',
                amount: 50000,
                category: 'food',
                type: 'expense',
                description: 'Makan siang di cafe',
            },
            {
                userId: 'user-001',
                amount: 25000,
                category: 'transport',
                type: 'expense',
                description: 'Grab ke kantor',
            },
            {
                userId: 'user-001',
                amount: 150000,
                category: 'entertainment',
                type: 'expense',
                description: 'Nonton bioskop',
            },
            {
                userId: 'user-001',
                amount: 200000,
                category: 'shopping',
                type: 'expense',
                description: 'Beli baju',
            },
            {
                userId: 'user-001',
                amount: 100000,
                category: 'bills',
                type: 'expense',
                description: 'Pulsa & paket data',
            },
        ],
        skipDuplicates: true,
    });

    console.log(`✅ ${transactions.count} sample transactions created`);

    // Create sample wishlists
    const wishlist1 = await prisma.wishlist.create({
        data: {
            userId: 'user-001',
            itemName: 'iPhone 15 Pro',
            targetPrice: 18000000,
            savedAmount: 5000000,
        },
    });

    const wishlist2 = await prisma.wishlist.create({
        data: {
            userId: 'user-001',
            itemName: 'MacBook Air M2',
            targetPrice: 15000000,
            savedAmount: 2000000,
        },
    });

    const wishlist3 = await prisma.wishlist.create({
        data: {
            userId: 'user-001',
            itemName: 'Liburan ke Jepang',
            targetPrice: 25000000,
            savedAmount: 0,
        },
    });

    console.log('✅ Sample wishlists created');
    console.log('   -', wishlist1.itemName);
    console.log('   -', wishlist2.itemName);
    console.log('   -', wishlist3.itemName);

    console.log('\n🎉 Database seeding completed!');
    console.log('\n📊 Summary:');
    console.log('   - 1 user');
    console.log('   - 6 transactions');
    console.log('   - 3 wishlists');
}

main()
    .catch((e) => {
        console.error('❌ Error seeding database:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
