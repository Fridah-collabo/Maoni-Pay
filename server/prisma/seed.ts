import 'dotenv/config';
import { PrismaClient, QuestionType, SurveyStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const surveys = [
  {
    title: 'Mobile Money Habits in Kenya',
    description: 'Tell us how you send, receive and save money on your phone.',
    rewardKes: 50, rewardUsd: 0.4, estimatedMinutes: 3, targetResponses: 500,
    questions: [
      { text: 'Which mobile money service do you use most?', type: 'SINGLE_CHOICE', options: ['M-Pesa', 'Airtel Money', 'T-Kash', 'Other'] },
      { text: 'What do you use it for? (select all that apply)', type: 'MULTIPLE_CHOICE', options: ['Sending money', 'Paying bills', 'Shopping', 'Savings', 'Loans'] },
      { text: 'What one thing would make mobile money better for you?', type: 'TEXT', options: [] },
    ],
  },
  {
    title: 'Streaming & Social Media Time',
    description: 'A quick look at how you spend your screen time.',
    rewardKes: 80, rewardUsd: 0.62, estimatedMinutes: 5, targetResponses: 300,
    questions: [
      { text: 'How many hours a day do you spend on social media?', type: 'SINGLE_CHOICE', options: ['Under 1', '1-3', '3-5', 'More than 5'] },
      { text: 'Which platforms do you open daily?', type: 'MULTIPLE_CHOICE', options: ['TikTok', 'Instagram', 'YouTube', 'X', 'WhatsApp', 'Facebook'] },
      { text: 'Do you pay for any streaming service? Which one?', type: 'TEXT', options: [] },
    ],
  },
  {
    title: 'Shopping & Delivery Preferences',
    description: 'Share how you shop online and what you expect from delivery.',
    rewardKes: 120, rewardUsd: 0.93, estimatedMinutes: 7, targetResponses: 200,
    questions: [
      { text: 'How often do you shop online?', type: 'SINGLE_CHOICE', options: ['Weekly', 'Monthly', 'A few times a year', 'Never'] },
      { text: 'What matters most when you order?', type: 'MULTIPLE_CHOICE', options: ['Price', 'Delivery speed', 'Free returns', 'Pay on delivery', 'Seller reviews'] },
      { text: 'Describe your last bad delivery experience.', type: 'TEXT', options: [] },
    ],
  },
];

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@maonipay.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail, fullName: 'Maoni Admin', country: 'KE', role: 'ADMIN',
      passwordHash: await bcrypt.hash(adminPassword, 12),
    },
  });

  if ((await prisma.survey.count()) === 0) {
    for (const s of surveys) {
      await prisma.survey.create({
        data: {
          title: s.title, description: s.description, rewardKes: s.rewardKes, rewardUsd: s.rewardUsd,
          estimatedMinutes: s.estimatedMinutes, targetResponses: s.targetResponses,
          status: SurveyStatus.ACTIVE,
          questions: {
            create: s.questions.map((q, i) => ({
              text: q.text, type: q.type as QuestionType, options: q.options, orderIndex: i,
            })),
          },
        },
      });
    }
  }
  console.log(`Seeded. Admin login: ${adminEmail} / ${adminPassword}`);
}

main().finally(() => prisma.$disconnect());
