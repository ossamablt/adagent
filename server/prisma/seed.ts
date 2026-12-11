import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env['DATABASE_URL'];
if (!connectionString) throw new Error('DATABASE_URL is missing');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// Prices are in Algerian dinars (DZD).
const products = [
  {
    name: 'Huile d’olive extra vierge de Kabylie 1L',
    description:
      'Huile d’olive vierge extra pressée à froid, issue d’oliveraies de Kabylie. Bouteille en verre de 1 litre, goût fruité avec une légère amertume.',
    price: 1800,
    category: 'Alimentation',
  },
  {
    name: 'Dattes Deglet Nour de Biskra 1 kg',
    description:
      'Dattes Deglet Nour de Biskra, charnues et sucrées, conditionnées en boîte de 1 kg. Récolte de la saison.',
    price: 1200,
    category: 'Alimentation',
  },
  {
    name: 'Burnous traditionnel en laine',
    description:
      'Burnous en laine tissé pour homme, coupe longue avec capuche. Disponible en blanc, beige et marron. Taille unique.',
    price: 14500,
    category: 'Mode',
  },
  {
    name: 'Tapis berbère fait main 2 x 3 m',
    description:
      'Tapis berbère en laine noué à la main avec des motifs géométriques traditionnels. Dimensions 2 x 3 mètres.',
    price: 38000,
    category: 'Maison',
  },
  {
    name: 'Savon noir beldi pour hammam 250 g',
    description:
      'Savon noir beldi à base d’huile d’olive, pot de 250 g. Utilisé au hammam pour le gommage du corps.',
    price: 450,
    category: 'Beauté',
  },
  {
    name: 'Miel de montagne de Kabylie 500 g',
    description:
      'Miel de montagne récolté en Kabylie, non chauffé, pot en verre de 500 g.',
    price: 2200,
    category: 'Alimentation',
  },
  {
    name: 'Service à thé en cuivre martelé',
    description:
      'Théière en cuivre martelé à la main avec son plateau rond de 35 cm et 6 verres à thé. Style traditionnel algérien.',
    price: 6800,
    category: 'Maison',
  },
  {
    name: 'Gandoura brodée pour femme',
    description:
      'Gandoura légère en coton avec broderies sur le col et les manches. Coupe ample, tailles S à XL.',
    price: 9500,
    category: 'Mode',
  },
  {
    name: 'Harissa artisanale piquante 200 g',
    description:
      'Harissa préparée avec des piments rouges séchés, ail, huile d’olive et épices. Pot en verre de 200 g, saveur très piquante.',
    price: 380,
    category: 'Alimentation',
  },
  {
    name: 'Vase en poterie de Maâtkas',
    description:
      'Vase en terre cuite peint à la main, motifs kabyles noirs et rouges. Hauteur 30 cm, pièce artisanale.',
    price: 3200,
    category: 'Artisanat',
  },
];

async function main() {
  // Dev seed: start from a clean slate so it can be re-run safely.
  await prisma.ad.deleteMany();
  await prisma.product.deleteMany();
  await prisma.product.createMany({ data: products });
  console.log(`Seeded ${products.length} products`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
