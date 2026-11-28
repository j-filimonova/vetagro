import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.review.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();

  const hash = (p: string) => bcrypt.hash(p, 10);
  await prisma.user.create({
    data: { email: 'admin@vetagro.ru', name: 'Администратор', role: 'ADMIN', passwordHash: await hash('admin123') },
  });
  const nival = await prisma.user.create({
    data: { email: 'nival@vetagro.ru', name: 'Ветклиника «Нива»', role: 'SELLER', passwordHash: await hash('seller123') },
  });
  const vetsnab = await prisma.user.create({
    data: { email: 'vetsnab@vetagro.ru', name: 'ВетСнаб Агро', role: 'SELLER', passwordHash: await hash('seller123') },
  });
  const farmer = await prisma.user.create({
    data: { email: 'farmer@vetagro.ru', name: 'Фермерское хозяйство «Заря»', role: 'FARMER', passwordHash: await hash('farmer123') },
  });

  const products = [
    { name: 'Вакцина ассоциированная для КРС', description: 'Профилактика инфекционных заболеваний крупного рогатого скота, флакон 10 доз.', price: 2450, category: 'vaccines', animals: 'cattle', requiresPrescription: true, stock: 40, sellerId: vetsnab.id },
    { name: 'Вакцина против болезни Ньюкасла', description: 'Живая вакцина для кур и цыплят, упаковка на 1000 голов.', price: 890, category: 'vaccines', animals: 'poultry', requiresPrescription: false, stock: 120, sellerId: vetsnab.id },
    { name: 'Вакцина против классической чумы свиней', description: 'Для свиней всех возрастных групп, флакон 20 доз.', price: 1980, category: 'vaccines', animals: 'pigs', requiresPrescription: true, stock: 25, sellerId: nival.id },
    { name: 'Антибиотик широкого спектра, раствор для инъекций', description: 'Лечение бактериальных инфекций дыхательных путей и ЖКТ, флакон 100 мл.', price: 1350, category: 'antibiotics', animals: 'cattle,pigs,sheep_goats', requiresPrescription: true, stock: 60, sellerId: vetsnab.id },
    { name: 'Антибактериальный порошок для птицы', description: 'Водорастворимый порошок для лечения кишечных инфекций птицы, пакет 100 г.', price: 520, category: 'antibiotics', animals: 'poultry', requiresPrescription: true, stock: 80, sellerId: vetsnab.id },
    { name: 'Ивермектин 1%, раствор для инъекций', description: 'Противопаразитарное средство против нематод и эктопаразитов, флакон 50 мл.', price: 760, category: 'antiparasitic', animals: 'cattle,sheep_goats,pigs', requiresPrescription: false, stock: 90, sellerId: nival.id },
    { name: 'Антигельминтная паста для лошадей', description: 'Шприц-дозатор, удобная дозировка по массе животного.', price: 640, category: 'antiparasitic', animals: 'horses', requiresPrescription: false, stock: 55, sellerId: nival.id },
    { name: 'Капли от эктопаразитов для овец и коз', description: 'Наружное применение, обработка вдоль позвоночника, флакон 250 мл.', price: 1120, category: 'antiparasitic', animals: 'sheep_goats', requiresPrescription: false, stock: 35, sellerId: vetsnab.id },
    { name: 'Витаминный комплекс для птицы (A, D3, E)', description: 'Раствор для выпаивания, повышает яйценоскость и сохранность молодняка, 1 л.', price: 430, category: 'vitamins', animals: 'poultry', requiresPrescription: false, stock: 150, sellerId: vetsnab.id },
    { name: 'Минеральная добавка для свиней', description: 'Премикс с кальцием, фосфором и микроэлементами, мешок 25 кг.', price: 2100, category: 'vitamins', animals: 'pigs', requiresPrescription: false, stock: 30, sellerId: nival.id },
    { name: 'Соль-лизунец для КРС и МРС', description: 'Минеральный брикет с микроэлементами, 5 кг.', price: 310, category: 'vitamins', animals: 'cattle,sheep_goats,horses', requiresPrescription: false, stock: 200, sellerId: nival.id },
    { name: 'Пробиотик для телят', description: 'Нормализация микрофлоры при переводе на растительный корм, банка 500 г.', price: 980, category: 'vitamins', animals: 'cattle', requiresPrescription: false, stock: 0, sellerId: vetsnab.id },
  ];
  for (const p of products) await prisma.product.create({ data: p });

  const services = [
    { name: 'Выезд ветеринарного врача на ферму', description: 'Осмотр поголовья, постановка предварительного диагноза, рекомендации по лечению.', price: 3500, animals: 'cattle,pigs,sheep_goats,poultry,horses', durationMin: 120, sellerId: nival.id },
    { name: 'Плановая вакцинация КРС', description: 'Вакцинация поголовья по графику хозяйства с оформлением ветеринарных документов.', price: 120, animals: 'cattle', durationMin: 180, sellerId: nival.id },
    { name: 'Диагностика на бруцеллёз и лейкоз', description: 'Отбор проб и направление в лабораторию, выдача заключения.', price: 2800, animals: 'cattle,sheep_goats', durationMin: 90, sellerId: nival.id },
    { name: 'Ветеринарная консультация онлайн', description: 'Видеоконсультация по вопросам содержания, кормления и лечения животных.', price: 900, animals: 'cattle,pigs,sheep_goats,poultry,horses', durationMin: 30, sellerId: vetsnab.id },
    { name: 'Осмотр и вакцинация птицефабрики', description: 'Выезд бригады для вакцинации и санитарного осмотра птичников.', price: 6500, animals: 'poultry', durationMin: 240, sellerId: vetsnab.id },
    { name: 'Ветеринарное сопровождение лошадей', description: 'Осмотр, чипирование, вакцинация и дегельминтизация конюшни.', price: 2200, animals: 'horses', durationMin: 90, sellerId: vetsnab.id },
  ];
  for (const s of services) await prisma.service.create({ data: s });

  // Демо-заказ и отзыв, чтобы работало ограничение «отзыв только после покупки»
  const first = await prisma.product.findFirstOrThrow({ where: { sellerId: nival.id } });
  await prisma.order.create({
    data: { userId: farmer.id, total: first.price * 2, items: { create: [{ productId: first.id, quantity: 2, price: first.price }] } },
  });
  await prisma.review.create({
    data: { authorId: farmer.id, sellerId: nival.id, rating: 5, text: 'Привезли в срок, врач приехал на ферму в тот же день.' },
  });

  console.log('База заполнена тестовыми данными');
}

main().finally(() => prisma.$disconnect());
