import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvLocal();

const databaseUrl = (process.env.DATABASE_URL ?? '').trim();
if (!databaseUrl) {
  console.error('DATABASE_URL is not set in .env.local');
  process.exit(1);
}

const sql = neon(databaseUrl);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function svgData(svg) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

const IMAGES = {
  airpodsLost: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#EEF2FF"/><rect x="135" y="92" width="130" height="116" rx="28" fill="#5C4033" stroke="#3E2723" stroke-width="4"/><rect x="145" y="102" width="110" height="96" rx="22" fill="#7B5443"/><circle cx="200" cy="166" r="5" fill="#34D399"/></svg>`),
  airpodsFound: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#EFF6FF"/><rect x="128" y="88" width="144" height="124" rx="30" fill="#6D4C3D" stroke="#4A3228" stroke-width="4"/><rect x="138" y="98" width="124" height="104" rx="24" fill="#875F4D"/><circle cx="200" cy="166" r="4.5" fill="#10B981"/></svg>`),
  walletLost: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#F1F5F9"/><rect x="105" y="95" width="190" height="115" rx="14" fill="#1E293B"/><rect x="115" y="105" width="170" height="95" rx="10" fill="#334155" stroke="#475569" stroke-width="2" stroke-dasharray="6 4"/></svg>`),
  walletFound: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#EEF2FF"/><rect x="108" y="92" width="184" height="118" rx="14" fill="#0F172A"/><rect x="118" y="102" width="164" height="98" rx="10" fill="#1E293B" stroke="#64748B" stroke-width="2" stroke-dasharray="5 4"/></svg>`),
  backpackLost: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#F0F9FF"/><rect x="130" y="78" width="140" height="162" rx="34" fill="#1E40AF"/><rect x="148" y="142" width="104" height="72" rx="16" fill="#1D4ED8"/></svg>`),
  backpackFound: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#EEF2FF"/><rect x="132" y="76" width="136" height="164" rx="32" fill="#1E3A8A"/><circle cx="250" cy="196" r="11" fill="#F59E0B"/></svg>`),
  keys: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#F8FAFC"/><circle cx="170" cy="125" r="34" fill="none" stroke="#64748B" stroke-width="10"/><rect x="195" y="120" width="95" height="14" rx="5" fill="#94A3B8"/><rect x="125" y="160" width="54" height="54" rx="14" fill="#4F46E5"/></svg>`),
  bottle: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#ECFEFF"/><rect x="174" y="54" width="52" height="22" rx="6" fill="#0F172A"/><rect x="164" y="76" width="72" height="168" rx="20" fill="#0EA5E9"/><circle cx="200" cy="175" r="14" fill="#FFFFFF" opacity="0.85"/></svg>`),
  glasses: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#FAF5FF"/><rect x="92" y="118" width="88" height="62" rx="16" fill="#1E293B"/><rect x="220" y="118" width="88" height="62" rx="16" fill="#1E293B"/></svg>`),
  idCard: svgData(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#EEF2FF"/><rect x="95" y="82" width="210" height="136" rx="14" fill="#FFFFFF" stroke="#C7D2FE" stroke-width="3"/><rect x="95" y="82" width="210" height="34" rx="14" fill="#4F46E5"/></svg>`),
};

async function main() {
  const existing = await sql`SELECT COUNT(*)::int AS cnt FROM public.profiles`;
  if (Number(existing[0]?.cnt ?? 0) > 0) {
    console.log('Neon database already contains profiles; skipping duplicate seed.');
    return;
  }

  const users = [
    { email: 'abdulwasay@university.edu', name: 'Abdul Wasay', role: 'user', pass: 'demo1234' },
    { email: 'faisalahemed@university.edu', name: 'Faisal Ahemed', role: 'user', pass: 'demo1234' },
    { email: 'priya.patel@university.edu', name: 'Priya Patel', role: 'user', pass: 'demo1234' },
    { email: 'prathyusha@university.edu', name: 'Prathyusha', role: 'admin', pass: 'admin1234' },
  ];

  const userIds = {};
  for (const u of users) {
    const rows = await sql`
      INSERT INTO public.profiles (email, password_hash, full_name, role)
      VALUES (${u.email}, ${hashPassword(u.pass)}, ${u.name}, ${u.role})
      RETURNING id
    `;
    userIds[u.email] = rows[0].id;
  }

  const itemsSeed = [
    {
      key: 'airpods-lost',
      user: 'abdulwasay@university.edu',
      type: 'lost',
      title: 'Apple AirPods Pro (2nd Gen) in Brown Leather Case',
      category: 'Electronics',
      description: 'Lost my wireless earbuds inside a brown leather protective case with a small silver carabiner clip attached. Last had them while studying on the 2nd floor.',
      image_url: IMAGES.airpodsLost,
      color: 'Brown',
      brand: 'Apple',
      date: '2026-12-10',
      location: 'Central Science Library, 2nd Floor',
      lat: 37.4275,
      lng: -122.1697,
      features: 'Engraved initials E.V. inside the charging lid and a tiny scratch on the bottom corner.',
      custody: null,
      status: 'active',
    },
    {
      key: 'airpods-found',
      user: 'faisalahemed@university.edu',
      type: 'found',
      title: 'AirPods Pro in Dark Brown Leather Protective Case',
      category: 'Electronics',
      description: 'Found wireless Apple earbuds inside a brown leather sleeve with a metal ring on a quiet study table near the west windows.',
      image_url: IMAGES.airpodsFound,
      color: 'Brown',
      brand: 'Apple',
      date: '2026-12-10',
      location: 'Central Science Library Study Hall',
      lat: 37.4278,
      lng: -122.1694,
      features: 'Lid has laser-engraved initials E.V. and green charging LED works.',
      custody: 'Central Library Front Security Desk',
      status: 'active',
    },
    {
      key: 'wallet-lost',
      user: 'abdulwasay@university.edu',
      type: 'lost',
      title: 'Matte Black Slim Leather Wallet',
      category: 'Wallets & Money',
      description: 'Dropped my slim black leather bifold wallet near the Student Union coffee kiosk during the lunch rush. Contains transit pass and cards.',
      image_url: IMAGES.walletLost,
      color: 'Black',
      brand: 'Bellroy',
      date: '2026-12-09',
      location: 'Student Union Coffee Courtyard',
      lat: 37.4249,
      lng: -122.1704,
      features: 'Has a folded blue metro ticket and an old polaroid photo in the inner hidden slot.',
      custody: null,
      status: 'active',
    },
    {
      key: 'wallet-found',
      user: 'priya.patel@university.edu',
      type: 'found',
      title: 'Black Leather Bifold Wallet (Bellroy)',
      category: 'Wallets & Money',
      description: 'Picked up a slim black leather wallet left on an outdoor bench outside the Student Union cafe.',
      image_url: IMAGES.walletFound,
      color: 'Black',
      brand: 'Bellroy',
      date: '2026-12-09',
      location: 'Student Union Outdoor Cafe Bench',
      lat: 37.4251,
      lng: -122.1701,
      features: 'Contains transit cards, a folded blue ticket, and a small photo inside.',
      custody: 'Student Union Info Counter (Locker #4)',
      status: 'active',
    },
    {
      key: 'bag-lost',
      user: 'priya.patel@university.edu',
      type: 'lost',
      title: 'Navy Blue Herschel Classic Backpack',
      category: 'Bags',
      description: 'Left a navy blue canvas backpack on the shuttle bus or near the Engineering Quad stop. Has a laptop sleeve inside.',
      image_url: IMAGES.backpackLost,
      color: 'Navy Blue',
      brand: 'Herschel',
      date: '2026-12-08',
      location: 'Engineering Quad Shuttle Stop',
      lat: 37.4282,
      lng: -122.1731,
      features: 'Small yellow enamel sun pin on the front pocket zipper.',
      custody: null,
      status: 'active',
    },
    {
      key: 'bag-found',
      user: 'faisalahemed@university.edu',
      type: 'found',
      title: 'Blue Canvas Backpack with Yellow Pin',
      category: 'Bags',
      description: 'Found a navy blue daypack near the Engineering building benches. Looks like a Herschel bag with notebooks inside.',
      image_url: IMAGES.backpackFound,
      color: 'Blue',
      brand: 'Herschel',
      date: '2026-12-08',
      location: 'Engineering Building Plaza',
      lat: 37.4285,
      lng: -122.1728,
      features: 'Yellow sun enamel pin attached to the front pocket.',
      custody: 'Campus Safety Lost & Found Office',
      status: 'active',
    },
    {
      key: 'keys-lost',
      user: 'faisalahemed@university.edu',
      type: 'lost',
      title: 'Silver House Keys with Indigo Tile Tracker',
      category: 'Keys',
      description: 'Set of three silver keys attached to an indigo square Bluetooth tracker fob. Lost somewhere along the jogging trail near the gym.',
      image_url: IMAGES.keys,
      color: 'Silver',
      brand: 'Tile',
      date: '2026-12-11',
      location: 'Recreation Center Track',
      lat: 37.431,
      lng: -122.165,
      features: 'One brass mailbox key with blue rubber cap.',
      custody: null,
      status: 'active',
    },
    {
      key: 'keys-found',
      user: 'priya.patel@university.edu',
      type: 'found',
      title: 'Set of Silver Keys on Tile Bluetooth Fob',
      category: 'Keys',
      description: 'Found three silver house keys with a blue square Tile tracker fob near the Recreation Center jogging track entrance.',
      image_url: IMAGES.keys,
      color: 'Silver',
      brand: 'Tile',
      date: '2026-12-11',
      location: 'Recreation Center Track Gate',
      lat: 37.4312,
      lng: -122.1652,
      features: 'Includes one brass mailbox key with a blue rubber cap.',
      custody: 'Recreation Center Front Desk',
      status: 'active',
    },
    {
      key: 'bottle-lost',
      user: 'faisalahemed@university.edu',
      type: 'lost',
      title: 'Sky Blue Insulated Water Bottle (32 oz)',
      category: 'Accessories',
      description: 'Lost my sky blue 32 oz stainless steel Hydro Flask water bottle in Lecture Hall B12 after the afternoon seminar.',
      image_url: IMAGES.bottle,
      color: 'Blue',
      brand: 'Hydro Flask',
      date: '2026-12-11',
      location: 'Gates Lecture Hall B12',
      lat: 37.4298,
      lng: -122.1734,
      features: 'Hexagonal geometric sticker near the base.',
      custody: null,
      status: 'active',
    },
    {
      key: 'bottle-found',
      user: 'abdulwasay@university.edu',
      type: 'found',
      title: 'Sky Blue Insulated Water Bottle (32 oz)',
      category: 'Accessories',
      description: 'Found a clean sky blue stainless steel water bottle left in Lecture Hall B12 after the 3 PM seminar.',
      image_url: IMAGES.bottle,
      color: 'Blue',
      brand: 'Hydro Flask',
      date: '2026-12-11',
      location: 'Gates Lecture Hall B12',
      lat: 37.4299,
      lng: -122.1735,
      features: 'Has a hexagonal geometric sticker near the base.',
      custody: 'With Finder (available for campus handoff)',
      status: 'active',
    },
    {
      key: 'glasses-rec',
      user: 'priya.patel@university.edu',
      type: 'lost',
      title: 'Ray-Ban Matte Black Wayfarer Sunglasses',
      category: 'Accessories',
      description: 'Left my black sunglasses on the grass lawn during the afternoon outdoor club fair.',
      image_url: IMAGES.glasses,
      color: 'Black',
      brand: 'Ray-Ban',
      date: '2026-12-06',
      location: 'Main Quad Lawn',
      lat: 37.427,
      lng: -122.17,
      features: 'Prescription tinted lenses with slight wear on left temple.',
      custody: null,
      status: 'recovered',
    },
    {
      key: 'id-rec',
      user: 'faisalahemed@university.edu',
      type: 'found',
      title: 'University Campus ID Card (Red Holder)',
      category: 'ID Cards',
      description: 'Found a laminated campus student ID badge in a clear sleeve near the Humanities courtyard.',
      image_url: IMAGES.idCard,
      color: 'White',
      brand: 'University',
      date: '2026-12-05',
      location: 'Humanities Courtyard',
      lat: 37.4262,
      lng: -122.1688,
      features: 'Name and photo verified at Campus Security Desk.',
      custody: 'Campus Registrar Lost & Found',
      status: 'recovered',
    },
  ];

  const itemIds = {};
  for (const it of itemsSeed) {
    const rows = await sql`
      INSERT INTO public.items (
        user_id, item_type, title, category, description, image_url,
        color, brand, item_date, location, latitude, longitude,
        distinguishing_features, custody_location, contact_preference, status
      ) VALUES (
        ${userIds[it.user]}, ${it.type}, ${it.title}, ${it.category}, ${it.description},
        ${it.image_url}, ${it.color}, ${it.brand}, ${it.date}, ${it.location},
        ${it.lat}, ${it.lng}, ${it.features}, ${it.custody}, 'in_app', ${it.status}
      )
      RETURNING id
    `;
    itemIds[it.key] = rows[0].id;
  }

  // Create real matched pairs & notifications corresponding to our 5 active pairs
  const pairs = [
    ['airpods-lost', 'airpods-found', 93.4, ['Same category', 'Similar item descriptions', 'Matching item name', 'Same color', 'Matching brand', 'Nearby locations', 'Similar dates']],
    ['wallet-lost', 'wallet-found', 91.2, ['Same category', 'Similar item descriptions', 'Matching item name', 'Same color', 'Matching brand', 'Nearby locations', 'Similar dates']],
    ['bag-lost', 'bag-found', 88.6, ['Same category', 'Similar item descriptions', 'Same color', 'Matching brand', 'Nearby locations', 'Similar dates']],
    ['keys-lost', 'keys-found', 92.1, ['Same category', 'Similar item descriptions', 'Matching item name', 'Same color', 'Matching brand', 'Nearby locations', 'Similar dates']],
    ['bottle-lost', 'bottle-found', 96.5, ['Same category', 'Similar item descriptions', 'Matching item name', 'Same color', 'Matching brand', 'Nearby locations', 'Similar dates']],
  ];

  let firstMatchId = null;
  for (const [lostKey, foundKey, score, reasons] of pairs) {
    const lost = itemsSeed.find((i) => i.key === lostKey);
    const found = itemsSeed.find((i) => i.key === foundKey);
    const breakdown = {
      categoryScore: 100,
      descriptionScore: Math.round(score - 4),
      titleScore: Math.round(score - 6),
      locationScore: 95,
      dateScore: 100,
      colorBrandScore: 95,
      semanticProvider: 'local-tfidf',
      reasons,
    };
    const mRows = await sql`
      INSERT INTO public.matches (lost_item_id, found_item_id, match_score, matching_reasons, status)
      VALUES (${itemIds[lostKey]}, ${itemIds[foundKey]}, ${score}, ${JSON.stringify(breakdown)}::jsonb, 'pending')
      RETURNING id
    `;
    const matchId = mRows[0].id;
    if (!firstMatchId) firstMatchId = matchId;

    await sql`
      INSERT INTO public.notifications (user_id, match_id, title, message)
      VALUES
        (${userIds[lost.user]}, ${matchId}, ${`AI Match Found (${Math.round(score)}%)`}, ${`Found item "${found.title}" closely matches your lost "${lost.title}".`}),
        (${userIds[found.user]}, ${matchId}, ${`AI Match Found (${Math.round(score)}%)`}, ${`Your found item "${found.title}" matches a lost report for "${lost.title}".`})
    `;
  }

  if (firstMatchId) {
    await sql`
      INSERT INTO public.verification_requests (match_id, requester_id, receiver_id, message, status)
      VALUES (
        ${firstMatchId},
        ${userIds['abdulwasay@university.edu']},
        ${userIds['faisalahemed@university.edu']},
        'These are mine! Inside the charging lid are my engraved initials "E.V." and there is a small scratch on the bottom corner.',
        'pending'
      )
    `;
  }

  console.log('Seeded Neon PostgreSQL database with 4 profiles, 12 items (5 active matched pairs + 2 recovered), 5 matches, 10 notifications, and 1 verification request.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
