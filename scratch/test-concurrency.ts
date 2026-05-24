import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runTest() {
  console.log('=== START CONCURRENCY VERIFICATION TEST ===');
  
  // 1. Fetch a product and a warehouse to target
  const product = await prisma.product.findFirst();
  const warehouse = await prisma.warehouse.findFirst();

  if (!product || !warehouse) {
    console.error('ERROR: Seed the database first with: npm run seed (or prisma db seed)');
    process.exit(1);
  }

  console.log(`Targeting Product: "${product.name}" (${product.id})`);
  console.log(`Targeting Warehouse: "${warehouse.name}" (${warehouse.id})`);

  // 2. Set up inventory to a small amount to trigger threshold (e.g., total = 3, reserved = 0)
  console.log('\nResetting inventory to: Total Units = 3, Reserved Units = 0...');
  const inventory = await prisma.inventory.upsert({
    where: {
      productId_warehouseId: {
        productId: product.id,
        warehouseId: warehouse.id,
      },
    },
    update: {
      totalUnits: 3,
      reservedUnits: 0,
    },
    create: {
      productId: product.id,
      warehouseId: warehouse.id,
      totalUnits: 3,
      reservedUnits: 0,
    },
  });

  // Clear existing pending reservations for this product/warehouse to avoid noise
  await prisma.reservation.deleteMany({
    where: {
      productId: product.id,
      warehouseId: warehouse.id,
      status: 'PENDING',
    },
  });

  console.log(`Initial Available Units: ${inventory.totalUnits - inventory.reservedUnits}`);

  // 3. Define the transactional reservation worker
  // This executes the exact same transaction block as our POST /api/reservations endpoint
  const makeReservationAttempt = async (userId: number, quantity: number) => {
    console.log(`[User ${userId}] Initiating reservation request for ${quantity} units...`);
    
    try {
      const result = await prisma.$transaction(async (tx) => {
        // Fetch inventory row with database lock by executing update
        const updatedInventory = await tx.inventory.update({
          where: {
            productId_warehouseId: {
              productId: product.id,
              warehouseId: warehouse.id,
            },
          },
          data: {
            reservedUnits: {
              increment: quantity,
            },
          },
        });

        // Artificially wait slightly to simulate database transaction overlap
        await delay(100);

        // Availability check
        if (updatedInventory.reservedUnits > updatedInventory.totalUnits) {
          throw new Error('INSUFFICIENT_STOCK');
        }

        // Create the reservation
        const res = await tx.reservation.create({
          data: {
            productId: product.id,
            warehouseId: warehouse.id,
            quantity,
            status: 'PENDING',
            expiresAt: new Date(Date.now() + 10 * 60 * 1000),
          },
        });

        return res;
      });

      console.log(`\x1b[32m[User ${userId}] SUCCESS: Reserved ${quantity} units! Reservation ID: ${result.id}\x1b[0m`);
      return { success: true, userId };
    } catch (err: any) {
      console.log(`\x1b[31m[User ${userId}] FAILED: ${err.message}\x1b[0m`);
      return { success: false, userId, error: err.message };
    }
  };

  // 4. Fire 3 concurrent attempts simultaneously
  // Total units available is 3. Each user wants 2 units.
  // Exactly 1 user MUST succeed, and 2 users MUST fail.
  console.log('\nFiring 3 concurrent checkout reservations (2 units each) simultaneously...');
  const promises = [
    makeReservationAttempt(1, 2),
    makeReservationAttempt(2, 2),
    makeReservationAttempt(3, 2),
  ];

  const results = await Promise.all(promises);

  console.log('\n=== RESULTS SUMMARY ===');
  const successes = results.filter((r) => r.success);
  const failures = results.filter((r) => !r.success);

  console.log(`Successful Reservations: ${successes.length}`);
  console.log(`Failed Reservations: ${failures.length}`);

  // 5. Final Assertions
  const finalInventory = await prisma.inventory.findUnique({
    where: {
      productId_warehouseId: {
        productId: product.id,
        warehouseId: warehouse.id,
      },
    },
  });

  if (!finalInventory) {
    console.error('Error: Could not retrieve final inventory');
    return;
  }

  const finalAvailable = finalInventory.totalUnits - finalInventory.reservedUnits;
  console.log(`Final Database State: Total Units = ${finalInventory.totalUnits}, Reserved = ${finalInventory.reservedUnits}`);
  console.log(`Final Available Units: ${finalAvailable}`);

  let testPassed = true;
  
  if (successes.length !== 1) {
    console.error(`\x1b[31mFAIL: Expected exactly 1 successful reservation, got ${successes.length}\x1b[0m`);
    testPassed = false;
  }
  
  if (failures.length !== 2) {
    console.error(`\x1b[31mFAIL: Expected exactly 2 failures, got ${failures.length}\x1b[0m`);
    testPassed = false;
  }

  if (finalInventory.reservedUnits !== 2) {
    console.error(`\x1b[31mFAIL: Expected final reserved units to be 2, got ${finalInventory.reservedUnits}\x1b[0m`);
    testPassed = false;
  }

  if (testPassed) {
    console.log('\n\x1b[32m✓ CONCURRENCY TEST PASSED SUCCESSFULLY!\x1b[0m');
    console.log('Prisma transaction and row locks correctly prevented double-booking/overselling.');
  } else {
    console.log('\n\x1b[31m✗ CONCURRENCY TEST FAILED.\x1b[0m');
  }

  await prisma.$disconnect();
}

runTest();
