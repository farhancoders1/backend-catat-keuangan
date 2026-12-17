// Dijalankan sebelum tiap file tes: arahkan Prisma ke database tes.
process.env.NODE_ENV = "test";
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
