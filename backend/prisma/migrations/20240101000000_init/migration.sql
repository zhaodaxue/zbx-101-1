-- CreateEnum
CREATE TYPE "Role" AS ENUM ('INHERITOR', 'APPRENTICE', 'LIBRARIAN');

-- CreateEnum
CREATE TYPE "SkillCategory" AS ENUM ('PAPER_CUTTING', 'POTTERY', 'Quyi');

-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RecordStatus" AS ENUM ('SUBMITTED', 'VERIFIED');

-- CreateEnum
CREATE TYPE "ArchiveStatus" AS ENUM ('OPEN', 'ARCHIVED');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "skillCategory" "SkillCategory",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApprenticeshipPlan" (
    "id" SERIAL NOT NULL,
    "inheritorId" INTEGER NOT NULL,
    "apprenticeName" TEXT NOT NULL,
    "skillCategory" "SkillCategory" NOT NULL,
    "plannedHours" INTEGER NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'PENDING',
    "year" INTEGER NOT NULL,
    "reviewComment" TEXT,
    "reviewedBy" INTEGER,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "yearlyReviewId" INTEGER,

    CONSTRAINT "ApprenticeshipPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Apprenticeship" (
    "id" SERIAL NOT NULL,
    "planId" INTEGER NOT NULL,
    "inheritorId" INTEGER NOT NULL,
    "apprenticeId" INTEGER,
    "apprenticeName" TEXT NOT NULL,
    "skillCategory" "SkillCategory" NOT NULL,
    "plannedHours" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "status" "ArchiveStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "yearlyReviewId" INTEGER,

    CONSTRAINT "Apprenticeship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingRecord" (
    "id" SERIAL NOT NULL,
    "apprenticeshipId" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "witnessName" TEXT NOT NULL,
    "submittedBy" INTEGER NOT NULL,
    "status" "RecordStatus" NOT NULL DEFAULT 'SUBMITTED',
    "verifiedBy" INTEGER,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YearlyArchive" (
    "id" SERIAL NOT NULL,
    "year" INTEGER NOT NULL,
    "status" "ArchiveStatus" NOT NULL DEFAULT 'OPEN',
    "archivedBy" INTEGER,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YearlyArchive_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "YearlyReview" (
    "id" SERIAL NOT NULL,
    "year" INTEGER NOT NULL,
    "archiveId" INTEGER NOT NULL,
    "apprenticeshipId" INTEGER NOT NULL,
    "planId" INTEGER NOT NULL,
    "inheritorName" TEXT NOT NULL,
    "apprenticeName" TEXT NOT NULL,
    "skillCategory" "SkillCategory" NOT NULL,
    "plannedHours" INTEGER NOT NULL,
    "actualHours" INTEGER NOT NULL,
    "requiredHours" INTEGER NOT NULL,
    "isQualified" BOOLEAN NOT NULL,
    "reviewedBy" INTEGER,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "YearlyReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Apprenticeship_planId_key" ON "Apprenticeship"("planId");

-- CreateIndex
CREATE UNIQUE INDEX "Apprenticeship_inheritorId_apprenticeName_year_key" ON "Apprenticeship"("inheritorId", "apprenticeName", "year");

-- CreateIndex
CREATE UNIQUE INDEX "YearlyArchive_year_key" ON "YearlyArchive"("year");

-- AddForeignKey
ALTER TABLE "ApprenticeshipPlan" ADD CONSTRAINT "ApprenticeshipPlan_inheritorId_fkey" FOREIGN KEY ("inheritorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprenticeshipPlan" ADD CONSTRAINT "ApprenticeshipPlan_reviewedBy_fkey" FOREIGN KEY ("reviewedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprenticeshipPlan" ADD CONSTRAINT "ApprenticeshipPlan_yearlyReviewId_fkey" FOREIGN KEY ("yearlyReviewId") REFERENCES "YearlyReview"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Apprenticeship" ADD CONSTRAINT "Apprenticeship_planId_fkey" FOREIGN KEY ("planId") REFERENCES "ApprenticeshipPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Apprenticeship" ADD CONSTRAINT "Apprenticeship_inheritorId_fkey" FOREIGN KEY ("inheritorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Apprenticeship" ADD CONSTRAINT "Apprenticeship_apprenticeId_fkey" FOREIGN KEY ("apprenticeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Apprenticeship" ADD CONSTRAINT "Apprenticeship_yearlyReviewId_fkey" FOREIGN KEY ("yearlyReviewId") REFERENCES "YearlyReview"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRecord" ADD CONSTRAINT "TrainingRecord_apprenticeshipId_fkey" FOREIGN KEY ("apprenticeshipId") REFERENCES "Apprenticeship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRecord" ADD CONSTRAINT "TrainingRecord_submittedBy_fkey" FOREIGN KEY ("submittedBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRecord" ADD CONSTRAINT "TrainingRecord_verifiedBy_fkey" FOREIGN KEY ("verifiedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YearlyArchive" ADD CONSTRAINT "YearlyArchive_archivedBy_fkey" FOREIGN KEY ("archivedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YearlyReview" ADD CONSTRAINT "YearlyReview_archiveId_fkey" FOREIGN KEY ("archiveId") REFERENCES "YearlyArchive"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YearlyReview" ADD CONSTRAINT "YearlyReview_apprenticeshipId_fkey" FOREIGN KEY ("apprenticeshipId") REFERENCES "Apprenticeship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YearlyReview" ADD CONSTRAINT "YearlyReview_planId_fkey" FOREIGN KEY ("planId") REFERENCES "ApprenticeshipPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "YearlyReview" ADD CONSTRAINT "YearlyReview_reviewedBy_fkey" FOREIGN KEY ("reviewedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
