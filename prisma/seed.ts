import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing database...');
  await prisma.reservation.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.warehouse.deleteMany();
  await prisma.product.deleteMany();

  console.log('Seeding products...');
  const iphone = await prisma.product.create({
    data: {
      name: 'iPhone 15 Pro',
      description: 'Super retina display, titanium build, and advanced camera system.',
      price: 999.00,
      imageUrl: '/images/iphone.jpg',
    },
  });

  const macbook = await prisma.product.create({
    data: {
      name: 'MacBook Pro 16"',
      description: 'Apple M3 Max chip, 36GB RAM, 1TB SSD, and Liquid Retina XDR screen.',
      price: 2499.00,
      imageUrl: '/images/macbook.jpg',
    },
  });

  const airpods = await prisma.product.create({
    data: {
      name: 'AirPods Pro 2',
      description: 'Active Noise Cancellation, adaptive transparency, and spatial audio.',
      price: 249.00,
      imageUrl: '/images/airpods.jpg',
    },
  });

  const playstation = await prisma.product.create({
    data: {
      name: 'PlayStation 5 Slim',
      description: 'Ultra-high speed SSD, ray tracing, and 4K gaming capabilities.',
      price: 499.00,
      imageUrl: '/images/playstation.jpg',
    },
  });

  const tv = await prisma.product.create({
    data: {
      name: 'Samsung Neo QLED 4K TV',
      description: '85-inch screen, quantum matrix technology, and Dolby Atmos audio.',
      price: 1799.00,
      imageUrl: '/images/samsung-tv.jpg',
    },
  });

  console.log('Seeding warehouses...');
  const svHub = await prisma.warehouse.create({
    data: {
      name: 'Silicon Valley Fulfillment Center',
      location: 'San Jose, CA',
    },
  });

  const ecHub = await prisma.warehouse.create({
    data: {
      name: 'East Coast Hub',
      location: 'Newark, NJ',
    },
  });

  const mwHub = await prisma.warehouse.create({
    data: {
      name: 'Midwest Distribution Hub',
      location: 'Chicago, IL',
    },
  });

  console.log('Seeding inventories...');
  // iPhone: 10 in SV, 5 in EC, 3 in MW
  await prisma.inventory.createMany({
    data: [
      { productId: iphone.id, warehouseId: svHub.id, totalUnits: 10, reservedUnits: 0 },
      { productId: iphone.id, warehouseId: ecHub.id, totalUnits: 5, reservedUnits: 0 },
      { productId: iphone.id, warehouseId: mwHub.id, totalUnits: 3, reservedUnits: 0 },
    ],
  });

  // MacBook: 3 in SV, 2 in EC, 1 in MW
  await prisma.inventory.createMany({
    data: [
      { productId: macbook.id, warehouseId: svHub.id, totalUnits: 3, reservedUnits: 0 },
      { productId: macbook.id, warehouseId: ecHub.id, totalUnits: 2, reservedUnits: 0 },
      { productId: macbook.id, warehouseId: mwHub.id, totalUnits: 1, reservedUnits: 0 },
    ],
  });

  // AirPods: 25 in SV, 15 in EC, 20 in MW
  await prisma.inventory.createMany({
    data: [
      { productId: airpods.id, warehouseId: svHub.id, totalUnits: 25, reservedUnits: 0 },
      { productId: airpods.id, warehouseId: ecHub.id, totalUnits: 15, reservedUnits: 0 },
      { productId: airpods.id, warehouseId: mwHub.id, totalUnits: 20, reservedUnits: 0 },
    ],
  });

  // PlayStation: 8 in SV, 5 in MW (Newark has 0, so we don't insert to test missing rows/availability)
  await prisma.inventory.createMany({
    data: [
      { productId: playstation.id, warehouseId: svHub.id, totalUnits: 8, reservedUnits: 0 },
      { productId: playstation.id, warehouseId: mwHub.id, totalUnits: 5, reservedUnits: 0 },
    ],
  });

  // Samsung TV: 2 in SV, 1 in EC, 2 in MW
  await prisma.inventory.createMany({
    data: [
      { productId: tv.id, warehouseId: svHub.id, totalUnits: 2, reservedUnits: 0 },
      { productId: tv.id, warehouseId: ecHub.id, totalUnits: 1, reservedUnits: 0 },
      { productId: tv.id, warehouseId: mwHub.id, totalUnits: 2, reservedUnits: 0 },
    ],
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
